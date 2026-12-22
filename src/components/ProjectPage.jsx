import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { useReducedMotion } from "motion/react";
import { projects } from "../data/projects";
import { DEEP, FOAM, HAZE, MINT, deep } from "../palette";
import PixelIcon from "./PixelIcon";

// Godot builds take keyboard focus once they load, after which Escape goes to
// the game instead of the page. Builds hosted here are same-origin, so listen
// inside the frame too. A cross-origin build (itch.io) can't be reached; the
// Back button and the world beside it still work there.
const listenForEscape = (iframe, onClose) => {
  try {
    iframe.contentWindow.addEventListener("keydown", (event) => {
      if (event.key === "Escape") onClose();
    });
  } catch {
    // Cross-origin frame.
  }
};

// Builds are 16:9 unless they say otherwise. Width is capped so a tall build
// (like a square one) still fits on screen without scrolling.
const gameFrame = (aspectRatio = 16 / 9) => ({
  ...styles.game,
  aspectRatio: String(aspectRatio),
  width: `min(100%, ${(75 * aspectRatio).toFixed(2)}vh)`,
});

/**
 * A project, opened: its write-up, screenshots, links and game down the left,
 * straight on the dark water like the rest of the page (which steps aside),
 * with the project's own spot on the islands beside it. `panelRef` gets the
 * column, which the world frames itself around. Clicking the world goes back.
 *
 * With no world beside it (`covered`: phones, or if it can't run) it fills
 * the screen instead. `onOpenProject` goes on to the next one, so the whole
 * list can be toured from here; `onPlaying` says when a game is running.
 */
export default function ProjectPage({
  project,
  focusPlayable,
  isPhone,
  covered,
  panelRef,
  onClose,
  onOpenImage,
  onOpenProject,
  onPlaying,
}) {
  const prefersReducedMotion = useReducedMotion();
  const columnRef = useRef(null);
  const gameRef = useRef(null);
  const embed = project.playableEmbed?.ready ? project.playableEmbed : null;
  // Games are tens of megabytes, so they only load when asked for: a click on
  // the poster, or arriving from a game's own landmark, which already meant
  // "play".
  const [playing, setPlaying] = useState(Boolean(focusPlayable && embed));
  const next = projects[(projects.indexOf(project) + 1) % projects.length];

  // Take focus, so the keyboard scrolls this. App.jsx hands it back.
  useEffect(() => columnRef.current?.focus({ preventScroll: true }), []);

  useLayoutEffect(() => {
    panelRef?.(columnRef.current);
    return () => panelRef?.(null);
  }, [panelRef]);

  useEffect(() => {
    onPlaying(playing);
    return () => onPlaying(false);
  }, [playing, onPlaying]);

  // Opened to play: skip the write-up and land on the game. Waits a frame so
  // everything has laid out before scrolling.
  useEffect(() => {
    if (!focusPlayable) return;
    const frame = requestAnimationFrame(() =>
      gameRef.current?.scrollIntoView({ behavior: prefersReducedMotion ? "auto" : "smooth", block: "start" })
    );
    return () => cancelAnimationFrame(frame);
  }, [focusPlayable, prefersReducedMotion]);

  const links = [
    { label: "Live demo", href: project.liveUrl },
    { label: "Source", href: project.repoUrl },
    { label: "Write-up", href: project.readMoreUrl },
  ].filter((link) => link.href);

  return (
    <div
      style={{ ...styles.overlay, ...(covered ? styles.covering : {}) }}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="project-title"
    >
      <div
        ref={columnRef}
        tabIndex={-1}
        className="project-page"
        style={{ ...styles.column, ...(isPhone ? styles.columnPhone : {}) }}
        onClick={(event) => event.stopPropagation()}
      >
        <button type="button" className="plain" style={styles.back} onClick={onClose}>
          <PixelIcon name="back" />
          Back
        </button>

        <h2 id="project-title" style={{ ...styles.title, ...(isPhone ? styles.titlePhone : {}) }}>
          {project.title}
        </h2>
        <p style={styles.meta}>
          {project.year}, {project.tech}
          {project.accent ? <span style={styles.playable}>{project.accent}</span> : null}
        </p>

        <p style={styles.lead}>{project.description}</p>

        {links.length ? (
          <p style={styles.links}>
            {links.map(({ label, href }) => (
              <a key={label} href={href} target="_blank" rel="noopener noreferrer" className="text-link">
                {label}
              </a>
            ))}
          </p>
        ) : null}

        <div style={styles.shots}>
          {project.screenshots.slice(0, 4).map((image) => (
            <button
              key={image.path}
              type="button"
              className="shot"
              style={styles.shot}
              onClick={() => onOpenImage(image)}
              aria-label={`Enlarge screenshot: ${image.label}`}
            >
              <img src={image.path} alt="" loading="lazy" style={styles.shotImage} />
              <span style={styles.caption}>{image.label}</span>
            </button>
          ))}
        </div>

        <div style={styles.details}>
          {project.details.split("\n\n").map((paragraph) => (
            <p key={paragraph}>{paragraph}</p>
          ))}
        </div>

        {embed ? (
          <div ref={gameRef} style={styles.gameSection}>
            <h3 style={styles.gameTitle}>{embed.label}</h3>
            <div style={gameFrame(embed.aspectRatio)}>
              {playing ? (
                <iframe
                  src={embed.path}
                  title={`${project.title} playable build`}
                  style={styles.embed}
                  onLoad={(event) => listenForEscape(event.currentTarget, onClose)}
                />
              ) : (
                <button
                  type="button"
                  className="poster"
                  style={styles.poster}
                  onClick={() => setPlaying(true)}
                  aria-label={`Play ${project.title}${embed.size ? `, about ${embed.size} download` : ""}`}
                >
                  <img src={project.screenshots[0].path} alt="" style={styles.posterImage} />
                  <span style={styles.play}>
                    <PixelIcon name="cursor" pixel={6} />
                    Play
                  </span>
                  {embed.size ? <span style={styles.size}>Downloads about {embed.size}</span> : null}
                </button>
              )}
            </div>
          </div>
        ) : null}

        <p style={styles.next}>
          Next{" "}
          <button type="button" className="text-link" style={styles.nextTitle} onClick={() => onOpenProject(next)}>
            {next.title}
          </button>
        </p>
      </div>
    </div>
  );
}

