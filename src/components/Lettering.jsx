import { useMemo } from "react";
import { STROKE, lettering } from "../data/lettering";

/**
 * A word in the island alphabet (data/lettering.js), in the current text
 * color, `height` tall (any CSS length). `shadow` drops a copy in that color
 * straight down, as the opening's JASON. has. Purely a picture: pair it with
 * real text for screen readers.
 */
export default function Lettering({ text, height, tracking, shadow, style }) {
  const { d, width, height: tall } = useMemo(() => lettering(text, tracking), [text, tracking]);
  return (
    <svg
      viewBox={`0 0 ${width} ${tall}`}
      aria-hidden="true"
      fill="none"
      strokeWidth={STROKE}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{ display: "block", height, width: "auto", maxWidth: "100%", overflow: "visible", ...style }}
    >
      {shadow ? <path d={d} stroke={shadow} transform="translate(0 2.6)" /> : null}
      <path d={d} stroke="currentColor" />
    </svg>
  );
}
