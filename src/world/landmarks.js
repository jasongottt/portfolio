import * as THREE from "three";
import { landCode, seaCode } from "./dither";
import { GOLD, MINT } from "./dusk";

/**
 * What stands on the islands: one for each stage and exhibit of worldMap.js,
 * by its `icon`. They're low boxes and cones in landmark units (scene.js
 * scales them up), standing on y = 0 and facing +z. The projects' each act
 * out what the project does.
 *
 * Bodies are land codes, so they're painted from the islands' own ramp;
 * anything lit or colored is an accent, drawn in its real color (dither.js).
 */

const PALE = "#d5e3f5";
const ORANGE = "#ef8a3c";

// Which entry of a cycle it is at `seconds`, each lasting `each` seconds, and
// how far into it (0 to 1).
const beat = (seconds, each, count) => {
  const at = seconds / each;
  return [Math.floor(at) % count, at % 1];
};
const ease = (t) => t * t * (3 - 2 * t);

function createKit(keep) {
  const lambert = (options) => keep(new THREE.MeshLambertMaterial({ flatShading: true, ...options }));
  const accents = new Map();
  // Lit well up from inside, so it stays bright on its shaded sides.
  const accent = (hex) => {
    if (!accents.has(hex)) accents.set(hex, lambert({ color: hex, emissive: new THREE.Color(hex).multiplyScalar(0.45) }));
    return accents.get(hex);
  };
  const mesh = (geometry, material, x, y, z) => {
    const part = new THREE.Mesh(keep(geometry), material);
    part.position.set(x, y, z);
    return part;
  };
  const group = (x, y, z, ...parts) => {
    const whole = new THREE.Group();
    whole.position.set(x, y, z);
    whole.add(...parts);
    return whole;
  };
  return {
    keep,
    accent,
    group,
    body: lambert({ color: landCode(0.95) }),
    stone: lambert({ color: landCode(0.6) }),
    dark: lambert({ color: landCode(0.3) }),
    sea: lambert({ color: seaCode(0.5) }),
    mint: lambert({ color: MINT, emissive: 0x3a9c6e }),
    gold: lambert({ color: GOLD, emissive: 0xa4741e }),
    box: (w, h, d, material, x, y, z) => mesh(new THREE.BoxGeometry(w, h, d), material, x, y, z),
    cone: (radius, height, material, x, y, z, sides = 4) => {
      const part = mesh(new THREE.ConeGeometry(radius, height, sides), material, x, y, z);
      part.rotation.y = Math.PI / 4;
      return part;
    },
  };
}

const turned = (part, x, y, z) => {
  part.rotation.set(x, y, z);
  return part;
};

/**
 * Each returns its parts, and update(seconds) if anything on it moves.
 */
