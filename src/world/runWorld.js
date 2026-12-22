import * as THREE from "three";
import { THROW_FRAME, createCharacter } from "./character";
import { NIGHT_BANDS, createDither } from "./dither";
import { FOV, FRAME_Y, blendPoses, followPose, groundAim, journeyAt, overviewPose } from "./journey";
import { layoutFor } from "./nameplate";
import { HERO_SHEET, RELEASE_FRAME } from "./heroSprite";
import { buildWorld } from "./scene";

// Canvas pixels per CSS pixel: the screen's own resolution, up to 2x.
const canvasRatio = () => Math.min(2, window.devicePixelRatio || 1);
// CSS pixels per world pixel. Phones get finer pixels, or the letters turn to
// mush on a small screen. It's about this many, but always a whole number of
// canvas pixels: at 125% scaling, say, 3 would be 3.75 of them, and world
// pixels of uneven widths weave a plaid through the dither.
const pixelSizeFor = (width) => Math.round((width < 700 ? 2 : 3) * canvasRatio()) / canvasRatio();
// How quickly things catch up with where they should be, per second.
const CAMERA_RATE = 4;
const WALK_RATE = 6;
// Cells per second, so a long jump down the page still reads as a walk.
const MAX_WALK_SPEED = 45;
// Landmark buttons stay big enough to tap, and no bigger than a landmark.
const BUTTON_SIZE = [36, 180];
// Pulled back, landmarks are too small to aim at, so each button becomes a
// circle this size just under its landmark's foot (the circle drawn in it,
// WorldBackground.jsx). Up close, the button covers the landmark itself.
const MARKER_SIZE = 32;
const MARKER_DROP = 12;
// With room beside the page (desktop), the character is framed in the
// middle of that room, and each walk takes this share of a screen of
// scrolling. Without it (phones), the walks happen in the gaps.
const MIN_OPEN_SIDE = 0.3;
const WALK_SPAN = 0.6;

// Explore mode: walking speed in cells per second, how close (in cells) a
// spot has to be to visit (an exhibit, which is too big to get any closer to,
// from its edge; a stage, from further off, unless there's a beach to skip
// stones from underfoot), and how far feet keep from the water's edge.
const EXPLORE_SPEED = 5.5;
const NEAR = 1.6;
const NEAR_EXHIBIT = 3.5;
const NEAR_STAGE = 3;
const EDGE = 0.3;
// Running: exploring, holding Shift or heading somewhere at least
// SPRINT_ROUTE cells off, he runs at RUN_SPEED cells a second; scrolling, he
// runs once he has to go faster than RUN_FROM cells a second to keep up,
// until he's down to WALK_FROM. Once he's run TIRED_AFTER cells (it wears
// off at RECOVER cells a second while he isn't running), he catches his
// breath when he stops, either way; it never stops him mid-run.
const RUN_SPEED = 10;
const SPRINT_ROUTE = 12;
const RUN_FROM = 9;
const WALK_FROM = 6;
const TIRED_AFTER = 16;
const RECOVER = 3;
// His click target: this wide for how tall the standing figure is on screen.
const HERO_WIDTH = 0.5;
// His sprite's cells have room above his head for raised hands; the click
// target is just the standing figure, a little headroom included.
const HERO_TALL = (HERO_SHEET.figure / HERO_SHEET.cell[1]) * 1.06;
// Sitting by the campfire, the camera comes this share of the way in, and
// looks between the character and the fire.
const FIRESIDE_ZOOM = 0.4;
// Looking at a landmark (lookAt), the camera comes this share of the way in.
const LOOK_ZOOM = 0.22;
// The dark behind the page's text (dither.js), in CSS pixels: how far past
// the text a column of it reaches, and fades over; how far past a section's
// top and bottom, on phones, and how close two sections are to share one
// patch; and how deep the strip behind the menu is. It comes and goes at
// NIGHT_RATE a second.
const NIGHT_REACH = 12;
const NIGHT_FADE = 130;
const NIGHT_PAD = 14;
const NIGHT_JOIN = 160;
const NIGHT_MENU = 104;
const NIGHT_RATE = 7;
// While a skipped stone is in the air, the camera looks this share of the
// way from the character to it. The character's throw (the swing, then the
// follow-through, held) takes THROW_SECONDS; the stone leaves his hand on
// the release frame.
const FOLLOW_STONE = 0.45;
const THROW_SECONDS = 1.2;
const RELEASE_SECONDS = RELEASE_FRAME * THROW_FRAME;
const EXPLORE_KEYS = {
  ArrowUp: "up",
  KeyW: "up",
  ArrowDown: "down",
  KeyS: "down",
  ArrowLeft: "left",
  KeyA: "left",
  ArrowRight: "right",
  KeyD: "right",
  ShiftLeft: "run",
  ShiftRight: "run",
};
// When nothing is moving (no scroll, the camera and character settled), the
// world redraws at this rate instead of every frame: the sea and leaves keep
// drifting, for half the work.
const IDLE_FPS = 30;
// Taps are aimed at the ground, or off the map, at a plane about as high as
// the islands' shoulders.
const TAP_HEIGHT = 0.8;

