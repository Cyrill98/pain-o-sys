import type { Language } from '@app/shared';

/** Today as the date input writes it (YYYY-MM-DD), in the guest's own time zone. */
export function today(now = new Date()) {
  const two = (n: number) => String(n).padStart(2, '0');
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`;
}

/**
 * The picked visit date and optional time as readable text for the painter, in the guest's
 * language. '' when no date was picked.
 */
export function formatVisit(date: string, time: string, lang: Language) {
  if (!date) return '';
  const when = new Date(`${date}T${time || '00:00'}`);
  return new Intl.DateTimeFormat(lang === 'ms' ? 'ms-MY' : 'en-MY', {
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    ...(time ? { hour: 'numeric', minute: '2-digit' } : {}),
  }).format(when);
}
