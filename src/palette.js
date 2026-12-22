/**
 * The page's colors, from the world's own ramps (world/dusk.js). Text sits
 * straight on the sea, which goes dark behind it (world/dither.js), so there
 * are no surfaces here: only what's written on the water. index.css repeats
 * the few its hover states need.
 */
import { FOLIAGE_RAMP, SEA_RAMP } from "./world/dusk";

export { GOLD, MINT } from "./world/dusk";

export const FOAM = "#e9eff8";
// Quieter: dates, captions, asides.
export const HAZE = SEA_RAMP[5];
// The autumn leaves' orange, for small marks.
export const LEAF = FOLIAGE_RAMP[4];

// The dark water itself, for the few things that need something behind them.
export const NIGHT = SEA_RAMP[1];
export const DEEP = SEA_RAMP[0];
export const deep = (alpha) => `rgb(7 6 26 / ${alpha})`;