const smoothstep = (t) => t * t * (3 - 2 * t);

/**
 * Starts the world on `canvas` and runs it until dispose(). Throws if WebGL
 * can't start. The page is read every frame, and the elements below are
 * moved by writing their styles directly, so React never re-renders for it.
 *
 * - map, stops: worldMap.js, and the stage ids the character walks between.
 * - sections: the part of the page for each stop, in the same order.
 * - texts: every block of text on the page, for the world to go dark behind.
 * - landmarks: a Map from stage or exhibit id to the element placed over its
 *   landmark.
 * - layer: gets data-settled="true" while the camera rests on the overview,
 *   which shows the circles under the landmarks (index.css).
 * - titleBlock, surname, invite: what's under the word. The block is
 *   placed under the word in the overview; the rest fade in only once the
 *   camera has settled there, the invitation to explore only at the end of
 *   the page.
 * - hero: the element placed over the character, his click target (poke()).
 * - onNear: in Explore mode, called with the id of the spot the character
 *   is close enough to visit (a stage or exhibit id, "secret", "campfire"
 *   or "skipping"), or null.
 * - onActivity: in Explore mode, called with what the character is doing at
 *   a spot: "campfire" (sitting by it), "skipping" (at the water's edge,
 *   ready to throw), or null.
 * - onFirstFrame: called once the world has drawn its first frame.
 * - onLost: called if the browser takes the WebGL context away.
 *
 * In Explore mode (setExploring) the visitor walks the character instead of
 * the scroll: arrow keys or WASD, or walkTo() a point on screen. It can
 * startActivity() at the campfire or on any beach, and throwStone()
 * there.
 *
 * lookAt() points the camera at a landmark instead of the character, and
 * setPanel() makes room for something open over the page beside it.
 */
