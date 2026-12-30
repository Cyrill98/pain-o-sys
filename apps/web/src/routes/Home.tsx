import { MoveHorizontal } from 'lucide-react';
import { useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { PaintedWall } from '@/components/booking/PaintedWall';
import { PottedPlant } from '@/components/booking/PottedPlant';
import { PublicLayout } from '@/components/booking/PublicLayout';
import { RibbonCarousel } from '@/components/booking/RibbonCarousel';
import { StepNotes } from '@/components/booking/StepNotes';
import { InstallPrompt } from '@/components/pwa/InstallPrompt';
import { Button } from '@/components/ui/button';
import { readableOn } from '@/lib/color-utils';
import { useLang } from '@/lib/lang';
import { useColors } from '@/lib/public-api';
import { hexToRgb } from '@/lib/recolor';

/** The unpainted wall: bare beige cement. Paints too close to it are not offered. */
const PLASTER = '#d9ccb6';
/** The wall while the color list loads: the usual first color, so it doesn't change on arrival. */
const DEFAULT_WALL = '#93a68c';
/** Shown only until the painter has added colors, and labelled as samples. */
const SAMPLES = [
  { id: 's1', name: 'Terracotta', hex: '#B8644A', family: 'orange' },
  { id: 's2', name: 'Sage', hex: '#8FA58B', family: 'green' },
  { id: 's3', name: 'Navy', hex: '#1F2A55', family: 'blue' },
  { id: 's4', name: 'Sand', hex: '#D8C3A5', family: 'beige' },
];
/** Enough to swipe through; the full list is in the request flow. */
const MAX_CARDS = 8;
/** Which families are offered first, so neighbours look clearly different from each other. */
const FAMILY_ORDER = ['green', 'blue', 'yellow', 'orange', 'red', 'beige', 'purple', 'pink'];
const distance = (a: string, b: string) => {
  const [x, y] = [hexToRgb(a), hexToRgb(b)];
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
};

/**
 * Colors from the painter's list, one of each family first. Colors too close to the bare wall are
 * left out: tapping them would seem to do nothing.
 */
function pickPatches<T extends { family: string; hex: string }>(colors: T[]) {
  const visible = colors.filter((c) => distance(c.hex, PLASTER) > 45);
  const pool = visible.length ? visible : colors;
  const seen = new Set<string>(['white']);
  const picked = pool.filter((c) => !seen.has(c.family) && Boolean(seen.add(c.family)));
  const rank = (c: T) => FAMILY_ORDER.indexOf(c.family) + 1 || FAMILY_ORDER.length + 1;
  picked.sort((a, b) => rank(a) - rank(b));
  const rest = pool.filter((c) => !picked.includes(c));
  return [...picked, ...rest].slice(0, MAX_CARDS);
}

export function Home() {
  const { t } = useTranslation();
  const lang = useLang();
  const colors = useColors();
  const own = colors.data?.length ? pickPatches(colors.data) : null;
  const patches = own ?? (colors.isPending ? [] : SAMPLES);
  // The first color (a green where the list has one) opens in the middle of the ribbon, with the
  // next brightest on either side of it and the dark ones at the ends.
  const cards = [
    ...patches.filter((_, i) => i > 0 && i % 2 === 0).reverse(),
    ...patches.filter((_, i) => i === 0 || i % 2 === 1),
  ];
  const [picked, setPicked] = useState<string | null>(null);
  // The wall arrives already painted in the first patch, a green where the list has one.
  const wall = picked ?? patches[0]?.hex ?? DEFAULT_WALL;
  const text = readableOn(wall);
  // A color the visitor chose goes with them into the request. Samples aren't real colors.
  const chosen = picked ? own?.find((c) => c.hex === picked) : undefined;
  const carried = chosen ? { colorId: chosen.id } : undefined;

  return (
    <PublicLayout wide over={text}>
      <div className="flex flex-col gap-10">
        {/* The first screen is the wall and its floor, with the header floating on the wall. */}
        <section
          aria-labelledby="home-headline"
          className="mx-[calc(50%-50vw)] flex min-h-dvh flex-col"
        >
          <div className="relative flex flex-1 flex-col overflow-hidden">
            <PaintedWall color={wall} animate={picked !== null} />
            <div
              className="relative mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 pt-28 [@media(max-height:700px)]:pt-24 transition-colors delay-700 duration-500 motion-reduce:transition-none md:pt-34"
              // Text and focus rings follow the paint, so both stay visible on any color.
              style={{ color: text, '--ring': text } as CSSProperties}
            >
              <h1
                id="home-headline"
                className="font-display text-[clamp(44px,16vw,64px)] leading-none font-extrabold tracking-[-0.02em] md:text-[76px] [@media(max-height:700px)]:max-md:text-[44px]"
              >
                {t('home.headline')}
              </h1>
              <p className="mt-4 text-body font-semibold">{t('home.facts')}</p>

              <div className="min-h-72 md:min-h-76 [@media(max-height:700px)]:max-md:min-h-48">
                {cards.length > 0 && (
                  <RibbonCarousel cards={cards} selected={wall} onSelect={setPicked} />
                )}
              </div>
              {/* A note written on masking tape: torn ends, stuck on a little askew. Its own ink on
                  tan stays readable whatever colour the wall is. */}
              <div className="max-w-[78%] self-start pb-8 [@media(max-height:700px)]:pb-3 drop-shadow-[0_2px_3px_rgba(20,32,43,0.25)]">
                <p className="text-ink flex -rotate-2 items-center gap-3 bg-(--clay) py-2.5 pr-5 pl-4 font-display text-[17px] [@media(max-height:700px)]:py-1.5 [@media(max-height:700px)]:text-[15px] leading-tight font-extrabold text-balance [clip-path:polygon(0_0,100%_0,calc(100%-6px)_25%,100%_50%,calc(100%-6px)_75%,100%_100%,0_100%,6px_75%,0_50%,6px_25%)]">
                  <MoveHorizontal aria-hidden className="size-6 shrink-0" />
                  <span>
                    {t('home.wallHint')}
                    {!own && !colors.isPending && ` ${t('home.sample')}.`}
                  </span>
                </p>
              </div>
            </div>
            <PottedPlant className="pointer-events-none absolute right-3 bottom-0 h-20 md:right-12 md:h-28" />
          </div>

          {/* Skirting line and floor: what makes the wall a wall, and where the button stands. */}
          <div className="border-t-6 border-border-strong bg-card">
            <div className="mx-auto flex max-w-3xl flex-col gap-2 px-4 py-4 md:items-start">
              <Button asChild className="w-full md:w-auto md:px-12">
                <Link to={`/${lang}/request`} state={carried}>
                  {t('home.cta')}
                </Link>
              </Button>
              <p className="text-center text-body-sm text-muted-foreground">
                {t('home.noAccount')}
              </p>
            </div>
          </div>
        </section>

        <section aria-labelledby="how" className="flex flex-col gap-4">
          <h2 id="how" className="text-center font-display text-display-md">
            {t('home.howTitle')}
          </h2>
          <StepNotes steps={[t('home.step1'), t('home.step2'), t('home.step3')]} />
        </section>

        <section aria-labelledby="promise">
          <h2 id="promise" className="font-display text-display-md">
            {t('home.promiseTitle')}
          </h2>
          <p className="mt-3 text-body">{t('home.promise')}</p>
          <Button asChild variant="outline" className="mt-5 w-full md:w-auto md:px-12">
            <Link to={`/${lang}/request`} state={carried}>
              {t('home.cta')}
            </Link>
          </Button>
        </section>

        <InstallPrompt />

        <p className="text-center text-body-sm text-muted-foreground">
          <Link to={`/${lang}/privacy`} className="underline underline-offset-4">
            {t('home.privacy')}
          </Link>
        </p>
      </div>
    </PublicLayout>
  );
}
