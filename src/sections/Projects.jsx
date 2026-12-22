import { useEffect, useRef } from "react";
import PixelIcon from "../components/PixelIcon";
import Section from "../components/Section";
import { placeOf } from "../data/worldMap";
import { projects } from "../data/projects";
import { FOAM, HAZE, MINT } from "../palette";

// Between one project and the next the pointer crosses nothing; wait this
// long before the camera gives up and goes back to Jason.
const LEAVE_MS = 500;

/**
 * The projects, one line each. Every one of them stands somewhere on the
 * islands: pointing at its line (or tabbing to it) sends the camera there
 * (`onLook`), and clicking opens it. Where the world isn't in view beside the
 * list (`pictures`), each line has its first screenshot instead.
 */
export default function Projects({ isPhone, pictures, onLook, onOpenProject }) {
  const leaving = useRef(0);
  useEffect(() => () => clearTimeout(leaving.current), []);

  const look = (title) => {
    clearTimeout(leaving.current);
    if (!pictures) onLook(placeOf(title));
  };
  const leave = () => {
    clearTimeout(leaving.current);
    leaving.current = setTimeout(() => onLook(null), LEAVE_MS);
  };

  return (
    <Section id="projects" title="Projects" isPhone={isPhone}>
      <p style={styles.intro}>
        A selection of projects I've made. The ones marked playable run right here in your browser.
        {pictures ? null : " Each one is out on the islands somewhere: point at it to see where."}
      </p>
      <ol style={styles.list}>
        {projects.map((project) => (
          <li key={project.title}>
            <button
              type="button"
              className="menu-line"
              style={{ ...styles.project, ...(pictures ? styles.pictured : {}) }}
              onPointerEnter={(event) => event.pointerType === "mouse" && look(project.title)}
              onPointerLeave={leave}
              onFocus={(event) => event.currentTarget.matches(":focus-visible") && look(project.title)}
              onBlur={leave}
              onClick={() => {
                clearTimeout(leaving.current);
                onOpenProject(project);
              }}
            >
              {pictures ? (
                <img src={project.screenshots[0].path} alt="" loading="lazy" style={styles.picture} />
              ) : (
                <PixelIcon name="cursor" className="menu-cursor" style={styles.cursor} />
              )}
              <span style={styles.words}>
                <span style={{ ...styles.heading, ...(isPhone ? styles.headingPhone : {}) }}>
                  <span style={{ ...styles.title, ...(isPhone ? styles.titlePhone : {}) }}>{project.title}</span>
                  {project.accent ? <span style={styles.playable}>{project.accent}</span> : null}
                  {!isPhone ? <span style={styles.year}>{project.year}</span> : null}
                </span>
                <span style={styles.description}>{project.description}</span>
              </span>
            </button>
          </li>
        ))}
      </ol>
    </Section>
  );
}

const styles = {
  intro: {
    maxWidth: "34em",
    marginBottom: "18px",
    textWrap: "pretty",
  },
  list: {
    listStyle: "none",
    margin: 0,
    padding: 0,
  },
  project: {
    position: "relative",
    display: "block",
    width: "100%",
    padding: "11px 0",
    border: "none",
    background: "none",
    color: FOAM,
    font: "inherit",
    textAlign: "left",
    cursor: "pointer",
  },
  pictured: {
    display: "grid",
    gridTemplateColumns: "104px minmax(0, 1fr)",
    columnGap: "16px",
    alignItems: "start",
    padding: "12px 0",
  },
  picture: {
    width: "104px",
    aspectRatio: "4 / 3",
    objectFit: "cover",
  },
  // Hangs in the margin, by the line it's on.
  cursor: {
    position: "absolute",
    left: "-22px",
    top: "22px",
    color: MINT,
  },
  words: {
    display: "block",
    minWidth: 0,
  },
  heading: {
    display: "flex",
    flexWrap: "wrap",
    alignItems: "baseline",
    gap: "0 14px",
  },
  headingPhone: {
    gap: "0 10px",
  },
  title: {
    fontSize: "1.5rem",
    fontWeight: 700,
    lineHeight: 1.25,
    letterSpacing: "-0.01em",
  },
  titlePhone: {
    fontSize: "1.12rem",
  },
  playable: {
    fontSize: "0.92rem",
    fontWeight: 600,
    color: MINT,
  },
  description: {
    display: "block",
    marginTop: "2px",
    fontSize: "0.92rem",
    lineHeight: 1.45,
    color: HAZE,
    textWrap: "balance",
  },
  year: {
    marginLeft: "auto",
    fontSize: "0.86rem",
    whiteSpace: "nowrap",
    color: HAZE,
  },
};
