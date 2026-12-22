import { experience } from "./experience";
import { NAME_LAYOUTS, buildLand } from "./nameIslands";
import { projects } from "./projects";

const playableCount = projects.filter((project) => project.playableEmbed).length;

const exhibit = (id, icon, title) => ({
  id,
  label: title,
  icon,
  banner: { title, detail: projects.find((project) => project.title === title).year },
  action: { type: "project", title },
});

/**
 * The world behind the page: islands that spell JASON., with a landmark per
 * stage (src/world).
 *
 * - stages: the main landmarks, in tab order. `icon` names what stands there
 *   (world/landmarks.js). `banner` is the text on its hover label. `action` is what clicking the landmark does:
 *     { type: "section", target }  scrolls to the section with that id
 *     { type: "link", href }       follows the link
 *     { type: "project", title }   opens that project, at its game if the
 *                                  stage is `playable`
 *   The section stages, in order, are the stops the character walks between
 *   as the page scrolls.
 * - exhibits: everything else to walk up to, off the paths: the projects
 *   that aren't stages. The same shape as stages. Pointing at a project in
 *   the page's list looks at its place here (placeOf).
 * - paths: which stages are connected. Shared by both layouts.
 * - layouts: where everything goes, per screen shape. `land` is a text grid
 *   from nameIslands.js, '#' for land and '.' for water, one character per
 *   cell. Stage positions and path bends are [col, row] (a bend can fall
 *   between cells). Bends are keyed "from>to" in the same order the path is
 *   listed in `paths`; a path curves smoothly through its bends (pathLine in
 *   mapGraph.js), or runs straight without any. Where a path crosses water,
 *   the world lays a plank bridge. `campfire` is the cell of
 *   the fire Explore mode can sit at, near the last stop, off the paths.
 *   `exhibits` are the cells the exhibits stand on.
 *
 * - secret: what Explore mode hides for people who wander. It washes up on
 *   the island of the `island` stage, as far from it as that island goes.
 *
 * Paths only meet at stages, and no two paths may leave a stage in the same
 * direction, so a direction always has one answer. worldMap.test.js checks
 * both layouts.
 */
