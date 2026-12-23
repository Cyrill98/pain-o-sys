import type { LANGUAGES } from './constants.js';

/** Home page title and description, shown in search results and link previews. */
export const SEO = {
  en: {
    title: 'PakManCat | House painter in Johor Bahru',
    description:
      "House painter in Johor Bahru with over 30 years' experience. Try paint colors on a photo of your wall and ask for a quote on WhatsApp.",
  },
  ms: {
    title: 'PakManCat | Tukang cat rumah di Johor Bahru',
    description:
      'Tukang cat rumah di Johor Bahru dengan lebih 30 tahun pengalaman. Cuba warna cat pada gambar dinding anda dan minta sebut harga melalui WhatsApp.',
  },
} satisfies Record<(typeof LANGUAGES)[number], { title: string; description: string }>;
