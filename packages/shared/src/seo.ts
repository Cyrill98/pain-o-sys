import { LANGUAGES, type Language } from './constants.js';

/** Home page title and description, shown in search results and link previews. */
export const SEO = {
  en: {
    title: 'PakManCat | House painter in Johor Bahru',
    description:
      "House painter in Johor Bahru with over 30 years' experience. Try paint colors on a photo of your wall and ask for a quote on WhatsApp.",
    request: 'Get a quote | PakManCat',
    privacy: 'Privacy notice | PakManCat',
    notFound: 'Page not found | PakManCat',
  },
  ms: {
    title: 'PakManCat | Tukang cat rumah di Johor Bahru',
    description:
      'Tukang cat rumah di Johor Bahru dengan lebih 30 tahun pengalaman. Cuba warna cat pada gambar dinding anda dan minta sebut harga melalui WhatsApp.',
    request: 'Minta sebut harga | PakManCat',
    privacy: 'Notis privasi | PakManCat',
    notFound: 'Halaman tidak dijumpai | PakManCat',
  },
} satisfies Record<
  Language,
  { title: string; description: string; request: string; privacy: string; notFound: string }
>;

export type PageKind = 'home' | 'request' | 'privacy' | 'admin' | 'notFound';

const ADMIN_PATH = /^admin(\/(login|colors|settings|requests\/[^/]+))?$/;

/**
 * Which of the app's pages an address shows, with or without its language segment. Must match the
 * routes in apps/web/src/router.tsx: the server answers 404 for anything else.
 */
export function pageAt(pathname: string): { lang: Language | null; page: PageKind } {
  const segments = pathname.split('/').filter(Boolean);
  const lang = LANGUAGES.find((l) => l === segments[0]) ?? null;
  const rest = segments
    .slice(lang ? 1 : 0)
    .join('/')
    .toLowerCase();
  if (rest === '') return { lang, page: 'home' };
  if (rest === 'request' || rest === 'privacy') return { lang, page: rest };
  return { lang, page: ADMIN_PATH.test(rest) ? 'admin' : 'notFound' };
}
