import * as THREE from "three";
import { seaCode } from "./dither";
import { groundAim } from "./journey";

/**
 * The sea's surface: slow waves, lighter over the shallows, with surf along
 * every shore and swell catching the light further out. All of it is
 * brightness on the sea's own ramp (dither.js), worked out in the shader, so
 * it costs the CPU nothing.
 */

// The waves, along x (a sine) and z (a cosine): [frequency, speed, height].
// The vertex shader moves by them, and waveAt() matches it.
const WAVE_X = [0.35, 0.9, 0.12];
const WAVE_Z = [0.5, 0.7, 0.1];
export const waveAt = (x, z, t) =>
  Math.sin(x * WAVE_X[0] + t * WAVE_X[1]) * WAVE_X[2] + Math.cos(z * WAVE_Z[0] + t * WAVE_Z[1]) * WAVE_Z[2];

const DEEP_WATER = 0.55;
// The shallows are this much lighter at the coast, fading out this many cells
// from it.
const SHALLOW_GLOW = 0.32;
const SHALLOWS = 2.5;
// The sea floor's heights are kept in a texture, between these.
const FLOOR = [-1.2, 0.6];
// Shadows only take this much of the sun off the water: any more and they
// read as holes in it.
const SHADE = 0.5;

const glsl = (n) => n.toFixed(3);

/**
 * The sea's material. `offshore(col, row)` counts cells from the coast,
 * `cellHeight(col, row)` is the ground there, over or under the water, and
 * `time` is the scene's clock, as a uniform.
 */
