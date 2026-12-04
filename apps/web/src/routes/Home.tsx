import { useState, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import { Link } from 'react-router';
import { PublicLayout } from '@/components/booking/PublicLayout';
import { InstallPrompt } from '@/components/pwa/InstallPrompt';
import { Button } from '@/components/ui/button';
import { readableOn } from '@/lib/color-utils';
import { useLang } from '@/lib/lang';
import { useColors } from '@/lib/public-api';
import { hexToRgb } from '@/lib/recolor';
import { cn } from '@/lib/utils';

/** The unpainted wall: a step darker than the page, so it reads as a wall. */
const PLASTER = '#cbcfc9';
/** Shown only until the painter has added colors, and labelled as samples. */
const SAMPLES = [
  { id: 's1', name: 'Terracotta', hex: '#B8644A', family: 'orange' },
  { id: 's2', name: 'Sage', hex: '#8FA58B', family: 'green' },
  { id: 's3', name: 'Navy', hex: '#1F2A55', family: 'blue' },
  { id: 's4', name: 'Sand', hex: '#D8C3A5', family: 'beige' },
];
// Stuck up by hand: each patch and its strip of tape sits a little differently.
const PATCH = [
  '-rotate-3',
  'rotate-2 translate-y-2',
  'rotate-1 -translate-y-1',
  '-rotate-2 translate-y-1',
];
const TAPE = [
  'left-[34%] -rotate-6',
  'left-[62%] rotate-3',
  'left-[55%] -rotate-2',
  'left-[40%] rotate-6',
];

const distance = (a: string, b: string) => {
  const [x, y] = [hexToRgb(a), hexToRgb(b)];
  return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]);
};

/**
 * Up to four colors from the painter's list, from different families where possible. Colors too
 * close to the bare wall are left out: tapping them would seem to do nothing.
 */
function pickPatches<T extends { family: string; hex: string }>(colors: T[]) {
  const visible = colors.filter((c) => distance(c.hex, PLASTER) > 45);
  const pool = visible.length ? visible : colors;
  const seen = new Set<string>(['white']);
  const picked = pool.filter((c) => !seen.has(c.family) && Boolean(seen.add(c.family)));
  const rest = pool.filter((c) => !picked.includes(c));
  return [...picked, ...rest].slice(0, 4);
}

export function Home() {
  const { t } = useTranslation();
  const lang = useLang();
  const colors = useColors();
  const own = colors.data?.length ? pickPatches(colors.data) : null;
  const patches = own ?? (colors.isPending ? [] : SAMPLES);

  const [paint, setPaint] = useState({ hex: PLASTER, under: PLASTER, run: 0 });
  const apply = (hex: string) =>
    setPaint((p) => (p.hex === hex ? p : { hex, under: p.hex, run: p.run + 1 }));
  const text = readableOn(paint.hex);

  return (
    <PublicLayout wide>
      <div className="flex flex-col gap-10">
        <div className="flex flex-col gap-4">
          <section
            aria-labelledby="home-headline"
            className="relative mx-[calc(50%-50vw)] overflow-hidden pt-7 pb-12 md:pt-14 md:pb-16"
            style={{ backgroundColor: paint.under }}
          >
            <div
              key={paint.run}
              aria-hidden
              className={cn('absolute inset-0', paint.run > 0 && 'roll-down')}
              style={{ backgroundColor: paint.hex }}
            />
            {/* Skirting board and floor line: what makes this band a wall. */}
            <div aria-hidden className="absolute inset-x-0 bottom-0">
              <div className="h-4 bg-card" />
              <div className="h-1.5 bg-border-strong" />
            </div>
            <div
              className="relative mx-auto flex max-w-3xl flex-col gap-5 px-4 transition-colors delay-200 duration-300 motion-reduce:transition-none"
              // Text and focus rings follow the paint, so both stay visible on any color.
              style={{ color: text, '--ring': text } as CSSProperties}
            >
              <h1
                id="home-headline"
                className="font-display text-display-lg md:text-[76px] md:leading-[1.02] md:tracking-[-0.02em]"
              >
                {t('home.headline')}
              </h1>
              <p className="text-body font-semibold">{t('home.facts')}</p>
              <ul className="grid min-h-72 grid-cols-2 gap-x-5 gap-y-6 pt-2 md:min-h-48 md:grid-cols-4 md:pt-8">
                {patches.map((c, i) => (
                  <li key={c.id} className={cn('relative', PATCH[i])}>
                    <button
                      type="button"
                      onClick={() => apply(c.hex)}
                      aria-pressed={paint.hex === c.hex}
                      // Selected: an outline outside the patch (the label doesn't shift). Focused
                      // while selected: the outline moves further out, so both states show.
                      className="flex h-32 w-full items-end rounded-sm border-2 border-white p-2 text-left text-label shadow-soft transition-transform active:scale-[0.97] aria-pressed:outline-3 aria-pressed:outline-offset-3 aria-pressed:outline-(--ring) aria-pressed:outline-solid aria-pressed:focus-visible:outline-offset-8 md:h-48"
                      style={{ backgroundColor: c.hex, color: readableOn(c.hex) }}
                    >
                      {c.name}
                    </button>
                    <span aria-hidden className={cn('tape -top-2.5 -translate-x-1/2', TAPE[i])} />
                  </li>
                ))}
              </ul>
              <p className="text-body-sm">
                {t('home.wallHint')}
                {!own && !colors.isPending && ` ${t('home.sample')}.`}
              </p>
            </div>
          </section>

          <Button asChild className="w-full md:w-auto md:self-start md:px-12">
            <Link to={`/${lang}/request`}>{t('home.cta')}</Link>
          </Button>
        </div>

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