export const LANDMARKS = {
  house: ({ box, cone, body, gold }) => ({
    parts: [box(1.4, 1, 1.2, body, 0, 0.5, 0), cone(1.2, 0.9, body, 0, 1.45, 0), box(0.3, 0.3, 0.05, gold, -0.35, 0.55, 0.62)],
  }),

  tower: ({ box, cone, body, gold }) => ({
    parts: [box(0.8, 3.2, 0.8, body, 0, 1.6, 0), cone(0.75, 1.1, body, 0, 3.75, 0), box(0.3, 0.35, 0.82, gold, 0, 2.6, 0)],
  }),

  computer: ({ box, body, mint }) => ({
    parts: [box(1.6, 1.1, 0.25, body, 0, 1.15, 0), box(1.3, 0.8, 0.05, mint, 0, 1.15, 0.14), box(0.25, 0.6, 0.25, body, 0, 0.3, 0)],
  }),

  // A mailbox, flag up.
  letter: ({ box, body, gold }) => ({
    parts: [box(0.2, 1, 0.2, body, 0, 0.5, 0), box(0.6, 0.55, 1, body, 0, 1.25, 0), box(0.05, 0.35, 0.3, gold, 0.33, 1.5, 0.2)],
  }),

  scroll: ({ box, body, gold }) => ({
    parts: [box(0.9, 1.2, 0.12, body, 0, 0.7, 0), box(0.6, 0.06, 0.13, gold, 0, 0.95, 0), box(0.6, 0.06, 0.13, gold, 0, 0.7, 0)],
  }),

  ship: ({ box, cone, body, mint }) => ({
    parts: [box(2, 0.45, 0.8, body, 0, 0.25, 0), box(0.1, 2.4, 0.1, body, 0, 1.5, 0), cone(0.75, 1.8, mint, 0.45, 1.6, 0, 3)],
  }),

  ring: ({ box, body, mint, gold }) => ({
    parts: [
      box(2, 0.3, 2, body, 0, 0.15, 0),
      ...[-0.9, 0.9].flatMap((x) => [-0.9, 0.9].map((z) => box(0.12, 0.9, 0.12, gold, x, 0.75, z))),
      box(1.8, 0.05, 0.05, mint, 0, 0.7, 0.9),
      box(1.8, 0.05, 0.05, mint, 0, 0.7, -0.9),
    ],
  }),

  // Real Time Code Injection: a cube that does what it's told. It goes
  // green, shrinks, spins, hops.
  cube: ({ box, body, stone, keep }) => {
    const orders = [
      { color: PALE, size: 1, spin: 0.4, hop: 0 },
      { color: MINT, size: 1, spin: 0.4, hop: 0 },
      { color: MINT, size: 0.42, spin: 0.4, hop: 0 },
      { color: ORANGE, size: 1.15, spin: 5, hop: 0 },
      { color: GOLD, size: 0.85, spin: 0.4, hop: 0.55 },
    ].map((order) => ({ ...order, color: new THREE.Color(order.color) }));
    const skin = keep(new THREE.MeshLambertMaterial({ flatShading: true }));
    const cube = box(0.85, 0.85, 0.85, skin, 0, 1.3, 0);
    let turn = 0.5;
    let last = 0;
    return {
      parts: [box(1.3, 0.3, 1.3, stone, 0, 0.15, 0), box(0.95, 0.25, 0.95, body, 0, 0.42, 0), cube],
      update(seconds) {
        const [index, through] = beat(seconds, 2.2, orders.length);
        const from = orders[(index + orders.length - 1) % orders.length];
        const to = orders[index];
        const t = ease(Math.min(1, through * 5));
        const mix = (key) => from[key] + (to[key] - from[key]) * t;
        turn += mix("spin") * Math.min(0.1, Math.max(0, seconds - last));
        last = seconds;
        skin.color.copy(from.color).lerp(to.color, t);
        skin.emissive.copy(skin.color).multiplyScalar(0.4);
        cube.scale.setScalar(mix("size"));
        cube.rotation.y = turn;
        cube.position.y = 1.3 + Math.sin(seconds * 1.8) * 0.06 + Math.abs(Math.sin(seconds * 6)) * mix("hop");
      },
    };
  },

  // Spotlight.: a task board in the dark, and the lamp that lights up one
  // card at a time.
  board: ({ box, cone, group, body, dark, gold, stone, mint, accent }) => {
    const spots = [
      [-0.72, 1.62], [-0.72, 1.3], [-0.72, 0.98],
      [0, 1.62], [0, 1.3],
      [0.72, 1.62], [0.72, 1.3], [0.72, 0.98],
    ];
    const lit = [gold, mint, accent(ORANGE), gold, accent(PALE), mint, gold, accent(ORANGE)];
    const cards = spots.map(([x, y]) => box(0.54, 0.22, 0.08, stone, x, y, 0.09));
    const head = group(-1.45, 2.15, 0.55, turned(cone(0.28, 0.5, body, 0, 0, 0, 6), 0, 0, Math.PI / 2 + 0.5));
    // Where it wanders: not in order, like a cursor.
    const wander = [0, 3, 4, 7, 6, 5, 3, 1, 2, 4];
    return {
      parts: [
        box(2.3, 1.35, 0.1, dark, 0, 1.3, 0),
        box(0.12, 1.4, 0.12, body, -1, 0.7, -0.05),
        box(0.12, 1.4, 0.12, body, 1, 0.7, -0.05),
        box(0.09, 2.1, 0.09, body, -1.5, 1.05, 0.55),
        head,
        ...cards,
      ],
      update(seconds) {
        const on = wander[beat(seconds, 0.75, wander.length)[0]];
        cards.forEach((card, i) => {
          card.material = i === on ? lit[i] : stone;
          card.position.z = i === on ? 0.13 : 0.09;
        });
        head.rotation.y = spots[on][0] * -0.25;
        head.rotation.z = (spots[on][1] - 1.3) * 0.5;
      },
    };
  },

  // Sheltering Wings: a birdhouse, with wings.
  birdhouse: ({ box, cone, group, body, dark, gold, accent }) => {
    const wing = (side) => {
      const feathers = [0, 1, 2].map((i) => box(0.34, 0.09, 0.62 - i * 0.14, accent(PALE), side * (0.2 + i * 0.32), i * 0.03, -i * 0.05));
      return group(side * 0.42, 1.85, 0, ...feathers);
    };
    const [left, right] = [wing(-1), wing(1)];
    return {
      parts: [
        box(0.16, 1.4, 0.16, dark, 0, 0.7, 0),
        box(0.84, 0.8, 0.76, body, 0, 1.75, 0),
        cone(0.82, 0.62, body, 0, 2.45, 0),
        box(0.26, 0.28, 0.06, dark, 0, 1.82, 0.38),
        box(0.08, 0.08, 0.26, gold, 0, 1.55, 0.48),
        left,
        right,
      ],
      update(seconds) {
        // A few beats, then a rest.
        const flap = Math.sin(seconds * 7) * Math.max(0, Math.sin(seconds * 0.9)) * 0.55 + 0.25;
        left.rotation.z = -flap;
        right.rotation.z = flap;
      },
    };
  },

  // Jammed!: walls of spikes closing on whoever's inside, with one way out.
  spikes: ({ box, cone, group, stone, dark, body, gold }) => {
    const wall = (turn) => {
      const teeth = [];
      for (const y of [0.35, 0.85]) {
        for (const x of [-0.55, 0, 0.55]) teeth.push(turned(cone(0.17, 0.42, body, x, y, 0.27), Math.PI / 2, 0, 0));
      }
      const part = group(0, 0.15, 0, box(1.75, 1.2, 0.14, stone, 0, 0.6, 0), ...teeth);
      part.rotation.y = turn;
      return part;
    };
    const walls = [[wall(0), 0, -1], [wall(Math.PI / 2), -1, 0], [wall(-Math.PI / 2), 1, 0]];
    const player = box(0.26, 0.42, 0.26, gold, 0, 0.36, 0);
    return {
      parts: [box(2.5, 0.15, 2.5, dark, 0, 0.075, 0), player, ...walls.map(([part]) => part)],
      update(seconds) {
        // Creeping in, then snapping back.
        const through = (seconds / 3.6) % 1;
        const gap = through < 0.8 ? 1.15 - ease(through / 0.8) * 0.45 : 0.7 + ease((through - 0.8) / 0.2) * 0.45;
        for (const [part, x, z] of walls) part.position.set(x * gap, 0.15, z * gap);
        // Out the open side just in time, and back in for another go.
        const out = Math.max(0, Math.min(1, (through - 0.55) / 0.2)) - Math.max(0, (through - 0.9) / 0.1);
        player.position.set(0, 0.36 + Math.abs(Math.sin(seconds * 9)) * 0.1 * (out > 0 && out < 1 ? 1 : 0), ease(Math.max(0, out)) * 1.05);
      },
    };
  },

  // Yappify: two speech bubbles that won't let each other finish.
  bubbles: ({ box, cone, group, dark, mint, accent }) => {
    const bubble = (x, y, side, material) => {
      const dots = [-0.28, 0, 0.28].map((dx) => box(0.13, 0.13, 0.06, dark, dx, 0, 0.14));
      const tail = turned(cone(0.16, 0.34, material, side * 0.34, -0.46, 0), Math.PI, 0, side * -0.3);
      return { whole: group(x, y, 0, box(1.15, 0.7, 0.24, material, 0, 0, 0), tail, ...dots), dots };
    };
    const pair = [bubble(-0.44, 0.95, -1, mint), bubble(0.4, 1.72, 1, accent(PALE))];
    return {
      parts: pair.map(({ whole }) => whole),
      update(seconds) {
        pair.forEach(({ whole, dots }, i) => {
          const through = (seconds / 2.4 + i * 0.5) % 1;
          const talking = through < 0.55;
          const pop = talking ? 1 + Math.sin(Math.min(1, through * 7) * Math.PI) * 0.18 : 0.82;
          whole.scale.setScalar(pop);
          dots.forEach((dot, k) => (dot.position.y = talking ? Math.max(0, Math.sin(seconds * 9 - k * 0.9)) * 0.12 : 0));
        });
      },
    };
  },

  // Wishbone: the wishbone, with a star to wish on.
  wishbone: ({ box, body, gold, accent, keep }) => {
    const star = new THREE.Mesh(keep(new THREE.OctahedronGeometry(0.26, 0)), gold);
    const bone = accent(PALE);
    return {
      parts: [
        box(1.5, 0.28, 0.8, body, 0, 0.14, 0),
        turned(box(0.2, 1.75, 0.2, bone, -0.36, 1.1, 0), 0, 0, -0.36),
        turned(box(0.2, 1.75, 0.2, bone, 0.36, 1.1, 0), 0, 0, 0.36),
        box(0.3, 0.5, 0.26, bone, 0, 2.1, 0),
        star,
      ],
      update(seconds) {
        star.position.set(0, 1, 0.05);
        star.rotation.y = seconds * 1.6;
        // Twinkling.
        star.scale.setScalar(0.85 + Math.max(0, Math.sin(seconds * 2.4)) * 0.4);
      },
    };
  },

  // This Website: the islands, on the islands.
  islands: ({ box, group, body, dark, sea, gold, keep, land }) => {
    const cell = 2.7 / land.cols;
    const cells = [];
    for (let row = 0; row < land.rows; row++) for (let col = 0; col < land.cols; col++) if (land.isLand(col, row)) cells.push([col, row]);
    const letters = new THREE.InstancedMesh(keep(new THREE.BoxGeometry(cell, 0.1, cell * 1.25)), gold, cells.length);
    const matrix = new THREE.Matrix4();
    cells.forEach(([col, row], i) =>
      letters.setMatrixAt(i, matrix.makeTranslation((col - land.cols / 2) * cell, 0.1, (row - land.rows / 2) * cell * 1.25))
    );
    keep(letters);
    const depth = land.rows * cell * 1.25 + 0.1;
    const top = group(0, 1.05, 0, box(2.95, 0.12, depth + 0.16, body, 0, 0, 0), box(2.75, 0.06, depth, sea, 0, 0.06, 0), letters);
    // Leaning toward the camera, so it reads.
    top.rotation.x = 0.55;
    return { parts: [box(0.3, 1, 0.3, dark, -0.9, 0.45, -0.1), box(0.3, 1, 0.3, dark, 0.9, 0.45, -0.1), top] };
  },
};

/**
 * The makings of every landmark, sharing materials: make(icon) returns
 * { object, update }. `land` is the wide layout's land (mapGraph.js), which
 * the model of the islands is made from. `keep` hears about everything that
 * needs disposing.
 */
export function createLandmarks(keep, land) {
  const kit = { ...createKit(keep), land };
  return {
    kit,
    make(icon) {
      const { parts, update } = LANDMARKS[icon](kit);
      const object = new THREE.Group();
      object.add(...parts);
      update?.(0);
      return { object, update };
    },
  };
}
