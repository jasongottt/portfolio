import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { photos } from "../data/photos";
import { DEEP, FOAM, deep } from "../palette";
import PixelIcon from "./PixelIcon";
import { polaroidRow, printPadding } from "./polaroidLayout";

// Each print's tilt in degrees, top to bottom.
const TILTS = [-6, 5, -3];
// Pointed at, a print lifts this share of its width and straightens up.
const LIFT = 0.08;
const PAPER = "#f4f5f7";

// Motion's elements under capitalized names, which lint sees as used.
const MotionButton = motion.button;
const MotionDiv = motion.div;
const MotionFigure = motion.figure;

/**
 * Polaroids of Jason, lying in a loose row under the About text. Pointing at
 * one lifts it; clicking flies it out to the middle of the screen at full
 * size, and clicking again (or Escape) puts it back. The print in the row and
 * the open one share a layoutId, so Motion animates one into the other.
 * `onViewingChange` reports whether one is open, so the page can hold still
 * behind it.
 */
export default function Polaroids({ onViewingChange }) {
  const [open, setOpen] = useState(null);
  const reduceMotion = useReducedMotion();
  const prints = useRef([]);
  const closeRef = useRef(null);
  const lastOpen = useRef(null);
  const row = useRef(null);
  const [width, setWidth] = useState(0);

  useLayoutEffect(() => {
    const element = row.current;
    const measure = () => setWidth(element.offsetWidth);
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(element);
    return () => observer.disconnect();
  }, []);
  const { prints: places, height } = polaroidRow(width, photos.length);

  useEffect(() => {
    onViewingChange?.(open !== null);
  }, [open, onViewingChange]);

  // Focus the close button while one is open, Escape closes it, and focus
  // returns to its print in the row afterward.
  useEffect(() => {
    if (open === null) {
      const index = lastOpen.current;
      lastOpen.current = null;
      if (index !== null) requestAnimationFrame(() => prints.current[index]?.focus({ preventScroll: true }));
      return;
    }
    lastOpen.current = open;
    closeRef.current?.focus({ preventScroll: true });
    const onKeyDown = (event) => {
      if (event.key === "Escape") setOpen(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open]);

  const fly = reduceMotion ? { duration: 0 } : { type: "spring", stiffness: 260, damping: 30 };

  return (
    <>
      <div ref={row} style={{ ...styles.row, height }}>
        {places.map(({ left, top, width: wide }, index) => {
          const photo = photos[index];
          const place = { left, top, width: wide, padding: printPadding(wide), zIndex: index + 1 };
          const tilt = TILTS[index];
          // While open, an invisible stand-in holds its place in the row.
          if (open === index) return <span key={photo.src} aria-hidden="true" style={{ ...styles.print, ...place, visibility: "hidden" }} />;
          const lifted = reduceMotion ? undefined : { y: -LIFT * wide, rotate: tilt / 3, zIndex: 5 };
          return (
            <MotionButton
              key={photo.src}
              ref={(element) => (prints.current[index] = element)}
              type="button"
              layoutId={`polaroid-${index}`}
              style={{ ...styles.print, ...place, rotate: tilt }}
              whileHover={lifted}
              whileFocus={lifted}
              transition={fly}
              onClick={() => setOpen(index)}
              aria-label={`Open photo: ${photo.caption}`}
            >
              <img src={photo.thumb} alt="" loading="lazy" style={styles.photo} />
            </MotionButton>
          );
        })}
      </div>

      {createPortal(
        <AnimatePresence>
          {open !== null ? (
            <MotionDiv
              key="viewer"
              style={styles.overlay}
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: reduceMotion ? 0 : 0.2 }}
              onClick={() => setOpen(null)}
              role="dialog"
              aria-modal="true"
              aria-label={photos[open].caption}
            >
              <button ref={closeRef} type="button" className="plain" style={styles.close} aria-label="Close photo">
                <PixelIcon name="close" />
              </button>
              <MotionFigure layoutId={`polaroid-${open}`} style={{ ...styles.open, rotate: 0 }} transition={fly}>
                <img src={photos[open].src} alt={photos[open].alt} style={styles.photo} />
                <figcaption style={styles.caption}>{photos[open].caption}</figcaption>
              </MotionFigure>
            </MotionDiv>
          ) : null}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}

const styles = {
  row: {
    position: "relative",
    marginTop: "34px",
  },
  print: {
    position: "absolute",
    appearance: "none",
    display: "block",
    border: "none",
    backgroundColor: PAPER,
    boxShadow: `0 1px 12px ${deep(0.7)}`,
    cursor: "pointer",
    pointerEvents: "auto",
  },
  photo: {
    display: "block",
    width: "100%",
    aspectRatio: "3 / 4",
    objectFit: "cover",
  },
  overlay: {
    position: "fixed",
    inset: 0,
    zIndex: 30,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "24px",
    backgroundColor: deep(0.88),
    cursor: "zoom-out",
  },
  close: {
    position: "absolute",
    top: "20px",
    right: "20px",
    display: "grid",
    placeItems: "center",
    width: "40px",
    height: "40px",
    padding: 0,
    color: FOAM,
  },
  // The open print: as tall as fits, paper margins scaled up to match.
  open: {
    width: "min(86vw, calc(74vh * 0.75 + 36px))",
    margin: 0,
    padding: "18px 18px 0",
    backgroundColor: PAPER,
  },
  caption: {
    padding: "16px 8px 20px",
    textAlign: "center",
    fontSize: "1.1rem",
    fontWeight: 600,
    color: DEEP,
  },
};