export const worldMap = {
  start: "about",
  stages: [
    {
      id: "about",
      label: "About",
      icon: "house",
      banner: { title: "Jason's house", detail: "Start here" },
      action: { type: "section", target: "about" },
    },
    {
      id: "experience",
      label: "Experience",
      icon: "tower",
      banner: {
        title: "Experience",
        detail: `${experience.length} roles in AI agents, XR research and web`,
      },
      action: { type: "section", target: "experience" },
    },
    {
      id: "projects",
      label: "Projects",
      icon: "computer",
      banner: {
        title: "Projects",
        detail: `${projects.length} projects, ${playableCount} playable`,
      },
      action: { type: "section", target: "projects" },
    },
    {
      id: "contact",
      label: "Contact",
      icon: "letter",
      banner: { title: "Contact", detail: "Email, GitHub, LinkedIn" },
      action: { type: "section", target: "contact" },
    },
    {
      id: "resume",
      label: "Resume",
      icon: "scroll",
      banner: { title: "Resume", detail: "PDF" },
      action: { type: "link", href: "/resume.pdf" },
    },
    {
      id: "ship-happens",
      label: "Ship Happens",
      icon: "ship",
      banner: { title: "Ship Happens", detail: "Kiln Game Jam" },
      action: { type: "project", title: "Ship Happens" },
      playable: true,
      needsKeyboard: false,
    },
    {
      id: "shadow-boxing",
      label: "Shadow Boxing",
      icon: "ring",
      banner: { title: "Shadow Boxing", detail: "2-player boxing prototype" },
      action: { type: "project", title: "Shadow Boxing" },
      playable: true,
      needsKeyboard: true,
    },
  ],
  exhibits: [
    exhibit("code-injection", "cube", "Real Time Code Injection"),
    exhibit("spotlight", "board", "Spotlight."),
    exhibit("sheltering-wings", "birdhouse", "Sheltering Wings"),
    exhibit("jammed", "spikes", "Jammed!"),
    exhibit("yappify", "bubbles", "Yappify"),
    exhibit("wishbone", "wishbone", "Wishbone"),
    exhibit("this-website", "islands", "This Website"),
  ],
  secret: {
    island: "about",
    title: "A note in a bottle",
    text: "hello! this is a secret. thanks for taking a walk around. if you liked my website, i'd love to hear from you!!",
    sign: "Jason",
    action: { label: "say hi", type: "section", target: "contact" },
  },
  paths: [
    ["about", "experience"],
    ["experience", "projects"],
    ["projects", "contact"],
    ["contact", "ship-happens"],
    ["ship-happens", "shadow-boxing"],
    ["shadow-boxing", "resume"],
  ],
  layouts: {
    // Letter to letter along JASON., up and down: home on the J's hook,
    // Experience up on the A's crossbar, Projects at the foot of the S,
    // Contact partway up the O's right side, the games at the bottom of the
    // N, and the Resume on the dot.
    wide: {
      size: NAME_LAYOUTS.wide.size,
      land: buildLand(NAME_LAYOUTS.wide),
      stages: {
        about: [10, 32],
        experience: [33, 24],
        projects: [52, 32],
        contact: [81, 25],
        "ship-happens": [90, 32],
        "shadow-boxing": [101, 28],
        resume: [108, 32],
      },
      // Over the water from the J and up the A's left leg; down its right leg
      // and over to the S; along the bottom of the O, clear of the campfire,
      // and up its side. Each path keeps clear of its stages' landmarks (back
      // and to the right).
      bends: {
        "about>experience": [[15.5, 31.9], [20, 31], [24.5, 30], [27.5, 27.5]],
        "experience>projects": [[38.5, 25.5], [40, 30], [44.5, 32]],
        "projects>contact": [[58, 32.1], [65, 31.5], [72, 32.4], [79, 31.5]],
        "contact>ship-happens": [[85.5, 25.2], [89, 28]],
        "ship-happens>shadow-boxing": [[94.5, 32.2], [98, 30.5]],
        "shadow-boxing>resume": [[103.5, 30]],
      },
      // Inside the bottom of the O, below and left of the mailbox.
      campfire: [72, 29],
      // Up the S from the computer, then around the O.
      exhibits: {
        "code-injection": [60, 27],
        spotlight: [57, 21],
        "sheltering-wings": [50, 18],
        jammed: [47, 11],
        yappify: [56, 8],
        wishbone: [68, 18],
        "this-website": [74, 9],
      },
    },
    // JA over SON.: along the JA baseline, down to the top of the O, over to
    // the S, then along the SON. baseline.
    tall: {
      size: NAME_LAYOUTS.tall.size,
      land: buildLand(NAME_LAYOUTS.tall),
      stages: {
        about: [24, 28],
        experience: [40, 28],
        projects: [16, 39],
        contact: [27, 52],
        "ship-happens": [48, 52],
        "shadow-boxing": [60, 52],
        resume: [66, 60],
      },
      // Rounding each turn, and bowing toward the camera between the J and A.
      bends: {
        "about>experience": [[33.5, 29.4]],
        "experience>projects": [[40, 35.5], [36.5, 39]],
        "projects>contact": [[16, 48.5], [19.5, 52]],
        "shadow-boxing>resume": [[60, 57.5], [62.5, 60]],
      },
      // Up the O's left side, above the mailbox.
      campfire: [27, 46],
      // Down the S from the computer, then the O.
      exhibits: {
        "code-injection": [9, 38],
        spotlight: [5, 42],
        "sheltering-wings": [9, 49],
        jammed: [18, 58],
        yappify: [7, 61],
        wishbone: [39, 45],
        "this-website": [33, 61],
      },
    },
  },
};

/** The id of the stage or exhibit that stands for a project, if one does. */
export const placeOf = (title) =>
  [...worldMap.stages, ...worldMap.exhibits].find(({ action }) => action.type === "project" && action.title === title)?.id ?? null;
