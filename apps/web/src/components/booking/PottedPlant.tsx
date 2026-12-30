/** One leaf from the stem's foot, turned by `angle` degrees and `length` units long. */
const leaf = (angle: number, length: number, fill: string) => (
  <path
    key={angle}
    d={`M0 0C${-length * 0.28} ${-length * 0.35} ${-length * 0.2} ${-length * 0.8} 0 ${-length}C${length * 0.2} ${-length * 0.8} ${length * 0.28} ${-length * 0.35} 0 0Z`}
    transform={`translate(50 78) rotate(${angle})`}
    fill={fill}
  />
);

/** A plant standing by the wall, as at home. Decoration only, and it stays still. */
export function PottedPlant({ className }: { className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 100 120" className={className}>
      {[
        leaf(-58, 52, '#2f6b3f'),
        leaf(54, 48, '#2f6b3f'),
        leaf(-30, 68, '#3f8a4c'),
        leaf(27, 72, '#3f8a4c'),
        leaf(-4, 76, '#57a55a'),
      ]}
      <path d="M26 82H74L67 120H33Z" fill="#b8644a" />
      <rect x="22" y="76" width="56" height="10" rx="3" fill="#c9765a" />
    </svg>
  );
}
