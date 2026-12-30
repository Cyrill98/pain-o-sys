import { useId, type CSSProperties } from 'react';

/** How far a colour is pushed toward white (positive) or black (negative), in percent. */
const shade = (amount: number): CSSProperties => ({
  stopColor: `color-mix(in srgb, var(--pin) ${100 - Math.abs(amount)}%, ${amount > 0 ? '#fff' : '#000'})`,
});

/**
 * A moulded plastic push pin, lit from the top left: a flat grip, a waisted body, a base flange and
 * a steel needle, with its shadow lying across the paper. `angle` leans it about the needle point.
 * The colour comes from `--pin`.
 */
export function PushPin({ angle }: { angle: number }) {
  const id = useId();
  const side = `url(#${id}side)`;
  const top = `url(#${id}top)`;
  return (
    <svg aria-hidden className="note-pin" viewBox="0 0 60 66" width="60" height="66">
      <defs>
        {/* Round plastic: dark edges, one narrow glint left of centre, light bounced back right. */}
        <linearGradient id={`${id}side`}>
          <stop offset="0" style={shade(-45)} />
          <stop offset="0.2" style={shade(0)} />
          <stop offset="0.3" style={shade(55)} />
          <stop offset="0.38" style={shade(8)} />
          <stop offset="0.75" style={shade(-22)} />
          <stop offset="0.92" style={shade(-40)} />
          <stop offset="1" style={shade(-18)} />
        </linearGradient>
        <linearGradient id={`${id}top`} x2="1" y2="1">
          <stop offset="0" style={shade(32)} />
          <stop offset="0.55" style={shade(4)} />
          <stop offset="1" style={shade(-20)} />
        </linearGradient>
        <linearGradient id={`${id}steel`}>
          <stop offset="0" stopColor="#565c61" />
          <stop offset="0.4" stopColor="#f2f4f5" />
          <stop offset="1" stopColor="#6b7176" />
        </linearGradient>
        <filter id={`${id}soft`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.6" />
        </filter>
      </defs>

      {/* Cast shadow: thin along the needle, broad where the head stands off the paper. */}
      <g fill="#14202b" filter={`url(#${id}soft)`}>
        <path d="M30 60 L47 47 L50 52 Z" opacity="0.3" />
        <ellipse cx="49" cy="47" rx="10" ry="6.5" transform="rotate(-30 49 47)" opacity="0.2" />
      </g>

      <g transform={`rotate(${angle} 30 60)`}>
        <path d="M28.6 39 H31.4 L30.3 60 H29.7 Z" fill={`url(#${id}steel)`} />
        <g transform="translate(0 8)">
          {/* Base flange */}
          <path d="M20 35 V38 A10 3 0 0 0 40 38 V35 Z" fill={side} />
          <ellipse cx="30" cy="35" rx="10" ry="3" fill={top} />
          {/* Waisted body */}
          <path
            d="M23.5 35 C26 30 26 25 22.5 20 H37.5 C34 25 34 30 36.5 35 A6.5 2 0 0 1 23.5 35 Z"
            fill={side}
          />
          {/* Grip */}
          <path d="M20.5 14 V19 A9.5 3.2 0 0 0 39.5 19 V14 Z" fill={side} />
          <ellipse cx="30" cy="14" rx="9.5" ry="3.2" fill={top} />
          <ellipse
            cx="30"
            cy="14"
            rx="9"
            ry="2.8"
            fill="none"
            stroke="#fff"
            strokeOpacity="0.35"
            strokeWidth="0.6"
          />
        </g>
      </g>
      {/* The hole the needle makes. */}
      <ellipse cx="30" cy="60" rx="1.8" ry="0.9" fill="#14202b" opacity="0.45" />
    </svg>
  );
}
