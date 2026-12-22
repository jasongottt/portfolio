// The page's few icons, a "#" per pixel.
const ICONS = {
  down: ["#...#", "##.##", ".###.", "..#.."],
  back: ["..##", ".##.", "##..", ".##.", "..##"],
  close: ["##..##", ".####.", "..##..", ".####.", "##..##"],
  cursor: ["#..", "##.", "###", "##.", "#.."],
  heart: [".##.##.", "#######", "#######", ".#####.", "..###..", "...#..."],
  next: ["#######", ".#####.", "..###..", "...#..."],
};

// A square per pixel, as one path.
const pathOf = (rows) =>
  rows.flatMap((row, y) => [...row].map((pixel, x) => (pixel === "#" ? `M${x} ${y}h1v1h-1Z` : ""))).join("");

/**
 * One of the icons above, in the current text color, `pixel` px a pixel: the
 * world's own pixel size, unless there's no room.
 */
export default function PixelIcon({ name, pixel = 3, className, style }) {
  const rows = ICONS[name];
  const [columns, lines] = [rows[0].length, rows.length];
  return (
    <svg
      viewBox={`0 0 ${columns} ${lines}`}
      width={columns * pixel}
      height={lines * pixel}
      aria-hidden="true"
      className={className}
      shapeRendering="crispEdges"
      style={{ display: "block", flexShrink: 0, ...style }}
    >
      <path d={pathOf(rows)} fill="currentColor" />
    </svg>
  );
}