export function runWorld({
  canvas,
  map,
  stops,
  sections,
  texts,
  landmarks,
  layer,
  titleBlock,
  surname,
  invite,
  hero,
  onNear,
  onActivity,
  onFirstFrame,
  onLost,
}) {
  THREE.ColorManagement.enabled = false;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "low-power" });
  renderer.setPixelRatio(1);
  renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
  renderer.shadowMap.enabled = true;
  // Hardly any of it moves, so it's only drawn again when asked (scene.js).
  renderer.shadowMap.autoUpdate = false;

  const dither = createDither(renderer);
  const camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 1000);
  // Jason, drawn over the world at the screen's resolution (character.js),
  // in a scene of his own.
  const character = createCharacter(dither);
  const heroScene = new THREE.Scene();
  heroScene.add(character.sprite);


  let world = null;
  let layoutName = null;
  let overview = null;
  let size = [0, 0];
  let frameId = 0;
  let lastTime = 0;
  let reducedMotion = false;

  // The landmark the camera's on instead of the character, by id, and what's
  // open over the page beside it.
  let looking = null;
  let panel = null;
  // Stopping, once everything has settled where it's going.
  let pausing = false;
  // How dark it is now: [the column, the bands, the strip behind the menu].
  const dark = [0, 0, 0];

  let snap = true;
  let drawn = false;
  // Whether the last frame found everything settled, and the scroll then.
  let resting = false;
  let lastScrollY = -1;
  let distance = 0;
  let facing = 1;
  // Which way he's walking on screen: "side", "toward" the camera or "away".
  let view = "side";
  const cameraPosition = new THREE.Vector3();
  const cameraTarget = new THREE.Vector3();
  const overviewPosition = new THREE.Vector3();
  const goalPosition = new THREE.Vector3();
  const goalTarget = new THREE.Vector3();
  const projected = new THREE.Vector3();
  const edge = new THREE.Vector3();
  const right = new THREE.Vector3();
  const up = new THREE.Vector3();
  const shown = new Map();

  let exploring = false;
  // Where the explorer is, the route it's following, and whether it's far
  // enough to run.
  const explorer = { x: 0, z: 0, route: [], running: false };
  // Running, and how worn out he is from it (cells run lately).
  let sprinting = false;
  let winded = 0;
  // What the character is doing at a spot, and the one it's walking over
  // to do (startActivity). On a beach: where he stands and which way he
  // throws, whether he's aiming, seconds left of his throw, and the stone
  // waiting for its release.
  let activity = null;
  let headingTo = null;
  let skipFrom = null;
  let skipHeading = null;
  let aiming = false;
  let throwing = 0;
  let release = null;
  const held = new Set();
  let near = null;
  const raycaster = new THREE.Raycaster();
  const tap = new THREE.Vector2();

  // Hidden things are also invisible, so their buttons can't be clicked or
  // tabbed to; the visibility change waits for the fade (see the CSS
  // transitions on these elements).
  const show = (element, visible) => {
    if (shown.get(element) === visible) return;
    shown.set(element, visible);
    element.style.opacity = visible ? "1" : "0";
    element.style.visibility = visible ? "visible" : "hidden";
  };

  const setNear = (id) => {
    if (id === near) return;
    near = id;
    layer.dataset.near = id ?? "";
    onNear?.(id);
  };

  const setActivity = (value) => {
    headingTo = null;
    if (value === activity) return;
    if (activity === "skipping") {
      aiming = false;
      throwing = 0;
      release = null;
    }
    activity = value;
    onActivity?.(value);
  };

  // Puts the explorer where the scroll walk has the character.
  const placeExplorer = () => {
    const [x, , z] = world.pointAlong(distance);
    Object.assign(explorer, { x, z, route: [] });
  };

  // One frame of Explore mode: held keys steer, otherwise the explorer
  // follows its route. Returns whether the character moved.
  function stepExplorer(delta) {
    const along = (held.has("up") ? 1 : 0) - (held.has("down") ? 1 : 0);
    const across = (held.has("right") ? 1 : 0) - (held.has("left") ? 1 : 0);
    const start = [explorer.x, explorer.z];
    if (along || across) {
      setActivity(null);
      explorer.route = [];
      sprinting = held.has("run");
      const speed = sprinting ? RUN_SPEED : EXPLORE_SPEED;
      // Up walks away from the camera and right walks to the screen's right.
      let dx = groundAim.forward[0] * along + groundAim.right[0] * across;
      let dz = groundAim.forward[1] * along + groundAim.right[1] * across;
      const length = Math.hypot(dx, dz);
      dx = (dx / length) * speed * delta;
      dz = (dz / length) * speed * delta;
      // One axis at a time, so walking into the water slides along the shore.
      if (world.open(explorer.x + dx + Math.sign(dx) * EDGE, explorer.z)) explorer.x += dx;
      if (world.open(explorer.x, explorer.z + dz + Math.sign(dz) * EDGE)) explorer.z += dz;
    } else {
      sprinting = explorer.running && explorer.route.length > 0;
      let budget = (sprinting ? RUN_SPEED : EXPLORE_SPEED) * delta;
      while (budget > 0 && explorer.route.length) {
        const [tx, tz] = explorer.route[0];
        const gap = Math.hypot(tx - explorer.x, tz - explorer.z);
        if (gap <= budget) {
          explorer.x = tx;
          explorer.z = tz;
          explorer.route.shift();
          budget -= gap;
        } else {
          explorer.x += ((tx - explorer.x) / gap) * budget;
          explorer.z += ((tz - explorer.z) / gap) * budget;
          budget = 0;
        }
      }
      if (headingTo && !explorer.route.length) setActivity(headingTo);
    }
    return explorer.x !== start[0] || explorer.z !== start[1];
  }

  // The closest spot the explorer is within reach of, if any: `reachOf` says
  // how many cells off each can be.
  function closestSpot(reachOf) {
    let best = null;
    let bestGap = Infinity;
    for (const spot of world.spots) {
      const gap = Math.hypot(spot.x - explorer.x, spot.z - explorer.z);
      if (gap < reachOf(spot) && gap < bestGap) {
        best = spot.id;
        bestGap = gap;
      }
    }
    return best;
  }

  // What the explorer can visit: a spot close by; failing that, a beach to
  // skip stones from; failing that, a stage further off.
  function spotNearby() {
    return (
      closestSpot((spot) => (spot.exhibit ? NEAR_EXHIBIT : NEAR)) ??
      (activity === "skipping" || world.beachAt(explorer.x, explorer.z) ? "skipping" : null) ??
      closestSpot((spot) => (spot.stage ? NEAR_STAGE : 0))
    );
  }

  const onKey = (event) => {
    const key = EXPLORE_KEYS[event.code];
    if (!exploring || panel || !key || event.metaKey || event.ctrlKey || event.altKey) return;
    // (Shift on its own does nothing to prevent, and Shift+Tab should still
    // move focus.)
    if (key !== "run") event.preventDefault();
    if (event.type === "keydown") held.add(key);
    else held.delete(key);
  };
  const onBlur = () => held.clear();
  window.addEventListener("keydown", onKey);
  window.addEventListener("keyup", onKey);
  window.addEventListener("blur", onBlur);

  function setLayout(name) {
    if (world) {
      world.scene.remove(character.object);
      world.dispose();
    }
    world = buildWorld(map, name, stops);
    world.scene.add(character.object);
    layoutName = name;
    snap = true;
    setActivity(null);
    if (exploring) placeExplorer();
  }

  function resize(width, height) {
    size = [width, height];
    const pixelSize = pixelSizeFor(width);
    const pixels = [Math.ceil(width / pixelSize), Math.ceil(height / pixelSize)];
    // The world is drawn a pixel per world pixel, then blown up onto a canvas
    // at the screen's own resolution (up to 2x), where Jason is drawn too.
    const ratio = canvasRatio();
    renderer.setSize(Math.round(pixels[0] * pixelSize * ratio), Math.round(pixels[1] * pixelSize * ratio), false);
    canvas.style.width = `${pixels[0] * pixelSize}px`;
    canvas.style.height = `${pixels[1] * pixelSize}px`;
    dither.setSize(pixels[0], pixels[1], Math.round(pixelSize * ratio));

    camera.aspect = width / height;
    frameAt(0.5);

    const name = layoutFor(width, height);
    if (name !== layoutName) setLayout(name);
    overview = overviewPose(world.bounds, width / height, FOV);
    overviewPosition.set(...overview.position);

    // Put the text just under the word, as the settled overview shows it.
    frameAt(0.5);
    const probe = camera.clone();
    probe.position.copy(overviewPosition);
    probe.lookAt(...overview.target);
    probe.updateMatrixWorld();
    const { minX, maxX, maxZ } = world.bounds;
    projected.set((minX + maxX) / 2, 0, maxZ + 1.5).project(probe);
    titleBlock.style.top = `${((1 - projected.y) / 2) * height}px`;
  }

  // Shifts the projection so the look target sits at (frameX, FRAME_Y) on
  // screen rather than the center.
  function frameAt(frameX) {
    const [width, height] = size;
    camera.setViewOffset(width, height, (0.5 - frameX) * width, (0.5 - FRAME_Y) * height, width, height);
    camera.updateProjectionMatrix();
  }

  // `markers`: place the buttons on the circles rather than the landmarks.
  function placeLandmarks(width, height, markers) {
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    for (const { stage, exhibit, anchor, foot, size: span } of world.landmarks) {
      const element = landmarks.get(stage.id);
      if (!element) continue;
      // Pulled back there's only room to mark the stages.
      if (exhibit && markers) {
        element.style.visibility = "hidden";
        continue;
      }
      projected.set(...(markers ? foot : anchor)).project(camera);
      if (projected.z > 1 || Math.abs(projected.x) > 1.1 || Math.abs(projected.y) > 1.1) {
        element.style.visibility = "hidden";
        continue;
      }
      let side = MARKER_SIZE;
      if (!markers) {
        edge.set(...anchor).addScaledVector(right, span / 2).project(camera);
        side = Math.max(BUTTON_SIZE[0], Math.abs(edge.x - projected.x) * width);
        // (Unless it's what the camera has come right up to.)
        if (stage.id !== looking) side = Math.min(BUTTON_SIZE[1], side);
      }
      const x = ((projected.x + 1) / 2) * width - side / 2;
      const y = ((1 - projected.y) / 2) * height - side / 2 + (markers ? MARKER_DROP : 0);
      element.style.visibility = "visible";
      element.style.width = `${side}px`;
      element.style.height = `${side}px`;
      element.style.transform = `translate(${x}px, ${y}px)`;
    }
  }

  // Eases the dark behind the text toward where the page has it: a column
  // down the side if the page leaves the rest open, otherwise a band behind
  // each block of text. Returns whether it's settled.
  function fallNight({ column, open, blocks, away, menu, delta }) {
    const height = parseFloat(canvas.style.height);
    const pixel = pixelSizeFor(size[0]);
    const { uNightColumn, uNightBands, uNightTop } = dither.night;
    const goals = [open ? away : 0, open ? 0 : away, menu ? 1 : 0];
    const amount = snap || reducedMotion ? 1 : 1 - Math.exp(-NIGHT_RATE * delta);
    let settled = true;
    goals.forEach((goal, i) => {
      dark[i] += (goal - dark[i]) * amount;
      if (Math.abs(goal - dark[i]) < 0.004) dark[i] = goal;
      else settled = false;
    });
    uNightColumn.value.set((column.right + NIGHT_REACH) / pixel, NIGHT_FADE / pixel, dark[0]);
    uNightBands.value.forEach((band, i) => {
      const block = blocks[i];
      if (!block) {
        band.z = 0;
        return;
      }
      const next = blocks[i + 1];
      const bottom = next && next.top - block.bottom < NIGHT_JOIN ? next.top : block.bottom + NIGHT_PAD;
      band.set((height - bottom) / pixel, (height - block.top + NIGHT_PAD) / pixel, dark[1]);
    });
    uNightTop.value.set(NIGHT_MENU / pixel, dark[2]);
    return settled;
  }

  // His click target, over him on screen; only up close (`visible`).
  function placeHero(width, height, visible) {
    const { position, scale: size } = character.sprite;
    projected.copy(position).project(camera);
    up.setFromMatrixColumn(camera.matrixWorld, 1);
    edge.copy(position).addScaledVector(up, size.y * HERO_TALL).project(camera);
    const feet = [((projected.x + 1) / 2) * width, ((1 - projected.y) / 2) * height];
    const top = ((1 - edge.y) / 2) * height;
    const tall = feet[1] - top;
    if (!visible || projected.z > 1 || tall < 8 || feet[0] < 0 || feet[0] > width || feet[1] < 0 || top > height) {
      hero.style.visibility = "hidden";
      return;
    }
    const wide = tall * HERO_WIDTH;
    hero.style.visibility = "visible";
    hero.style.width = `${wide}px`;
    hero.style.height = `${tall}px`;
    hero.style.transform = `translate(${feet[0] - wide / 2}px, ${top}px)`;
  }

  function frame(now) {
    frameId = requestAnimationFrame(frame);
    const idle =
      resting &&
      window.scrollY === lastScrollY &&
      window.innerWidth === size[0] &&
      window.innerHeight === size[1] &&
      !held.size &&
      !explorer.route.length;
    if (idle && now - lastTime < 1000 / IDLE_FPS - 2) return;
    const delta = Math.min(0.05, (now - lastTime) / 1000);
    lastTime = now;
    lastScrollY = window.scrollY;

    // Read the page first, before writing any styles, so layout isn't forced twice.
    const width = window.innerWidth;
    const height = window.innerHeight;
    const { scrollY } = window;
    const pageHeight = document.documentElement.scrollHeight;
    const spans = sections.map((section) => {
      const rect = section.getBoundingClientRect();
      return { top: rect.top + scrollY, bottom: rect.bottom + scrollY };
    });
    const column = (panel ?? sections[0]).getBoundingClientRect();
    const blocks = (panel ? [panel] : texts).slice(0, NIGHT_BANDS).map((text) => text.getBoundingClientRect());
    if (width !== size[0] || height !== size[1]) resize(width, height);

    // The open side of the screen, if the page leaves one.
    const openLeft = column.left;
    const openRight = width - column.right;
    const open = Math.max(openLeft, openRight) >= width * MIN_OPEN_SIDE;
    const openCenter = openRight >= openLeft ? (column.right + width) / 2 : openLeft / 2;

    // The character: eased along the walk toward its spot for this scroll,
    // or, exploring, wherever the visitor walks it.
    const journey = journeyAt(scrollY, height, spans, pageHeight, open ? height * WALK_SPAN : 0);
    const from = world.stopDistance(journey.leg);
    const goal = from + (world.stopDistance(journey.leg + 1) - from) * journey.t;
    let before;
    let point;
    let walking;
    if (exploring) {
      before = world.groundAt(explorer.x, explorer.z);
      walking = stepExplorer(delta);
      point = world.groundAt(explorer.x, explorer.z);
      setNear(spotNearby());
    } else {
      before = world.pointAlong(distance);
      if (snap || reducedMotion) {
        distance = goal;
      } else {
        const step = (goal - distance) * (1 - Math.exp(-WALK_RATE * delta));
        const cap = MAX_WALK_SPEED * delta;
        distance += Math.max(-cap, Math.min(cap, step));
      }
      point = world.pointAlong(distance);
      walking = !snap && Math.abs(goal - distance) > 0.02;
      const speed = Math.hypot(point[0] - before[0], point[2] - before[2]) / Math.max(delta, 1e-3);
      sprinting = walking && !reducedMotion && speed > (sprinting ? WALK_FROM : RUN_FROM);
    }
    if (!walking) sprinting = false;
    // Running wears him out; when he stops, he catches his breath.
    const ran = sprinting ? Math.hypot(point[0] - before[0], point[2] - before[2]) : 0;
    winded = sprinting ? winded + ran : Math.max(0, winded - RECOVER * delta);
    if (winded >= TIRED_AFTER && !walking && !activity && !headingTo && !reducedMotion) {
      character.catchBreath();
      winded = 0;
    }

    // The camera: the follow pose and the overview, blended by the journey.
    // Exploring, it just follows, centered, since the page is out of the way;
    // by the campfire, it comes in close, and it watches a skipped stone go.
    // Pointed at a landmark, it goes there instead.
    const looked = looking && world.landmarks.find(({ stage }) => stage.id === looking);
    const pulledBack = exploring || looked ? 0 : smoothstep(journey.overview);
    let pose = blendPoses(followPose(looked ? looked.foot : point, width / height), overview, pulledBack);
    const sitting = activity === "campfire";
    const stone = activity === "skipping" ? world.skipping.stoneAt() : null;
    if (looked) {
      const target = [looked.foot[0], looked.foot[1] + 1.6, looked.foot[2]];
      const back = pose.position.map((v, i) => (v - pose.target[i]) * (1 - LOOK_ZOOM));
      pose = { position: target.map((v, i) => v + back[i]), target };
    } else if (sitting) {
      const { fire } = world.campfire;
      const between = [(point[0] + fire[0]) / 2, point[1] + 0.8, (point[2] + fire[2]) / 2];
      const back = pose.position.map((v, i) => (v - pose.target[i]) * (1 - FIRESIDE_ZOOM));
      pose = { position: between.map((v, i) => v + back[i]), target: between };
    } else if (stone) {
      const shift = [(stone[0] - point[0]) * FOLLOW_STONE, 0, (stone[2] - point[2]) * FOLLOW_STONE];
      pose = { position: pose.position.map((v, i) => v + shift[i]), target: pose.target.map((v, i) => v + shift[i]) };
    }
    const followX = open && (!exploring || panel) ? openCenter / width : 0.5;
    frameAt(followX + (0.5 - followX) * pulledBack);
    goalPosition.set(...pose.position);
    goalTarget.set(...pose.target);
    if (snap || reducedMotion) {
      cameraPosition.copy(goalPosition);
      cameraTarget.copy(goalTarget);
    } else {
      const ease = 1 - Math.exp(-CAMERA_RATE * delta);
      cameraPosition.lerp(goalPosition, ease);
      cameraTarget.lerp(goalTarget, ease);
    }
    camera.position.copy(cameraPosition);
    camera.lookAt(cameraTarget);
    camera.updateMatrixWorld();

    // Face the way the walk goes across the screen, the fire, or the throw
    // (his swing goes left to right; straight out from the screen, either).
    right.setFromMatrixColumn(camera.matrixWorld, 0);
    const [a, b] = sitting ? [point, world.campfire.fire] : [before, point];
    const across = (b[0] - a[0]) * right.x + (b[2] - a[2]) * right.z;
    if ((walking || sitting) && Math.abs(across) > 1e-4) facing = across < 0 ? -1 : 1;
    if (activity === "skipping") {
      const out = skipHeading[0] * right.x + skipHeading[1] * right.z;
      if (Math.abs(out) > 0.3) facing = out < 0 ? -1 : 1;
    }
    // Walking mostly up or down the screen, he walks away or toward the
    // camera; mostly across, side on. In between, he keeps the view he had.
    // Steering with keys, it's the way he's steered, not the way he goes (he
    // slides along shores).
    const moveX = point[0] - before[0];
    const moveZ = point[2] - before[2];
    const steering = exploring && [...held].some((key) => key !== "run");
    const sideways = steering ? (held.has("right") ? 1 : 0) - (held.has("left") ? 1 : 0) : across;
    const along = steering
      ? (held.has("up") ? 1 : 0) - (held.has("down") ? 1 : 0)
      : moveX * groundAim.forward[0] + moveZ * groundAim.forward[1];
    if (walking && Math.abs(along) > Math.abs(sideways) * 1.4) view = along > 0 ? "away" : "toward";
    else if (walking && Math.abs(sideways) > Math.abs(along)) view = "side";
    throwing = Math.max(0, throwing - delta);
    const footfall = character.update(point, {
      walking,
      sprinting,
      moved: Math.hypot(moveX, moveZ),
      view,
      sitting,
      aiming: activity === "skipping" && aiming,
      throwing: throwing > 0,
      facing,
      delta,
      eye: camera.position,
      still: reducedMotion,
    });
    if (footfall && !reducedMotion) world.footstep(point, now / 1000);

    const settled =
      !exploring &&
      !looked &&
      journey.overview >= 1 &&
      cameraPosition.distanceTo(overviewPosition) < overviewPosition.y * 0.01;
    show(surname, settled);
    if (layer.dataset.settled !== String(settled)) layer.dataset.settled = String(settled);
    show(invite, settled && scrollY >= height);
    if (!exploring) placeLandmarks(width, height, !looked && journey.overview > 0.5);
    placeHero(width, height, exploring || journey.overview < 0.5);
    const nightSettled = fallNight({
      column,
      open,
      blocks,
      away: panel ? 1 : exploring ? 0 : 1 - smoothstep(Math.max(0, journey.overview * 1.5 - 0.5)),
      menu: !panel && !exploring && scrollY > height * 0.6,
      delta,
    });

    // Fog starts past whatever the camera is looking at, so the horizon
    // dissolves but the subject never does.
    const reach = cameraPosition.distanceTo(cameraTarget);
    world.scene.fog.near = reach + 20;
    world.scene.fog.far = reach + 150;
    // The stone leaves his hand partway through the swing.
    if (release && throwing <= THROW_SECONDS - RELEASE_SECONDS) {
      const { skips, handlers } = release;
      release = null;
      world.skipping.throwStone(skipFrom, skipHeading, skips, now / 1000, false, handlers);
    }
    world.tick(reducedMotion ? 0 : now / 1000, camera, reducedMotion, point);
    if (world.shadowsMoved(now / 1000, camera, reducedMotion)) renderer.shadowMap.needsUpdate = true;
    dither.render(world.scene, camera);
    renderer.autoClear = false;
    renderer.render(heroScene, camera);
    renderer.autoClear = true;
    resting =
      !walking &&
      nightSettled &&
      cameraPosition.distanceToSquared(goalPosition) < 1e-4 &&
      cameraTarget.distanceToSquared(goalTarget) < 1e-4;
    if (!drawn) {
      drawn = true;
      onFirstFrame?.();
    }
    snap = false;
    if (pausing && resting) {
      cancelAnimationFrame(frameId);
      frameId = 0;
    }
  }

  const onContextLost = (event) => {
    event.preventDefault();
    cancelAnimationFrame(frameId);
    frameId = 0;
    onLost?.();
  };
  canvas.addEventListener("webglcontextlost", onContextLost);

  const start = () => {
    if (frameId) return;
    lastTime = performance.now();
    frameId = requestAnimationFrame(frame);
  };
  start();

  return {
    /**
     * Stops drawing once everything has settled, for while something covers
     * the world or a game needs the machine.
     */
    setPaused(paused) {
      pausing = paused;
      if (!paused) start();
    },
    /** Points the camera at a stage or exhibit, by id, or (null) back at the character. */
    lookAt(id) {
      looking = id;
      if (!pausing) start();
    },
    /**
     * An element open over the page, which hides meanwhile: the camera frames
     * things beside it, and it's dark behind it. Null when it closes.
     */
    setPanel(element) {
      panel = element;
      held.clear();
      if (element) explorer.route = [];
    },
    /** Jumps instead of easing, and stills the sea. */
    setReducedMotion(value) {
      reducedMotion = value;
    },
    /**
     * Hands the character to the visitor, starting where the scroll walk has
     * it, or hands it back to the scroll, which puts it back on the walk.
     */
    setExploring(value) {
      if (value === exploring) return;
      exploring = value;
      held.clear();
      layer.dataset.exploring = String(value);
      if (value) placeExplorer();
      else {
        setActivity(null);
        setNear(null);
      }
    },
    /**
     * Exploring: sits by the "campfire" (walking over to its seat first), or
     * on a beach, gets ready to skip stones ("skipping"), out over the open
     * water. onActivity hears once he's there.
     */
    startActivity(id) {
      if (!exploring || activity === id) return;
      if (id === "skipping") {
        const heading = world.beachAt(explorer.x, explorer.z);
        if (!heading) return;
        explorer.route = [];
        skipFrom = world.groundAt(explorer.x, explorer.z);
        skipHeading = heading;
        setActivity("skipping");
        return;
      }
      if (!world.campfire) return;
      const [x, , z] = world.campfire.seat;
      explorer.route = [...world.routeTo([explorer.x, explorer.z], [x, z]), [x, z]];
      headingTo = id;
    },
    /** Stops what the character is doing at a spot (gets up from the fire). */
    stopActivity() {
      setActivity(null);
    },
    /** On a beach: whether he's winding up while the meter runs. */
    setAiming(value) {
      aiming = value;
    },
    /**
     * On a beach: swings and throws a stone meant to skip `skips` times.
     * `handlers` hear each skip and the end (skipping.js).
     */
    throwStone(skips, handlers) {
      if (activity !== "skipping") return;
      aiming = false;
      throwing = THROW_SECONDS;
      if (reducedMotion) world.skipping.throwStone(skipFrom, skipHeading, skips, 0, true, handlers);
      else release = { skips, handlers };
    },
    /** Exploring: walks the character to the ground under a point on screen. */
    walkTo(clientX, clientY) {
      if (!exploring) return;
      setActivity(null);
      tap.set((clientX / size[0]) * 2 - 1, 1 - (clientY / size[1]) * 2);
      raycaster.setFromCamera(tap, camera);
      const { origin, direction } = raycaster.ray;
      if (direction.y >= 0) return;
      const reach = (TAP_HEIGHT - origin.y) / direction.y;
      const to = world.pick(raycaster) ?? [origin.x + direction.x * reach, origin.z + direction.z * reach];
      explorer.route = world.routeTo([explorer.x, explorer.z], to);
      explorer.running = explorer.route.length >= SPRINT_ROUTE;
    },
    /** Pokes the character (he's been clicked). */
    poke() {
      character.poke();
    },
    dispose() {
      cancelAnimationFrame(frameId);
      frameId = 0;
      canvas.removeEventListener("webglcontextlost", onContextLost);
      window.removeEventListener("keydown", onKey);
      window.removeEventListener("keyup", onKey);
      window.removeEventListener("blur", onBlur);
      world?.dispose();
      character.dispose();
      dither.dispose();
      renderer.dispose();
    },
  };
}
