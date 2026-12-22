import * as THREE from "three";
import { FOLIAGE_RAMP, GRASS_RAMP, LAND_RAMP, LITTER_RAMP, SEA_RAMP } from "./dusk";

/**
 * The Dusk look. The scene is drawn in code colors rather than real ones,
 * then this pass paints every pixel from a fixed palette with an ordered
 * dither:
 *   land and landmarks  brightness in red             -> LAND_RAMP
 *   autumn leaves       brightness in green           -> FOLIAGE_RAMP
 *   green grass         brightness in green, alpha    -> GRASS_RAMP
 *                       GRASS_ALPHA
 *   fallen leaves       brightness in green, alpha    -> LITTER_RAMP
 *                       LITTER_ALPHA
 *   sea and sky        brightness in blue            -> SEA_RAMP
 *   accents             any real color, i.e. red and  -> drawn as they are
 *                       green both lit
 * Lights only scale each channel (white, or tinted, like the campfire's) and
 * the fog only adds blue, so a code color's empty channels stay empty; only
 * real colors light red and green together. A
 * surface's faces each take a single code (scene.js), so no triangle blends
 * two of them into a false accent. Everything else draws fully opaque, so
 * alpha marks grass and fallen leaves however the fog shifts their color
 * (GRASS, below).
 *
 * The ramps are in dusk.js. Color management is off end to end
 * (runWorld.js), so they show exactly as written.
 */

export const landCode = (brightness) => new THREE.Color(brightness, 0, 0);
export const seaCode = (brightness) => new THREE.Color(0, 0, brightness);
export const foliageCode = (brightness) => new THREE.Color(0, brightness, 0);

// Grass is a foliage code drawn at this alpha. Material options that write
// it: without blending, an opaque material's alpha reaches the target as is.
export const GRASS_ALPHA = 0.5;
export const GRASS = { opacity: GRASS_ALPHA, blending: THREE.NoBlending };
// The ground under the autumn trees, likewise: a foliage code at this alpha.
export const LITTER_ALPHA = 0.25;

const BAYER_8 = [
  0, 48, 12, 60, 3, 51, 15, 63, 32, 16, 44, 28, 35, 19, 47, 31, 8, 56, 4, 52, 11, 59, 7, 55, 40, 24, 36, 20, 43, 27, 39, 23,
  2, 50, 14, 62, 1, 49, 13, 61, 34, 18, 46, 30, 33, 17, 45, 29, 10, 58, 6, 54, 9, 57, 5, 53, 42, 26, 38, 22, 41, 25, 37, 21,
];

/**
 * Night, where the page has text: how dark the world gets at a pixel, 0 (as
 * it is) to 1. It falls over a column down the left (`uNightColumn`: its
 * right edge, how wide the edge fades, how dark), over bands across the
 * screen (`uNightBands`: bottom, top, how dark) and along the top, behind the
 * menu (`uNightTop`: how deep, how dark), all in world pixels from the bottom
 * left. The dither carries each color down its own ramp from there, so the
 * edges break up the way everything else in the world does.
 */
export const NIGHT_BANDS = 6;
const BAND_FADE = 22;
export const NIGHT_GLSL = /* glsl */ `
  uniform vec3 uNightColumn;
  uniform vec3 uNightBands[${NIGHT_BANDS}];
  uniform vec2 uNightTop;

  float nightAt(vec2 pixel, float height) {
    float night = uNightColumn.z * (1.0 - smoothstep(uNightColumn.x, uNightColumn.x + uNightColumn.y, pixel.x));
    for (int i = 0; i < ${NIGHT_BANDS}; i++) {
      vec3 band = uNightBands[i];
      night += band.z * smoothstep(band.x - ${BAND_FADE}.0, band.x, pixel.y)
        * (1.0 - smoothstep(band.y, band.y + ${BAND_FADE}.0, pixel.y));
    }
    night += uNightTop.y * (1.0 - smoothstep(uNightTop.x * 0.55, uNightTop.x, height - pixel.y));
    // Added up, so there's no bright seam where two of them meet.
    return min(night, 1.0);
  }
`;
// What's left of the light at its darkest, as levels up each ramp: open water
// keeps a little movement, and the islands go down to silhouettes in it.
const NIGHT_SEA = 1;
const NIGHT_LAND = 0.03;
// Within this much of a color on its ramp (0 to 0.5), it's that color, flat:
// only what's between two is dithered. Without it nearly everything is
// speckled a little, which is tiring to look at, open water most of all.
const FLAT_SEA = 0.32;
const FLAT_LAND = 0.3;

