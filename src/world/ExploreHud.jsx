import { useEffect, useRef } from "react";
import { worldMap } from "../data/worldMap";
import { DEEP, FOAM, HAZE, LEAF, MINT, NIGHT } from "../palette";
import { SWEET, meterAt } from "./skipStones";

// What the button says at each stage and exhibit.
const invitation = ({ action, playable, banner }) => {
  const verb = action.type === "link" ? "Open" : action.type === "section" ? "Visit" : playable ? "Play" : "Look at";
  return `${verb} ${banner.title}`;
};

const skipsText = (count) => `${count} ${count === 1 ? "skip" : "skips"}`;

// The skipping game's prompt (WorldBackground.jsx keeps the game): the meter
// to time a throw on, the count as the stone skips, then how it went.
function skippingPrompt(skip, best) {
  if (skip.phase === "aim") return { meter: skip.since, verb: "Throw" };
  if (skip.phase === "flying") return { note: skip.count ? skipsText(skip.count) : "…" };
  const result =
    skip.skips === 0 ? "Plunk. No skips" : `${skipsText(skip.skips)}${skip.ashore ? ", all the way across!" : "!"}`;
  return { note: result, aside: skip.newBest ? "New best!" : `Best ${best}`, accent: skip.newBest, verb: "Again" };
}

// A track with the sweet spot in the middle and a marker sweeping across it,
// on the same clock the throw reads (meterAt).
function SkipMeter({ since }) {
  const markerRef = useRef(null);
  useEffect(() => {
    let frame = requestAnimationFrame(function sweep(now) {
      if (markerRef.current) markerRef.current.style.left = `${meterAt(now - since) * 100}%`;
      frame = requestAnimationFrame(sweep);
    });
    return () => cancelAnimationFrame(frame);
  }, [since]);
  return (
    <span style={styles.meter} aria-hidden="true">
      <span style={styles.sweet} />
      <span ref={markerRef} style={styles.marker} />
    </span>
  );
}

/**
 * Explore mode's controls over the world: Leave, in the nav's corner, and
 * when the character is close to something, a button to visit it, popping
 * up along the bottom. `near` is a stage or exhibit id, "secret", "campfire",
 * "skipping", or null. `activity` is what the character is doing at a spot
 * (runWorld.js): by the campfire, the button gets up again; at the beach,
 * `skip` is the skipping game (its meter and count show over the button),
 * and `best` the best throw yet.
 */
export function ExploreHud({ hudRef, isPhone, near, activity, skip, best, onVisit, onLeave }) {
  const place = [...worldMap.stages, ...worldMap.exhibits].find((s) => s.id === near);
  const prompt =
    activity === "campfire" ? { verb: "Get up" }
    : activity === "skipping" && skip ? skippingPrompt(skip, best)
    : place ? { verb: invitation(place) }
    : near === "secret" ? { verb: "Read the note" }
    : near === "campfire" ? { verb: "Sit by the fire" }
    : near === "skipping" ? { verb: "Skip a stone" }
    : null;

  return (
    <div ref={hudRef} tabIndex={-1} role="region" aria-label="Explore mode" style={styles.hud}>
      <button
        type="button"
        className="button"
        style={{ ...styles.leave, ...styles.corner, ...(isPhone ? styles.cornerPhone : {}) }}
        onClick={onLeave}
      >
        Leave
        {!isPhone ? <kbd style={styles.kbd}>Esc</kbd> : null}
      </button>
      <div style={{ ...styles.prompt, ...(isPhone ? styles.promptPhone : {}) }} aria-live="polite">
        {prompt ? (
          // Keyed by the spot, so it pops up again at the next one.
          <div key={near ?? activity} className="explore-pop" style={styles.pop}>
            {prompt.meter !== undefined || prompt.note ? (
              <p style={styles.tag}>
                {prompt.meter !== undefined ? <SkipMeter since={prompt.meter} /> : prompt.note}
                {prompt.aside ? <span style={prompt.accent ? styles.accent : styles.aside}>{prompt.aside}</span> : null}
              </p>
            ) : null}
            {prompt.verb ? (
              <button type="button" className="button" style={styles.visit} onClick={() => onVisit(near)}>
                {prompt.verb}
                {!isPhone ? <kbd style={styles.kbd}>Enter</kbd> : null}
              </button>
            ) : null}
          </div>
        ) : null}
      </div>
    </div>
  );
}

