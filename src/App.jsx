import { useCallback, useEffect, useRef, useState } from "react";
import Lightbox from "./components/Lightbox";
import Nav from "./components/Nav";
import ProjectPage from "./components/ProjectPage";
import { projects } from "./data/projects";
import { placeOf } from "./data/worldMap";
import { useKonamiParty } from "./hooks/useKonamiParty";
import { useViewport } from "./hooks/useViewport";
import About from "./sections/About";
import Contact from "./sections/Contact";
import Experience from "./sections/Experience";
import Hero from "./sections/Hero";
import Projects from "./sections/Projects";
import WorldBackground from "./world/WorldBackground";

export default function App() {
  const heroRef = useRef(null);
  const [selectedProject, setSelectedProject] = useState(null);
  // True when the project was opened from a game's landmark in the world, so
  // it scrolls straight to the game.
  const [focusPlayable, setFocusPlayable] = useState(false);
  const [selectedImage, setSelectedImage] = useState(null);
  // A polaroid from About is open (Polaroids.jsx handles its own Escape).
  const [viewingPhoto, setViewingPhoto] = useState(false);
  // "loading", "ready", or "failed" if the world can't run on this device.
  const [worldStatus, setWorldStatus] = useState("loading");
  // Explore mode: the visitor walks the world, and the page steps aside.
  const [exploring, setExploring] = useState(false);
  const { isPhone } = useViewport();
  const party = useKonamiParty();
  // A game is running.
  const [playing, setPlaying] = useState(false);
  // The open project's column, which the world makes room for.
  const [panel, setPanel] = useState(null);
  // The place in the world the page is pointing at, by id.
  const [lookedAt, setLookedAt] = useState(null);
  // The world's out of view behind an open project on phones, and wherever it
  // can't run.
  const covered = isPhone || worldStatus === "failed";
  // What the visitor opened the project from, to hand focus back to. Noted in
  // the click itself: once the page has stepped aside, nothing has focus.
  const opener = useRef(null);
  const noteOpener = () => {
    if (!document.activeElement?.closest('[role="dialog"]')) opener.current = document.activeElement;
  };

  const openProject = useCallback((project) => {
    noteOpener();
    setSelectedProject(project);
    setFocusPlayable(false);
    setLookedAt(null);
  }, []);

  const openProjectByTitle = useCallback((title, { focusPlayable = false } = {}) => {
    noteOpener();
    setSelectedProject(projects.find((project) => project.title === title) ?? null);
    setFocusPlayable(focusPlayable);
  }, []);

  useEffect(() => {
    if (selectedProject || !opener.current) return;
    const from = opener.current;
    opener.current = null;
    if (from !== document.body && from.isConnected) from.focus({ preventScroll: true });
    // Out of a game's frame, so keys reach the page again.
    else window.focus();
  }, [selectedProject]);

  // Escape closes the topmost layer: lightbox first, then the project.
  useEffect(() => {
    if (!selectedProject && !selectedImage) return;

    const onKeyDown = (event) => {
      if (event.key !== "Escape") return;
      if (selectedImage) setSelectedImage(null);
      else setSelectedProject(null);
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [selectedProject, selectedImage]);

  // Freeze the page behind an open overlay or while exploring, compensating
  // for the scrollbar so the layout doesn't jump sideways as it disappears.
  useEffect(() => {
    if (!selectedProject && !selectedImage && !viewingPhoto && !exploring) return;

    const { body } = document;
    const previousOverflow = body.style.overflow;
    const previousPadding = body.style.paddingRight;
    const gutter = window.innerWidth - document.documentElement.clientWidth;

    body.style.overflow = "hidden";
    if (gutter > 0) body.style.paddingRight = `${gutter}px`;

    return () => {
      body.style.overflow = previousOverflow;
      body.style.paddingRight = previousPadding;
    };
  }, [selectedProject, selectedImage, viewingPhoto, exploring]);

  return (
    <>
      <WorldBackground
        isPhone={isPhone}
        paused={Boolean(playing || selectedImage || viewingPhoto || (selectedProject && covered))}
        party={party}
        reading={Boolean(selectedProject)}
        panel={panel}
        lookingAt={covered ? null : selectedProject ? placeOf(selectedProject.title) : exploring ? null : lookedAt}
        exploring={exploring}
        onExploringChange={setExploring}
        onOpenProject={openProjectByTitle}
        onStatusChange={setWorldStatus}
      />
      <Nav
        heroRef={heroRef}
        isPhone={isPhone}
        hidden={exploring || Boolean(selectedProject)}
        onExplore={worldStatus === "ready" ? () => setExploring(true) : undefined}
      />

      <div
        style={{ ...styles.page, ...(isPhone ? styles.pagePhone : {}), ...(exploring || selectedProject ? styles.pageAway : {}) }}
        inert={exploring || Boolean(selectedProject)}
      >
        <Hero heroRef={heroRef} isPhone={isPhone} showHeading={worldStatus === "failed"} />

        <main style={{ ...styles.content, ...(isPhone ? {} : styles.column) }}>
          <About isPhone={isPhone} onViewingPhoto={setViewingPhoto} />
          <Experience isPhone={isPhone} onOpenProject={openProjectByTitle} />
          <Projects isPhone={isPhone} pictures={covered} onLook={setLookedAt} onOpenProject={openProject} />
          <Contact isPhone={isPhone} />
        </main>

        {/* The last screen, where the world pulls back out to the name. */}
        <footer className="outro" style={styles.outro}>
          <a href="#top" className="text-link" style={styles.backToTop}>
            Back to the top
          </a>
        </footer>
      </div>

      {selectedProject ? (
        <ProjectPage
          key={selectedProject.title}
          project={selectedProject}
          focusPlayable={focusPlayable}
          isPhone={isPhone}
          covered={covered}
          panelRef={covered ? undefined : setPanel}
          onClose={() => setSelectedProject(null)}
          onOpenImage={setSelectedImage}
          onOpenProject={openProject}
          onPlaying={setPlaying}
        />
      ) : null}

      {selectedImage ? (
        <Lightbox image={selectedImage} onClose={() => setSelectedImage(null)} />
      ) : null}
    </>
  );
}

const styles = {
  // Clicks fall through the page to the world's landmarks, except on the
  // sections and links, which take them back (Section.jsx, Hero.jsx).
  page: {
    position: "relative",
    zIndex: 1,
    fontFamily: "var(--body)",
    padding: "0 32px",
    lineHeight: 1.6,
    pointerEvents: "none",
    transition: "opacity 400ms ease",
  },
  // Out of the way while exploring or reading a project. Still laid out, since
  // the world reads the sections' positions. Hidden once it has faded, but
  // back at once, so focus can return to it.
  pageAway: {
    opacity: 0,
    visibility: "hidden",
    transition: "opacity 400ms ease, visibility 0s 400ms",
  },
  pagePhone: {
    width: "100%",
    boxSizing: "border-box",
    padding: "0 16px",
  },
  content: {
    paddingTop: "20px",
  },
  // On desktop the sections are a column down the left, leaving the right
  // side open so the character stays in view (world/runWorld.js frames it
  // there). Left rather than right because the walk heads right, so you can
  // see where the character is going.
  column: {
    width: "clamp(480px, 46vw, 680px)",
    marginLeft: "max(0px, calc(4vw - 32px))",
  },
  outro: {
    height: "100svh",
    display: "flex",
    alignItems: "flex-end",
    justifyContent: "center",
    paddingBottom: "28px",
    boxSizing: "border-box",
  },
  backToTop: {
    padding: "8px 10px",
    fontSize: "0.9rem",
    fontWeight: 600,
    pointerEvents: "auto",
  },
};