const fragmentShader = /* glsl */ `
  uniform sampler2D tScene;
  uniform vec3 landRamp[6];
  uniform vec3 foliageRamp[6];
  uniform vec3 grassRamp[6];
  uniform vec3 litterRamp[6];
  uniform vec3 seaRamp[6];
  uniform vec2 uWorld;
  uniform float uScale;

  ${NIGHT_GLSL}

  const float bayer[64] = float[64](${BAYER_8.map((n) => `${n}.0`).join(", ")});

  vec3 pick(vec3 ramp[6], int index) {
    vec3 color = ramp[0];
    for (int i = 1; i < 6; i++) if (i == index) color = ramp[i];
    return color;
  }

  void main() {
    // The world pixel this screen pixel shows.
    vec2 pixel = floor(gl_FragCoord.xy / uScale);
    vec4 scene = texture2D(tScene, (pixel + 0.5) / uWorld);
    vec3 color = scene.rgb;
    vec2 cell = mod(pixel, 8.0);
    float threshold = (bayer[int(cell.y) * 8 + int(cell.x)] + 0.5) / 64.0;
    float night = nightAt(pixel, uWorld.y);
    if (color.r > 0.02 && color.g > 0.02) {
      gl_FragColor = vec4(night > threshold ? landRamp[0] : color, 1.0);
      return;
    }
    bool litter = scene.a < ${(LITTER_ALPHA + GRASS_ALPHA) / 2};
    bool grass = !litter && scene.a < ${(GRASS_ALPHA + 1) / 2};
    bool foliage = !litter && !grass && color.g > color.r && color.g >= color.b;
    bool land = !litter && !grass && !foliage && color.r >= color.b;
    float level = clamp(litter || grass || foliage ? color.g : land ? color.r : color.b, 0.0, 0.999) * 5.0;
    bool sea = !litter && !grass && !foliage && !land;
    level = mix(level, min(level, sea ? ${NIGHT_SEA.toFixed(2)} + (level - 2.75) * 0.25 : ${NIGHT_LAND.toFixed(2)}), night);
    int low = int(floor(level));
    float plain = sea ? ${FLAT_SEA.toFixed(2)} : ${FLAT_LAND.toFixed(2)};
    float between = (fract(level) - plain) / (1.0 - 2.0 * plain);
    int index = between > threshold ? low + 1 : low;
    vec3 painted = litter ? pick(litterRamp, index)
      : grass ? pick(grassRamp, index)
      : foliage ? pick(foliageRamp, index)
      : land ? pick(landRamp, index)
      : pick(seaRamp, index);
    gl_FragColor = vec4(painted, 1.0);
  }
`;

/**
 * Renders a scene into a low-resolution target, a pixel per world pixel, then
 * dithers it onto the canvas, which is at the screen's resolution: each world
 * pixel becomes a block of `scale` screen pixels, which gives the big pixels.
 * The target keeps its depth (`depth`), so things drawn over the world at
 * the screen's resolution (character.js) can still be hidden by it, a world
 * pixel at a time; `world` and `scale` are the uniforms they need for that,
 * and `night` the ones for the dark behind the page's text (NIGHT_GLSL).
 */
export function createDither(renderer) {
  const target = new THREE.WebGLRenderTarget(1, 1, {
    minFilter: THREE.NearestFilter,
    magFilter: THREE.NearestFilter,
    depthTexture: new THREE.DepthTexture(1, 1),
  });
  const world = { value: new THREE.Vector2(1, 1) };
  const scale = { value: 1 };
  const night = {
    uNightColumn: { value: new THREE.Vector3() },
    uNightBands: { value: Array.from({ length: NIGHT_BANDS }, () => new THREE.Vector3()) },
    uNightTop: { value: new THREE.Vector2(1, 0) },
  };
  const material = new THREE.ShaderMaterial({
    uniforms: {
      tScene: { value: target.texture },
      landRamp: { value: LAND_RAMP.map((hex) => new THREE.Color(hex)) },
      foliageRamp: { value: FOLIAGE_RAMP.map((hex) => new THREE.Color(hex)) },
      grassRamp: { value: GRASS_RAMP.map((hex) => new THREE.Color(hex)) },
      litterRamp: { value: LITTER_RAMP.map((hex) => new THREE.Color(hex)) },
      seaRamp: { value: SEA_RAMP.map((hex) => new THREE.Color(hex)) },
      uWorld: world,
      uScale: scale,
      ...night,
    },
    vertexShader: "void main() { gl_Position = vec4(position.xy, 0.0, 1.0); }",
    fragmentShader,
    depthTest: false,
    depthWrite: false,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), material);
  const postScene = new THREE.Scene();
  postScene.add(quad);
  const postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

  return {
    depth: target.depthTexture,
    world,
    scale,
    night,
    /** The world's size in world pixels, and screen pixels per world pixel. */
    setSize(width, height, pixelScale) {
      target.setSize(width, height);
      world.value.set(width, height);
      scale.value = pixelScale;
    },
    render(scene, camera) {
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
      renderer.setRenderTarget(null);
      renderer.render(postScene, postCamera);
    },
    dispose() {
      target.depthTexture.dispose();
      target.dispose();
      material.dispose();
      quad.geometry.dispose();
    },
  };
}
