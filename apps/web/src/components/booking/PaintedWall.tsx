import { useEffect, useRef } from 'react';
import grain from '@/assets/wall-grain.webp';

/** The stroke runs down to the right, like a roller pulled across a wall. */
const ANGLE = (32 * Math.PI) / 180;
const DURATION = 1900;
/** A turn between passes takes less time per pixel than a painting pass. */
const TURN_PACE = 0.6;
/** How far past the wall each pass runs, so no sliver is left at the edges. */
const OVERRUN = 24;

interface Pass {
  /** Distance of the pass from the wall's centre line, across the stroke. */
  v: number;
  from: number;
  to: number;
}

/** Diagonal passes that together cover a `w` by `h` wall, alternating direction. */
function planPasses(w: number, h: number) {
  const cos = Math.cos(ANGLE);
  const sin = Math.sin(ANGLE);
  const across = w * sin + h * cos;
  const count = Math.ceil(across / Math.min(Math.max(w * 0.6, 200), 380));
  const band = across / count;
  const passes: Pass[] = Array.from({ length: count }, (_, i) => {
    const v = -across / 2 + band * (i + 0.5);
    // Where this band crosses the wall, so no time is spent painting off it.
    const spans = [v - band / 2, v, v + band / 2]
      .map((edge) => [
        Math.max((-w / 2 + edge * sin) / cos, (-h / 2 - edge * cos) / sin),
        Math.min((w / 2 + edge * sin) / cos, (h / 2 - edge * cos) / sin),
      ])
      .filter(([a, b]) => a! < b!);
    const start = Math.min(...spans.map(([a]) => a!)) - OVERRUN;
    const end = Math.max(...spans.map(([, b]) => b!)) + OVERRUN;
    return i % 2 ? { v, from: end, to: start } : { v, from: start, to: end };
  });
  return { band, passes };
}

/** A repeatable ragged edge, smoothly joined so stretches painted on different frames meet. */
function jag(u: number, seed: number) {
  const at = u / 9;
  const bump = (n: number) => {
    const x = Math.sin((n + seed) * 12.9898) * 43758.5453;
    return (x - Math.floor(x) - 0.5) * 8;
  };
  const low = Math.floor(at);
  return bump(low) + (bump(low + 1) - bump(low)) * (at - low);
}

/** Fills one stretch of a pass, in the rotated frame, with torn sides like rolled paint. */
function paintStretch(
  ctx: CanvasRenderingContext2D,
  index: number,
  { v }: Pass,
  band: number,
  a: number,
  b: number,
) {
  // One pixel past each end, so no hairline shows between two frames.
  const left = Math.min(a, b) - 1;
  const right = Math.max(a, b) + 1;
  const half = band * 0.56; // neighbouring passes overlap
  const points: number[] = [left];
  for (let u = Math.ceil(left / 3) * 3; u < right; u += 3) points.push(u);
  points.push(right);
  ctx.beginPath();
  for (const u of points) ctx.lineTo(u, v - half + jag(u, index * 97));
  for (const u of points.reverse()) ctx.lineTo(u, v + half + jag(u, index * 131));
  ctx.closePath();
  ctx.fill();
}

/** Gathers speed and settles again, like an arm at the start and end of each movement. */
const ease = (t: number) => (1 - Math.cos(Math.PI * t)) / 2;

/** The passes and the turns between them, as one unbroken movement with its share of the time. */
function planMoves(passes: Pass[]) {
  const moves = passes.flatMap((p, i) => {
    const pass = { index: i, u: [p.from, p.to], v: [p.v, p.v], time: Math.abs(p.to - p.from) };
    const next = passes[i + 1];
    if (!next) return [pass];
    const gap = Math.hypot(next.from - p.to, next.v - p.v);
    return [pass, { index: -1, u: [p.to, next.from], v: [p.v, next.v], time: gap * TURN_PACE }];
  });
  const total = moves.reduce((sum, m) => sum + m.time, 0);
  let start = 0;
  return moves.map((m) => {
    const timed = { ...m, start: start / total, share: m.time / total };
    start += m.time;
    return timed;
  });
}

/**
 * The wall behind the home headline. When `animate` is set, a new `color` is rolled on in diagonal
 * passes; otherwise, and with reduced motion, it just appears. A color picked mid-stroke is painted
 * straight over the unfinished one.
 */
