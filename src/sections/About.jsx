import PixelIcon from "../components/PixelIcon";
import Polaroids from "../components/Polaroids";
import Section from "../components/Section";
import { playing } from "../data/playing";
import { HAZE } from "../palette";

/** Who Jason is, with a few photos left lying under it. */
export default function About({ isPhone, onViewingPhoto }) {
  return (
    <Section id="about" title="About" isPhone={isPhone} quiet>
      <p style={{ ...styles.opening, ...(isPhone ? styles.openingPhone : {}) }}>I'm Jason, a student at Purdue University.</p>
      <p style={styles.text}>
        I am majoring in Computer Science with a concentration in Computer Graphics and Visualization, as well as a
        major in Game Development. I care a lot about crafting experiences that are fun and interesting, whether it's a
        game, a website, or any other unique interactive project. I have experience in full-stack web development, game
        development in Godot, Unreal Engine, and Unity, as well as UI/UX design.
      </p>
      <p style={styles.text}>
        Outside of development, I enjoy playing video games, especially ones with strong narrative and unique mechanics.
        I love hiking and exploring outdoors, and I spend a lot of time volunteering for Purdue's Dance Marathon, which
        raises money for the Riley Hospital for Children. If you'd be interested in donating there,{" "}
        <a
          href="https://events.dancemarathon.com/participants/jasongott"
          target="_blank"
          rel="noopener noreferrer"
          className="text-link"
          style={styles.link}
        >
          here's my fundraising page!
          <PixelIcon name="heart" pixel={2} style={styles.heart} />
        </a>
      </p>
      {playing.length ? (
        <p style={styles.text}>
          <span style={styles.label}>Currently playing:</span> {playing.join(", ")}
        </p>
      ) : null}
      <Polaroids onViewingChange={onViewingPhoto} />
    </Section>
  );
}

const styles = {
  label: {
    color: HAZE,
  },
  link: {
    fontWeight: 600,
  },
  // At the end of the line, so the link isn't told apart by its color alone.
  heart: {
    display: "inline-block",
    marginLeft: "7px",
    verticalAlign: "0",
  },
  opening: {
    maxWidth: "15em",
    fontSize: "2.3rem",
    fontWeight: 700,
    lineHeight: 1.15,
    letterSpacing: "-0.02em",
    textWrap: "balance",
  },
  openingPhone: {
    fontSize: "1.8rem",
  },
  text: {
    maxWidth: "36em",
    marginTop: "1.2em",
    lineHeight: 1.65,
    textWrap: "pretty",
  },
};
