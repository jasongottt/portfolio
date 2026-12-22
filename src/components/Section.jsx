import { worldMap } from "../data/worldMap";
import { FOAM } from "../palette";
import Lettering from "./Lettering";

// Each section the character walks to gets open space above it. On phones
// the text runs the full width, so that's where the world shows between
// sections, and the walk happens as the gap scrolls by (world/journey.js).
// On desktop the world is always in view beside the column; the gap gives
// the walk room.
const TRAVEL_GAP_PHONE = "58svh";
const TRAVEL_GAP_DESKTOP = "42svh";

const isStop = (id) =>
  id !== worldMap.start && worldMap.stages.some(({ action }) => action.type === "section" && action.target === id);

/**
 * A section of the page: text straight on the sea, which the world darkens
 * behind it (world/runWorld.js). The title is drawn in the islands' letters;
 * `quiet` leaves it for screen readers only, for a section that opens some
 * other way.
 */
export default function Section({ id, title, isPhone, quiet, children }) {
  return (
    <section
      id={id}
      style={{ ...styles.section, marginTop: isStop(id) ? (isPhone ? TRAVEL_GAP_PHONE : TRAVEL_GAP_DESKTOP) : isPhone ? "56px" : "88px" }}
    >
      <h2 className={quiet ? "sr-only" : undefined} style={quiet ? undefined : styles.title}>
        <span className="sr-only">{title}</span>
        {quiet ? null : <Lettering text={title} height={isPhone ? "26px" : "34px"} />}
      </h2>
      {children}
    </section>
  );
}

const styles = {
  section: {
    color: FOAM,
    pointerEvents: "auto",
  },
  title: {
    margin: "0 0 26px",
  },
};