const styles = {
  overlay: {
    position: "fixed",
    inset: 0,
    zIndex: 20,
    overflow: "hidden",
    cursor: "pointer",
  },
  covering: {
    backgroundColor: deep(0.96),
  },
  // Where the page's own column is, a little wider for the screenshots.
  column: {
    width: "clamp(480px, 50vw, 760px)",
    height: "100%",
    boxSizing: "border-box",
    marginLeft: "max(20px, calc(4vw - 12px))",
    padding: "34px 24px 60px 12px",
    overflowY: "auto",
    overscrollBehavior: "contain",
    scrollbarWidth: "thin",
    scrollbarColor: `${HAZE}66 transparent`,
    color: FOAM,
    outline: "none",
    cursor: "auto",
  },
  columnPhone: {
    width: "100%",
    marginLeft: 0,
    padding: "18px 16px 48px",
  },
  back: {
    display: "inline-flex",
    alignItems: "center",
    gap: "10px",
    fontSize: "0.95rem",
    color: HAZE,
  },
  title: {
    margin: "26px 0 0",
    fontSize: "2.7rem",
    fontWeight: 800,
    lineHeight: 1.08,
    letterSpacing: "-0.025em",
    textWrap: "balance",
  },
  titlePhone: {
    marginTop: "18px",
    fontSize: "2rem",
  },
  meta: {
    display: "flex",
    flexWrap: "wrap",
    gap: "0 16px",
    marginTop: "10px",
    fontSize: "0.95rem",
    color: HAZE,
  },
  playable: {
    fontWeight: 600,
    color: MINT,
  },
  lead: {
    marginTop: "20px",
    fontSize: "1.2rem",
    lineHeight: 1.45,
    textWrap: "pretty",
  },
  links: {
    display: "flex",
    flexWrap: "wrap",
    gap: "8px 26px",
    marginTop: "18px",
    fontWeight: 600,
  },
  shots: {
    display: "grid",
    gridTemplateColumns: "repeat(2, minmax(0, 1fr))",
    gap: "18px",
    marginTop: "30px",
  },
  shot: {
    alignSelf: "start",
    minWidth: 0,
    padding: 0,
    border: "none",
    background: "none",
    color: HAZE,
    font: "inherit",
    textAlign: "left",
    cursor: "zoom-in",
  },
  shotImage: {
    display: "block",
    width: "100%",
    aspectRatio: "16 / 10",
    objectFit: "cover",
  },
  caption: {
    display: "block",
    marginTop: "8px",
    fontSize: "0.86rem",
    lineHeight: 1.4,
  },
  details: {
    display: "flex",
    flexDirection: "column",
    gap: "1.1em",
    marginTop: "28px",
    lineHeight: 1.65,
    textWrap: "pretty",
  },
  gameSection: {
    marginTop: "36px",
    scrollMarginTop: "20px",
  },
  gameTitle: {
    margin: "0 0 12px",
    fontSize: "1.2rem",
    fontWeight: 700,
  },
  game: {
    backgroundColor: DEEP,
  },
  embed: {
    display: "block",
    width: "100%",
    height: "100%",
    border: "none",
  },
  // Click-to-play cover: the project's first screenshot, dimmed.
  poster: {
    position: "relative",
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "10px",
    width: "100%",
    height: "100%",
    padding: 0,
    border: "none",
    overflow: "hidden",
    backgroundColor: DEEP,
    cursor: "pointer",
  },
  posterImage: {
    position: "absolute",
    inset: 0,
    width: "100%",
    height: "100%",
    objectFit: "cover",
    opacity: 0.22,
  },
  play: {
    position: "relative",
    display: "inline-flex",
    alignItems: "center",
    gap: "16px",
    fontSize: "2.2rem",
    fontWeight: 800,
    lineHeight: 1.1,
    color: MINT,
  },
  size: {
    position: "relative",
    fontSize: "0.92rem",
    color: FOAM,
  },
  next: {
    marginTop: "48px",
    color: HAZE,
  },
  nextTitle: {
    marginLeft: "6px",
    fontSize: "1.2rem",
    fontWeight: 700,
  },
};
