import { useEffect, useLayoutEffect, useRef } from 'react';
import { readableOn } from '@/lib/color-utils';

interface Card {
  id: string | number;
  name: string;
  hex: string;
}

/** How long the row must rest before the card in the middle counts as chosen. */
const SETTLE_MS = 160;

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/**
 * Paint cards on a curved ribbon. It is an ordinary scroll-snap row, so swiping, keyboard focus and
 * screen readers work as usual; each card is only bent by how far it sits from the middle. With
 * reduced motion it stays a flat row.
 */
export function RibbonCarousel({
  cards,
  selected,
  onSelect,
}: {
  cards: Card[];
  selected: string;
  onSelect: (hex: string) => void;
}) {
  const row = useRef<HTMLUListElement>(null);
  // Read by the scroll listener, which is set up once per list.
  const choose = useRef(onSelect);
  useEffect(() => {
    choose.current = onSelect;
  });

  const centre = (item: HTMLElement, behavior: ScrollBehavior) => {
    const list = row.current!;
    list.scrollTo({
      left: item.offsetLeft + item.offsetWidth / 2 - list.clientWidth / 2,
      behavior,
    });
  };

  const ids = cards.map((c) => c.id).join();

  // Open on the selected card, with neighbours on both sides.
  useLayoutEffect(() => {
    const at = cards.findIndex((c) => c.hex === selected);
    const item = row.current?.children[at] as HTMLElement | undefined;
    if (item) centre(item, 'instant');
    // Only when the list itself changes; later taps scroll smoothly by themselves.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ids]);

  useEffect(() => {
    const list = row.current!;
    const flat = window.matchMedia('(prefers-reduced-motion: reduce)');
    let frame = 0;
    let timer = 0;
    let touched = false;

    const bend = () => {
      frame = 0;
      const middle = list.scrollLeft + list.clientWidth / 2;
      for (const item of list.children as HTMLCollectionOf<HTMLElement>) {
        const card = item.firstElementChild as HTMLElement;
        if (flat.matches) {
          card.style.transform = '';
          continue;
        }
        // Distance from the middle, in cards.
        const d = Math.max(
          -3,
          Math.min(3, (item.offsetLeft + item.offsetWidth / 2 - middle) / item.offsetWidth),
        );
        const lift = -Math.sin(d * 0.75) * item.offsetWidth * 0.2;
        card.style.transform = `perspective(700px) translateY(${lift}px) rotate(${-7 - d * d}deg) rotateY(${-d * 17}deg) scale(${1.04 - Math.abs(d) * 0.08})`;
        item.style.zIndex = String(10 - Math.round(Math.abs(d) * 2));
      }
    };
    const settle = () => {
      const middle = list.scrollLeft + list.clientWidth / 2;
      const items = [...list.children] as HTMLElement[];
      const off = items.map((i) => Math.abs(i.offsetLeft + i.offsetWidth / 2 - middle));
      const card = cards[off.indexOf(Math.min(...off))];
      if (card) choose.current(card.hex);
    };
    const scroll = () => {
      frame ||= requestAnimationFrame(bend);
      window.clearTimeout(timer);
      // Scrolls the visitor didn't start (the opening position) never repaint the wall.
      if (touched) timer = window.setTimeout(settle, SETTLE_MS);
    };
    const touch = () => (touched = true);

    bend();
    list.addEventListener('scroll', scroll, { passive: true });
    for (const type of ['pointerdown', 'wheel', 'keydown']) {
      list.addEventListener(type, touch, { passive: true });
    }
    const sized = new ResizeObserver(bend);
    sized.observe(list);
    flat.addEventListener('change', bend);
    return () => {
      list.removeEventListener('scroll', scroll);
      for (const type of ['pointerdown', 'wheel', 'keydown']) list.removeEventListener(type, touch);
      flat.removeEventListener('change', bend);
      sized.disconnect();
      cancelAnimationFrame(frame);
      window.clearTimeout(timer);
    };
  }, [cards]);

  return (
    <ul
      ref={row}
      // Full width of the screen, past the text column. The side padding lets the end cards reach
      // the middle; the top and bottom padding holds the curve.
      className="relative mx-[calc(50%-50vw)] flex snap-x snap-mandatory [scrollbar-width:none] overflow-x-auto px-[calc(50%-4.5rem)] py-14 md:px-[calc(50%-6.5rem)] md:py-14 [@media(max-height:700px)]:max-md:px-[calc(50%-3.5rem)] [@media(max-height:700px)]:max-md:py-10 [&::-webkit-scrollbar]:hidden"
    >
      {cards.map((c) => (
        <li
          key={c.id}
          className="relative w-36 shrink-0 snap-center px-1.5 md:w-52 [@media(max-height:700px)]:max-md:w-28"
        >
          <div className="relative will-change-transform">
            <button
              type="button"
              onClick={(e) => {
                onSelect(c.hex);
                centre(e.currentTarget.closest('li')!, reducedMotion() ? 'instant' : 'smooth');
              }}
              aria-pressed={selected === c.hex}
              className="flex h-40 w-full items-end rounded-2xl border-6 border-white p-2.5 text-left text-label shadow-soft transition-[scale] active:scale-[0.97] aria-pressed:outline-3 aria-pressed:outline-offset-3 aria-pressed:outline-(--ring) aria-pressed:outline-solid aria-pressed:focus-visible:outline-offset-8 md:h-48 [@media(max-height:700px)]:max-md:h-28"
              style={{ backgroundColor: c.hex, color: readableOn(c.hex) }}
            >
              {c.name}
            </button>
            <span aria-hidden className="tape -top-2.5 left-1/2 -translate-x-1/2 -rotate-3" />
          </div>
        </li>
      ))}
    </ul>
  );
}