/** The secret's note, over the world, with a way to act on it. */
export function ExploreNote({ onAction, onClose }) {
  const { title, text, sign, action } = worldMap.secret;
  return (
    <div role="dialog" aria-modal="true" aria-labelledby="explore-note-title" style={styles.note}>
      <p id="explore-note-title" style={styles.noteTitle}>
        {title}
      </p>
      <p style={styles.noteText}>{text}</p>
      <p style={styles.noteSign}>{sign}</p>
      <div style={styles.noteActions}>
        <button type="button" className="button" style={styles.noteAction} onClick={onAction} autoFocus>
          {action.label}
        </button>
        <button type="button" className="text-link" style={styles.noteClose} onClick={onClose}>
          Close
        </button>
      </div>
    </div>
  );
}

// A patch of dark water, for what has to be read over the lit world.
const plate = {
  border: "none",
  backgroundColor: NIGHT,
  color: FOAM,
  pointerEvents: "auto",
};

const button = {
  display: "inline-flex",
  alignItems: "center",
  gap: "10px",
  padding: "9px 16px 10px",
  fontSize: "0.95rem",
  fontWeight: 600,
  lineHeight: 1.3,
  cursor: "pointer",
  whiteSpace: "nowrap",
};

const styles = {
  // Over the whole world, letting clicks through to it but for the buttons.
  hud: {
    position: "absolute",
    inset: 0,
    pointerEvents: "none",
    outline: "none",
  },
  corner: {
    position: "absolute",
    top: "16px",
    right: "18px",
  },
  cornerPhone: {
    top: "12px",
    right: "14px",
  },
  prompt: {
    position: "absolute",
    left: 0,
    right: 0,
    bottom: "32px",
    display: "flex",
    justifyContent: "center",
    pointerEvents: "none",
  },
  promptPhone: {
    bottom: "24px",
  },
  pop: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "16px",
  },
  // The skipping meter or count, over the button.
  tag: {
    ...plate,
    display: "flex",
    alignItems: "center",
    gap: "12px",
    margin: 0,
    padding: "8px 14px",
    fontSize: "0.95rem",
    fontWeight: 600,
  },
  aside: {
    fontWeight: 400,
    color: HAZE,
  },
  accent: {
    color: MINT,
  },
  meter: {
    position: "relative",
    display: "block",
    width: "clamp(110px, 30vw, 200px)",
    height: "12px",
    backgroundColor: "#2f4a7c",
  },
  sweet: {
    position: "absolute",
    top: 0,
    bottom: 0,
    left: `${(0.5 - SWEET) * 100}%`,
    width: `${SWEET * 200}%`,
    backgroundColor: MINT,
  },
  marker: {
    position: "absolute",
    top: "-6px",
    bottom: "-6px",
    left: 0,
    width: "6px",
    marginLeft: "-3px",
    backgroundColor: FOAM,
  },
  visit: {
    ...button,
    ...plate,
  },
  leave: {
    ...button,
    ...plate,
  },
  kbd: {
    fontFamily: "inherit",
    fontSize: "0.8rem",
    fontWeight: 400,
    color: HAZE,
  },
  note: {
    ...plate,
    position: "absolute",
    top: "50%",
    left: "50%",
    transform: "translate(-50%, -50%)",
    width: "min(420px, calc(100% - 32px))",
    padding: "26px 28px 28px",
  },
  noteTitle: {
    margin: "0 0 10px",
    fontSize: "1.12rem",
    fontWeight: 700,
  },
  noteText: {
    margin: 0,
    lineHeight: 1.6,
  },
  noteSign: {
    margin: "10px 0 22px",
    fontWeight: 600,
    color: LEAF,
  },
  noteActions: {
    display: "flex",
    alignItems: "center",
    gap: "18px",
  },
  noteAction: {
    ...button,
    border: "none",
    backgroundColor: MINT,
    color: DEEP,
  },
  noteClose: {
    fontSize: "0.95rem",
    fontWeight: 600,
  },
};
