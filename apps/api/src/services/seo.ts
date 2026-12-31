import { LANGUAGES, SEO, pageAt } from '@app/shared';

/** Public pages worth listing for search engines, after the language segment. */
const PAGES = ['', '/request', '/privacy'];

const escape = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Put the page's language, title, description and language links into the built index.html, so
 * search engines and link previews (which may not run scripts) can read them.
 */
export function withSeo(html: string, pathname: string, siteUrl: string) {
  const { lang: named, page } = pageAt(pathname);
  // An address without a language, "/" above all, is what people share; it gets the Malay text.
  const lang = named ?? 'ms';
  const text = SEO[lang];

  let head: string[];
  if (page === 'admin') {
    head = ['<title>PakManCat</title>'];
  } else if (page === 'notFound') {
    head = [`<title>${escape(text.notFound)}</title>`, '<meta name="robots" content="noindex" />'];
  } else {
    const base = siteUrl.replace(/\/+$/, '');
    const suffix = page === 'home' ? '' : `/${page}`;
    const title = escape(page === 'home' ? text.title : text[page]);
    const description = page === 'privacy' ? null : escape(text.description);
    const url = escape(`${base}/${lang}${suffix}`);
    head = [
      `<title>${title}</title>`,
      ...(description ? [`<meta name="description" content="${description}" />`] : []),
      `<link rel="canonical" href="${url}" />`,
      ...LANGUAGES.map(
        (l) => `<link rel="alternate" hreflang="${l}" href="${escape(`${base}/${l}${suffix}`)}" />`,
      ),
      `<meta property="og:type" content="website" />`,
      `<meta property="og:title" content="${title}" />`,
      ...(description ? [`<meta property="og:description" content="${description}" />`] : []),
      `<meta property="og:url" content="${url}" />`,
    ];
  }

  return html
    .replace(/<!-- seo -->[\s\S]*<!-- \/seo -->/, () => head.join('\n    '))
    .replace(/<html lang="[^"]*"/, `<html lang="${lang}"`);
}

export function sitemap(siteUrl: string) {
  const base = siteUrl.replace(/\/+$/, '');
  const urls = LANGUAGES.flatMap((l) => PAGES.map((p) => escape(`${base}/${l}${p}`)));
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls.map((u) => `  <url><loc>${u}</loc></url>`),
    '</urlset>',
    '',
  ].join('\n');
}

export function robots(siteUrl: string) {
  return [
    'User-agent: *',
    'Disallow: /api/',
    ...LANGUAGES.map((l) => `Disallow: /${l}/admin`),
    `Sitemap: ${siteUrl.replace(/\/+$/, '')}/sitemap.xml`,
    '',
  ].join('\n');
}
