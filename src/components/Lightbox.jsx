import { FOAM, deep } from "../palette";
import PixelIcon from "./PixelIcon";

export default function Lightbox({ image, onClose }) {
  return (
    <div
      style={styles.overlay}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={image.label}
    >
      <button
        type="button"
        className="plain"
        style={styles.close}
        onClick={onClose}
        aria-label="Close image preview"
      >
        <PixelIcon name="close" />
      </button>
      <figure style={styles.stage} onClick={(event) => event.stopPropagation()}>
        <img src={image.path} alt={image.label} style={styles.image} />
        <figcaption style={styles.caption}>{image.label}</figcaption>
      </figure>
    </div>
  );
}

const styles = {
  overlay: {
    position: "fixed",
    inset: 0,
    zIndex: 30,
    display: "flex",
    alignItems: "center",
    justifyContent: "center",
    padding: "24px",
    backgroundColor: deep(0.9),
  },
  close: {
    position: "absolute",
    top: "20px",
    right: "20px",
    zIndex: 1,
    display: "grid",
    placeItems: "center",
    width: "40px",
    height: "40px",
    padding: 0,
    color: FOAM,
  },
  stage: {
    width: "min(1200px, 100%)",
    maxHeight: "100%",
    margin: 0,
    display: "flex",
    flexDirection: "column",
    alignItems: "center",
    justifyContent: "center",
    gap: "18px",
  },
  image: {
    maxWidth: "100%",
    maxHeight: "84vh",
    objectFit: "contain",
    display: "block",
  },
  caption: {
    color: FOAM,
    fontWeight: 600,
    textAlign: "center",
  },
};
