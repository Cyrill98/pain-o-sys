import { useEffect, useRef, useState } from 'react';
import { PushPin } from '@/components/booking/PushPin';

/** No two pins are pushed in at quite the same lean. */
const PIN_ANGLES = [22, -18, 14];

/**
 * True until the list is scrolled into view, then false for good. Starts false when there is
 * nothing to animate (reduced motion, or no observer), so the notes are simply there.
 */
function useWaiting() {
  const ref = useRef<HTMLOListElement>(null);
  const [waiting, setWaiting] = useState(
    () =>
      typeof IntersectionObserver !== 'undefined' &&
      !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches,
  );
  useEffect(() => {
    const list = ref.current;
    if (!waiting || !list) return;
    const observer = new IntersectionObserver(
      ([entry]) => {
        // Already scrolled past (a restored scroll position) counts as seen.
        if (entry && (entry.isIntersecting || entry.boundingClientRect.bottom < 0))
          setWaiting(false);
      },
      { rootMargin: '0px 0px -20% 0px' },
    );
    observer.observe(list);
    return () => observer.disconnect();
  }, [waiting]);
  return { ref, waiting };
}

/** The steps as numbered notes, each pinned to the wall by its top edge. */
export function StepNotes({ steps }: { steps: string[] }) {
  const { ref, waiting } = useWaiting();
  return (
    <ol ref={ref} className="notes" data-waiting={waiting || undefined}>
      {steps.map((step, i) => (
        <li key={step} className="note">
          <div className="note-card">
            <PushPin angle={PIN_ANGLES[i % PIN_ANGLES.length]!} />
            <div className="note-face">
              <span aria-hidden className="note-number">
                {String(i + 1).padStart(2, '0')}
              </span>
              <span className="text-body font-medium">{step}</span>
            </div>
          </div>
        </li>
      ))}
    </ol>
  );
}