export function createSea({ land, offshore, cellHeight, time }) {
  const { cols, rows } = land;
  // Per cell: how shallow the water is, 1 at the coast fading to 0, and how
  // high the ground is, from which the shader finds the waterline.
  const data = new Uint8Array(cols * rows * 4);
  for (let row = 0; row < rows; row++) {
    for (let col = 0; col < cols; col++) {
      const at = ((rows - 1 - row) * cols + col) * 4;
      const shallow = land.isLand(col, row) ? 1 : Math.max(0, 1 - (offshore(col, row) - 1) / SHALLOWS);
      const height = (cellHeight(col, row) - FLOOR[0]) / (FLOOR[1] - FLOOR[0]);
      data[at] = Math.round(shallow * 255);
      data[at + 1] = Math.round(Math.min(1, Math.max(0, height)) * 255);
    }
  }
  const coast = new THREE.DataTexture(data, cols, rows);
  coast.magFilter = THREE.LinearFilter;
  coast.minFilter = THREE.LinearFilter;
  coast.needsUpdate = true;

  // Flat shading works the facet normals out per pixel, so the waves light
  // correctly.
  const material = new THREE.MeshLambertMaterial({ color: seaCode(DEEP_WATER), flatShading: true });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTime = time;
    shader.uniforms.uCoast = { value: coast };
    shader.uniforms.uGrid = { value: new THREE.Vector2(cols, rows) };
    shader.vertexShader = `uniform float uTime;\nvarying vec3 vSea;\n${shader.vertexShader}`.replace(
      "#include <begin_vertex>",
      `#include <begin_vertex>
      transformed.y += sin(position.x * ${glsl(WAVE_X[0])} + uTime * ${glsl(WAVE_X[1])}) * ${glsl(WAVE_X[2])}
        + cos(position.z * ${glsl(WAVE_Z[0])} + uTime * ${glsl(WAVE_Z[1])}) * ${glsl(WAVE_Z[2])};
      vSea = transformed;`
    );
    shader.fragmentShader = `
      uniform float uTime;
      uniform sampler2D uCoast;
      uniform vec2 uGrid;
      varying vec3 vSea;

      float seaHash(vec2 p) {
        p = fract(p * vec2(0.1031, 0.1030));
        p += dot(p, p.yx + 33.33);
        return fract((p.x + p.y) * p.x);
      }
      float seaNoise(vec2 p) {
        vec2 cell = floor(p);
        vec2 t = fract(p);
        t = t * t * (3.0 - 2.0 * t);
        return mix(
          mix(seaHash(cell), seaHash(cell + vec2(1.0, 0.0)), t.x),
          mix(seaHash(cell + vec2(0.0, 1.0)), seaHash(cell + vec2(1.0, 1.0)), t.x),
          t.y
        );
      }

      // What the surf and the swell add to the water at a point.
      float seaFoam(vec2 at, float depth, float texel) {
        float foam = 0.0;
        // The edge itself, lapping.
        float lap = 0.05 + 0.04 * sin(uTime * 1.6 + seaNoise(at * 0.6) * 6.28);
        foam = max(foam, step(depth, lap + texel * 0.4));
        // A line of surf that rolls in, thins and breaks up as it goes. Each
        // stretch of shore keeps its own time.
        float roll = fract(uTime * 0.16 + seaNoise(at * 0.12) * 2.0);
        float line = mix(0.8, 0.06, roll);
        float gaps = step(0.35 + 0.25 * roll, seaNoise(at * 1.3 + 7.0));
        foam = max(foam, 0.8 * gaps * smoothstep(0.0, 0.25, roll) * step(abs(depth - line), 0.035 + texel * 0.3));
        return foam;
      }

      // Out at sea, crests come and go: short strokes, level on the screen
      // when the camera's following along. From high up they'd only be noise.
      float seaCrest(vec2 at, float texel) {
        vec2 across = vec2(
          dot(at, vec2(${glsl(groundAim.right[0])}, ${glsl(groundAim.right[1])})),
          -dot(at, vec2(${glsl(groundAim.forward[0])}, ${glsl(groundAim.forward[1])}))
        );
        across.y -= uTime * 0.12;
        vec2 size = vec2(4.6, 1.7);
        float row = floor(across.y / size.y);
        across.x += seaHash(vec2(row, 3.0)) * size.x * 3.0;
        vec2 cell = vec2(floor(across.x / size.x), row);
        float luck = seaHash(cell + 11.0);
        float swell = sin(fract(uTime * 0.13 + seaHash(cell + 5.0)) * 3.14159);
        vec2 from = (fract(across / size) - 0.5) * size;
        float reach = swell * (0.35 + luck * 0.55);
        // A longer stroke, and a short one tucked under the end of it.
        float under = from.y - max(0.13, texel * 1.2);
        float width = max(0.05, texel * 0.5);
        float stroke = step(abs(from.y), width) * step(abs(from.x), reach);
        stroke = max(stroke, step(abs(under), width) * step(abs(from.x - reach), reach * 0.5));
        return stroke * step(0.6, luck) * step(0.3, swell) * (1.0 - smoothstep(0.16, 0.26, texel));
      }
      ${shader.fragmentShader}`
      .replace(
        "vec4 diffuseColor = vec4( diffuse, opacity );",
        `vec4 diffuseColor = vec4( diffuse, opacity );
        vec2 coastUv = vec2(vSea.x / uGrid.x + 0.5, 0.5 - vSea.z / uGrid.y);
        vec2 inGrid = step(vec2(0.0), coastUv) * step(coastUv, vec2(1.0));
        float mapped = inGrid.x * inGrid.y;
        vec2 coastHere = texture2D(uCoast, coastUv).rg * mapped;
        float depth = vSea.y - mix(${glsl(FLOOR[0])}, ${glsl(FLOOR[1])}, coastHere.g);
        // How much sea a pixel covers, so nothing's thinner than one.
        float texel = max(length(dFdx(vSea.xz)), length(dFdy(vSea.xz)));
        diffuseColor.b += coastHere.r * ${glsl(SHALLOW_GLOW)};
        diffuseColor.b += 0.2 * seaCrest(vSea.xz, texel) * (1.0 - coastHere.r);
        diffuseColor.b = mix(diffuseColor.b, 1.25, seaFoam(vSea.xz, depth, texel) * step(0.001, coastHere.g));`
      )
      .replace(
        "#include <lights_fragment_begin>",
        THREE.ShaderChunk.lights_fragment_begin.replace(
          /getShadow\( directionalShadowMap[^;]*?\) : 1\.0/,
          (lit) => `mix(${glsl(1 - SHADE)}, 1.0, ${lit.replace(" : 1.0", "")}) : 1.0`
        )
      );
  };
  material.addEventListener("dispose", () => coast.dispose());
  return material;
}
