import { useEffect, useState } from "react";
import { worldMap } from "../data/worldMap";
import { FOAM, HAZE, MINT, deep } from "../palette";
import PixelIcon from "./PixelIcon";

// One link per section the character walks to.
const navSections = worldMap.stages
  .filter((stage) => stage.action.type === "section")
  .map((stage) => ({ id: stage.action.target, label: stage.label }));

// A section counts as the current one once its top passes this far down
// the screen.
const CURRENT_LINE = 0.45;

/**
 * The section links, written along the top of the world, which goes dark
 * behind them (world/runWorld.js): the right corner on desktop, a row across
 * the top on phones, on dark water of its own since the page scrolls under
 * it. They appear once the first screen is behind you, with a game menu's
 * cursor by the section you're in. `onExplore`, when the world can run, adds
 * an Explore link; `hidden` puts it all away.
 */
export default function Nav({ heroRef, isPhone, hidden, onExplore }) {
  const [pastHero, setPastHero] = useState(false);
  const visible = pastHero && !hidden;
  const [current, setCurrent] = useState(null);

  // Measuring the header rather than the viewport keeps the reveal honest
  // whatever the first screen's height.
  useEffect(() => {
    const onScroll = () => {
      const heroHeight = heroRef.current?.offsetHeight ?? window.innerHeight;
      setPastHero(window.scrollY > heroHeight * 0.6);
      const line = window.innerHeight * CURRENT_LINE;
      let id = null;
      for (const section of navSections) {
        const top = document.getElementById(section.id)?.getBoundingClientRect().top;
        if (top !== undefined && top <= line) id = section.id;
      }
      setCurrent(id);
    };

    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    return () => {
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
    };
  }, [heroRef]);

  const link = { ...styles.link, ...(isPhone ? styles.linkPhone : {}) };

  return (
    <nav
      style={{
        ...styles.nav,
        ...(isPhone ? styles.navPhone : {}),
        ...(visible ? {} : styles.away),
      }}
      inert={!visible}
      aria-label="Section navigation"
    >
      {navSections.map((section) => {
        const isCurrent = section.id === current;
        return (
          <a
            key={section.id}
            href={`#${section.id}`}
            className="nav-item"
            style={{ ...link, ...(isCurrent ? styles.linkCurrent : {}) }}
            aria-current={isCurrent ? "location" : undefined}
          >
            {isCurrent && !isPhone ? <PixelIcon name="cursor" style={styles.cursor} /> : null}
            {section.label}
          </a>
        );
      })}
      <a href="/resume.pdf" target="_blank" rel="noopener noreferrer" className="nav-item" style={link}>
        Resume
      </a>
      {onExplore ? (
        <button type="button" className="nav-item" style={{ ...link, ...styles.explore }} onClick={onExplore}>
          Explore
        </button>
      ) : null}
    </nav>
  );
}

const styles = {
  nav: {
    position: "fixed",
    top: "18px",
    right: "26px",
    zIndex: 15,
    display: "flex",
    alignItems: "center",
    gap: "10px",
    transition: "opacity 250ms ease",
  },
  // Hidden once it has faded, but back at once, so focus can return to it.
  away: {
    opacity: 0,
    visibility: "hidden",
    pointerEvents: "none",
    transition: "opacity 250ms ease, visibility 0s 250ms",
  },
  // Every link visible without scrolling, from 360px wide; narrower than
  // that, it scrolls sideways rather than cutting any off.
  navPhone: {
    top: 0,
    left: 0,
    right: 0,
    justifyContent: "space-between",
    gap: 0,
    padding: "6px 8px",
    overflowX: "auto",
    scrollbarWidth: "none",
    backgroundColor: deep(0.94),
  },
  link: {
    position: "relative",
    padding: "7px 6px 7px 16px",
    border: "none",
    background: "none",
    color: HAZE,
    textDecoration: "none",
    fontSize: "0.92rem",
    fontWeight: 500,
    lineHeight: 1.4,
    whiteSpace: "nowrap",
    cursor: "pointer",
  },
  linkPhone: {
    padding: "7px clamp(4px, 1.4vw, 10px)",
    fontSize: "clamp(0.72rem, 3.4vw, 0.9rem)",
  },
  linkCurrent: {
    color: FOAM,
    fontWeight: 700,
  },
  cursor: {
    position: "absolute",
    left: "1px",
    top: "50%",
    marginTop: "-7px",
    color: MINT,
  },
  explore: {
    color: MINT,
    fontWeight: 600,
  },
};
