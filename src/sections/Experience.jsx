import { useState } from "react";
import PixelIcon from "../components/PixelIcon";
import Section from "../components/Section";
import { experience } from "../data/experience";
import { HAZE, LEAF, MINT } from "../palette";

// How long a row takes to open or close.
const EXPAND_MS = 220;
// The dates' column on desktop; the details line up past it too.
const DATES = "9.3rem";

/**
 * The roles, one row each: dates, title and company, opening to the details.
 * On phones the dates go under the company.
 */
export default function Experience({ isPhone, onOpenProject }) {
  const [open, setOpen] = useState(() => new Set());

  const toggle = (key) =>
    setOpen((keys) => {
      const next = new Set(keys);
      if (next.has(key)) next.delete(key);
      else next.add(key);
      return next;
    });

  return (
    <Section id="experience" title="Experience" isPhone={isPhone}>
      <ol style={styles.list}>
        {experience.map((job, index) => {
          const key = `${job.org}-${job.role}`;
          const expandable = Boolean(job.points?.length || job.tech || job.project);
          const isOpen = open.has(key);
          const detailsId = `experience-details-${index}`;
          const headStyle = { ...styles.head, ...(isPhone ? styles.headPhone : {}), ...(expandable ? styles.headOpens : {}) };
          const head = (
            <>
              {expandable && !isPhone ? <PixelIcon name="cursor" className="menu-cursor" style={styles.cursor} /> : null}
              <span style={styles.main}>
                <span style={styles.role}>{job.role}</span>
                <span style={styles.org}>
                  {job.org}
                  {job.detail ? <span style={styles.orgDetail}>{`, ${job.detail}`}</span> : null}
                  {job.previous ? <span style={styles.orgDetail}>{`, previously ${job.previous}`}</span> : null}
                </span>
              </span>
              <span style={{ ...styles.when, ...(isPhone ? styles.whenPhone : {}) }}>{job.dates}</span>
              {expandable ? (
                <PixelIcon name="down" style={{ ...styles.chevron, ...(isOpen ? styles.chevronOpen : {}) }} />
              ) : null}
            </>
          );

          return (
            <li key={key}>
              <h3 style={styles.heading}>
                {expandable ? (
                  <button
                    type="button"
                    className="menu-line"
                    style={headStyle}
                    aria-expanded={isOpen}
                    aria-controls={detailsId}
                    onClick={() => toggle(key)}
                  >
                    {head}
                  </button>
                ) : (
                  <span style={headStyle}>{head}</span>
                )}
              </h3>

              {expandable ? (
                // Opens by easing its grid row from 0fr to 1fr; hidden once
                // closed, so its links drop out of the tab order.
                <div
                  id={detailsId}
                  className="xp-details"
                  style={{
                    ...styles.details,
                    ...(isPhone ? styles.detailsPhone : {}),
                    gridTemplateRows: isOpen ? "1fr" : "0fr",
                    visibility: isOpen ? "visible" : "hidden",
                    transition: `grid-template-rows ${EXPAND_MS}ms ease, visibility 0s linear ${isOpen ? 0 : EXPAND_MS}ms`,
                  }}
                >
                  <div style={styles.detailsInner}>
                    {job.points?.length ? (
                      <ul style={styles.points}>
                        {job.points.map((point) => (
                          <li key={point}>{point}</li>
                        ))}
                      </ul>
                    ) : null}
                    <div style={styles.footer}>
                      {job.tech ? <p style={styles.tech}>{job.tech}</p> : null}
                      {job.location ? <p style={styles.location}>{job.location}</p> : null}
                      {job.project ? (
                        <button
                          type="button"
                          className="text-link"
                          style={styles.projectLink}
                          onClick={() => onOpenProject(job.project)}
                          aria-label={`See the project: ${job.project}`}
                        >
                          See the project
                        </button>
                      ) : null}
                    </div>
                  </div>
                </div>
              ) : null}
            </li>
          );
        })}
      </ol>
    </Section>
  );
}

const styles = {
  list: {
    listStyle: "none",
    margin: "-12px 0 0",
    padding: 0,
  },
  heading: {
    margin: 0,
    fontSize: "inherit",
    fontWeight: "inherit",
  },
  head: {
    display: "grid",
    gridTemplateColumns: `${DATES} minmax(0, 1fr) 15px`,
    columnGap: "14px",
    alignItems: "baseline",
    width: "100%",
    padding: "12px 0",
    border: "none",
    background: "none",
    color: "inherit",
    font: "inherit",
    textAlign: "left",
  },
  headPhone: {
    gridTemplateColumns: "minmax(0, 1fr) 15px",
    rowGap: "2px",
  },
  headOpens: {
    position: "relative",
    cursor: "pointer",
  },
  // Hangs in the margin, by the line it's on.
  cursor: {
    position: "absolute",
    left: "-22px",
    top: "17px",
    color: MINT,
  },
  // Placed by column, so the title is still read out before the dates.
  main: {
    gridColumn: "-3 / -2",
    gridRow: 1,
    display: "flex",
    flexDirection: "column",
  },
  role: {
    fontSize: "1.22rem",
    fontWeight: 700,
    lineHeight: 1.3,
  },
  org: {
    fontSize: "1rem",
  },
  orgDetail: {
    color: HAZE,
  },
  when: {
    gridColumn: 1,
    gridRow: 1,
    fontSize: "0.86rem",
    whiteSpace: "nowrap",
    color: HAZE,
  },
  whenPhone: {
    gridRow: 2,
  },
  chevron: {
    gridColumn: "-2 / -1",
    gridRow: 1,
    alignSelf: "start",
    marginTop: "7px",
    color: LEAF,
  },
  chevronOpen: {
    transform: "scaleY(-1)",
  },
  details: {
    display: "grid",
    paddingLeft: `calc(${DATES} + 14px)`,
  },
  detailsPhone: {
    paddingLeft: 0,
  },
  detailsInner: {
    minHeight: 0,
    overflow: "hidden",
  },
  points: {
    display: "flex",
    flexDirection: "column",
    gap: "10px",
    margin: 0,
    paddingLeft: "18px",
    // Tailwind's preflight strips list markers, so ask for them back.
    listStyleType: "square",
    fontSize: "0.92rem",
    lineHeight: 1.55,
  },
  footer: {
    display: "flex",
    alignItems: "baseline",
    flexWrap: "wrap",
    gap: "2px 20px",
    margin: "12px 0 20px",
  },
  tech: {
    fontSize: "0.92rem",
    color: HAZE,
  },
  location: {
    fontSize: "0.86rem",
    color: HAZE,
  },
  projectLink: {
    marginLeft: "auto",
    padding: 0,
    border: "none",
    background: "none",
    fontSize: "0.92rem",
    fontWeight: 600,
    cursor: "pointer",
  },
};