export function PaintedWall({ color, animate }: { color: string; animate: boolean }) {
  const wall = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const roller = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const host = wall.current!;
    const surface = canvas.current!;
    const tool = roller.current!;
    const ctx = surface.getContext('2d');
    const finish = () => {
      host.style.backgroundColor = color;
      ctx?.clearRect(0, 0, surface.width, surface.height);
      tool.style.opacity = '0';
    };
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (!animate || still || !ctx) {
      finish();
      return;
    }

    const { width: w, height: h } = host.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    // Setting the size wipes the canvas, so only do it when the wall really changed size.
    if (surface.width !== Math.round(w * dpr) || surface.height !== Math.round(h * dpr)) {
      surface.width = Math.round(w * dpr);
      surface.height = Math.round(h * dpr);
    }

    const { band, passes } = planPasses(w, h);
    const moves = planMoves(passes);
    // The roller is drawn with a 100-unit sleeve; scale it to the width of a pass.
    const scale = Math.min(band, 220) / 100;
    tool.style.width = `${195 * scale}px`;
    tool.style.height = `${118 * scale}px`;
    tool.style.transformOrigin = `${20 * scale}px ${52 * scale}px`;
    tool.style.color = color;
    tool.style.opacity = '1';

    let frame = 0;
    // How far along each pass the paint has got, from 0 to 1.
    const painted = passes.map(() => 0);
    let started: number | undefined;
    const draw = (now: number) => {
      started ??= now;
      const progress = Math.min((now - started) / DURATION, 1);

      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.translate(w / 2, h / 2);
      ctx.rotate(ANGLE);
      ctx.fillStyle = color;
      for (const m of moves) {
        if (progress < m.start) break;
        const t = ease(Math.min((progress - m.start) / m.share, 1));
        const u = m.u[0]! + (m.u[1]! - m.u[0]!) * t;
        const v = m.v[0]! + (m.v[1]! - m.v[0]!) * t;
        const done = painted[m.index];
        if (done !== undefined && t > done) {
          const length = m.u[1]! - m.u[0]!;
          paintStretch(ctx, m.index, passes[m.index]!, band, m.u[0]! + length * done, u);
          painted[m.index] = t;
        }
        // The handle stays on one side, as it does when a painter rolls back and forth.
        const x = w / 2 + u * Math.cos(ANGLE) - v * Math.sin(ANGLE);
        const y = h / 2 + u * Math.sin(ANGLE) + v * Math.cos(ANGLE);
        tool.style.transform = `translate3d(${x - 20 * scale}px, ${y - 52 * scale}px, 0) rotate(${ANGLE}rad)`;
      }

      if (progress < 1) frame = requestAnimationFrame(draw);
      else finish();
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [color, animate]);

  return (
    <div ref={wall} aria-hidden className="absolute inset-0 overflow-hidden">
      <canvas ref={canvas} className="size-full" />
      {/* The wall's own grain, over the paint: light and shade only, so the hue reads true. */}
      <div
        className="absolute inset-0 bg-[length:192px_192px] opacity-70"
        style={{ backgroundImage: `url(${grain})` }}
      />
      <svg
        ref={roller}
        viewBox="-20 -52 195 118"
        className="pointer-events-none absolute top-0 left-0 opacity-0 will-change-transform drop-shadow-[0_8px_10px_rgba(20,32,43,0.35)]"
      >
        <path
          d="M0 48V60H34L48 0H80"
          fill="none"
          stroke="var(--border-strong)"
          strokeWidth="5"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <rect x="76" y="-11" width="94" height="22" rx="10" fill="var(--ink)" />
        {/* The sleeve is loaded with the paint; the dashes are its nap. */}
        <rect x="-17" y="-50" width="34" height="100" rx="12" fill="currentColor" />
        <path
          d="M-9 -44V44M0 -47V47M9 -44V44"
          stroke="rgba(20,32,43,0.28)"
          strokeWidth="4"
          strokeLinecap="round"
          strokeDasharray="1 7"
        />
        <rect
          x="-17"
          y="-50"
          width="34"
          height="100"
          rx="12"
          fill="none"
          stroke="rgba(255,255,255,0.7)"
          strokeWidth="2"
        />
      </svg>
    </div>
  );
}
