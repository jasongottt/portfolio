import Lettering from "../components/Lettering";
import PixelIcon from "../components/PixelIcon";
import { DEEP, FOAM } from "../palette";

/**
 * The first screen. It's empty on purpose: the world behind the page shows
 * the name in islands, with the surname under it
 * (world/WorldBackground.jsx). The heading stays for screen readers and
 * search engines, and shows only if the world can't run (`showHeading`).
 */
export default function Hero({ heroRef, isPhone, showHeading }) {
  return (
    <header id="top" ref={heroRef} style={{ ...styles.landing, ...(isPhone ? styles.landingPhone : {}) }}>
      {showHeading ? (
        <div style={styles.fallback}>
          <h1 style={styles.name}>
            <span className="sr-only">Jason Gottesman</span>
            <Lettering text="Jason" height="clamp(72px, 12vw, 150px)" shadow={DEEP} />
            <Lettering text="Gottesman" height="clamp(30px, 5vw, 62px)" shadow={DEEP} />
          </h1>
        </div>
      ) : (
        <h1 className="sr-only">Jason Gottesman</h1>
      )}

      {!isPhone ? (
        // Steps with a CSS animation (index.css).
        <a href="#about" className="scroll-cue" style={styles.scrollCue} aria-label="Scroll to about section">
          <PixelIcon name="next" />
        </a>
      ) : null}
    </header>
  );
}

const styles = {
  landing: {
    position: "relative",
    height: "100svh",
    minHeight: "520px",
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
  },
  landingPhone: {
    minHeight: "480px",
  },
  fallback: {
    maxWidth: "880px",
    textAlign: "center",
    pointerEvents: "auto",
  },
  name: {
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    gap: "22px",
    margin: "0 0 22px",
    color: FOAM,
  },
  scrollCue: {
    position: "absolute",
    bottom: "22px",
    left: "50%",
    transform: "translateX(-50%)",
    color: FOAM,
    display: "flex",
    padding: "8px",
    pointerEvents: "auto",
  },
};
