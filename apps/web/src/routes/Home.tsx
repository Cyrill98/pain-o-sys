import { useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { PaintedWall } from '@/components/booking/PaintedWall';
import { PublicLayout } from '@/components/booking/PublicLayout';
import { InstallPrompt } from '@/components/pwa/InstallPrompt';
import { Button } from '@/components/ui/button';
import { readableOn } from '@/lib/color-utils';
import { useLang } from '@/lib/lang';
import { useColors } from '@/lib/public-api';
import { hexToRgb } from '@/lib/recolor';
import { cn } from '@/lib/utils';

/** The unpainted wall: bare beige cement. */
const PLASTER = '#d9ccb6';
/** Shown only until the painter has added colors, and labelled as samples. */
const SAMPLES = [
  { id: 's1', name: 'Terracotta', hex: '#B8644A', family: 'orange' },
  { id: 's2', name: 'Sage', hex: '#8FA58B', family: 'green' },
  { id: 's3', name: 'Navy', hex: '#1F2A55', family: 'blue' },
  { id: 's4', name: 'Sand', hex: '#D8C3A5', family: 'beige' },
];
/** A short choice that fits one row on a phone; the full list is in the request flow. */
const MAX_CHIPS = 5;
/** Which families are offered first, so the five look clearly different from each other. */
const FAMILY_ORDER = ['green', 'blue', 'yellow', 'orange', 'red', 'beige', 'purple', 'pink'];
// Stuck up by hand: neighbouring strips of tape sit a little differently.
const TAPE = [
  'left-1/2 -rotate-6',
  'left-[56%] rotate-3',
  'left-[46%] -rotate-2',
  'left-[52%] rotate-6',
];

const distance = (a: string, b: string) => {
  const [x, y] = [hexToRgb(a), hexToRgb(b)];
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
};

/**
 * Colors from the painter's list, one of each family first. Colors too close to the bare wall are
 * left out: tapping them would seem to do nothing.
 */
function pickChips<T extends { family: string; hex: string }>(colors: T[]) {
  const visible = colors.filter((c) => distance(c.hex, PLASTER) > 45);
  const pool = visible.length ? visible : colors;
  const seen = new Set<string>(['white']);
  const picked = pool.filter((c) => !seen.has(c.family) && Boolean(seen.add(c.family)));
  const rank = (c: T) => FAMILY_ORDER.indexOf(c.family) + 1 || FAMILY_ORDER.length + 1;
  picked.sort((a, b) => rank(a) - rank(b));
  const rest = pool.filter((c) => !picked.includes(c));
  return [...picked, ...rest].slice(0, MAX_CHIPS);
}

export function Home() {
  const { t } = useTranslation();
  const lang = useLang();
  const colors = useColors();
  const own = colors.data?.length ? pickChips(colors.data) : null;
  const chips = own ?? (colors.isPending ? [] : SAMPLES);
  const [picked, setPicked] = useState<string | null>(null);
  // The wall arrives already painted in the first chip, a green where the list has one.
  const wall = picked ?? chips[0]?.hex ?? PLASTER;
  const text = readableOn(wall);
  const name = chips.find((c) => c.hex === wall)?.name;

  return (
    <PublicLayout wide>
      <div className="flex flex-col gap-10">
        {/* The first screen: everything under the header (5rem) is the wall and its floor. */}
        <section
          aria-labelledby="home-headline"
          className="mx-[calc(50%-50vw)] flex min-h-[calc(100dvh-5rem)] flex-col"
        >
          <div className="relative flex flex-1 flex-col overflow-hidden">
            <PaintedWall color={wall} animate={picked !== null} />
            <div
              className="relative mx-auto flex w-full max-w-3xl flex-1 flex-col px-4 pt-8 [@media(max-height:700px)]:pt-4 transition-colors delay-700 duration-500 motion-reduce:transition-none md:pt-14"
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

              <div className="mt-auto pt-8 [@media(max-height:700px)]:pt-4">
                <p aria-live="polite" className="min-h-9 font-display text-display-md">
                  {name}
                </p>
                <p className="text-body-sm">
                  {t('home.wallHint')}
                  {!own && !colors.isPending && ` ${t('home.sample')}.`}
                </p>
                {/* The padding leaves room for the tape and the selection outline. */}
                <ul className="flex min-h-36 gap-3 pt-4 pb-4">
                  {chips.map((c, i) => (
                    <li key={c.id} className="relative flex-1 md:w-16 md:flex-none">
                      <button
                        type="button"
                        onClick={() => setPicked(c.hex)}
                        aria-pressed={wall === c.hex}
                        aria-label={c.name}
                        title={c.name}
                        className="block h-28 w-full [@media(max-height:700px)]:h-20 rounded-sm border-2 border-white shadow-soft transition-transform active:scale-[0.97] aria-pressed:outline-3 aria-pressed:outline-offset-3 aria-pressed:outline-(--ring) aria-pressed:outline-solid aria-pressed:focus-visible:outline-offset-8"
                        style={{ backgroundColor: c.hex }}
                      />
                      <span
                        aria-hidden
                        className={cn('tape -top-2 h-4! w-11! -translate-x-1/2', TAPE[i % 4])}
                      />
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>

          {/* Skirting line and floor: what makes the wall a wall, and where the button stands. */}
          <div className="border-t-6 border-border-strong bg-card">
            <div className="mx-auto flex max-w-3xl flex-col gap-2 px-4 py-4 md:items-start">
              <Button asChild className="w-full md:w-auto md:px-12">
                <Link to={`/${lang}/request`}>{t('home.cta')}</Link>
              </Button>
              <p className="text-center text-body-sm text-muted-foreground">
                {t('home.noAccount')}
              </p>
            </div>
          </div>
        </section>

        <section aria-labelledby="how" className="flex flex-col gap-4">
          <h2 id="how" className="font-display text-display-md">
            {t('home.howTitle')}
          </h2>
          <ol className="flex flex-col divide-y divide-line border-y border-line">
            {[t('home.step1'), t('home.step2'), t('home.step3')].map((step, i) => (
              <li key={step} className="flex items-baseline gap-4 py-4">
                <span aria-hidden className="font-display text-display-md tabular-nums">
                  {i + 1}
                </span>
                <span className="text-body">{step}</span>
              </li>
            ))}
          </ol>
        </section>

        <section aria-labelledby="promise">
          <h2 id="promise" className="font-display text-display-md">
            {t('home.promiseTitle')}
          </h2>
          <p className="mt-3 text-body">{t('home.promise')}</p>
          <Button asChild variant="outline" className="mt-5 w-full md:w-auto md:px-12">
            <Link to={`/${lang}/request`}>{t('home.cta')}</Link>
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
