import type { Language } from '@app/shared';

/** Today as the date input writes it (YYYY-MM-DD), in the guest's own time zone. */
export function today(now = new Date()) {
  const two = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

/**
 * The picked visit date and optional time of day as readable text for the painter, in the
 * guest's language. `period` is already translated. '' when no date was picked.
 */
export function formatVisit(date: string, period: string, lang: Language) {
  if (!date) return '';
  const day = new Intl.DateTimeFormat(lang === 'ms' ? 'ms-MY' : 'en-MY', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  }).format(new Date(`${date}T00:00`));
  return period ? `${day}, ${period}` : day;
}
