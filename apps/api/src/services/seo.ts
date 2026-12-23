import { LANGUAGES, SEO } from '@app/shared';

/** Public pages worth listing for search engines, after the language segment. */
const PAGES = ['', '/request', '/privacy'];

const escape = (s: string) =>
  s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

/**
 * Put the home page's title, description and language links into the built index.html, so search
 * engines and link previews (which may not run scripts) can read them. Other pages are unchanged.
 */
export function withSeo(html: string, pathname: string, siteUrl: string) {
  const path = pathname.replace(/\/+$/, '');
  // "/" is what people share; it gets the Malay text.
  const lang = path === '' ? 'ms' : LANGUAGES.find((l) => path === `/${l}`);
  if (!lang) return html;

  const base = siteUrl.replace(/\/+$/, '');
  const title = escape(SEO[lang].title);
  const description = escape(SEO[lang].description);
  const url = escape(`${base}/${lang}`);
  const head = [
    `<title>${title}</title>`,
    `<meta name="description" content="${description}" />`,
    `<link rel="canonical" href="${url}" />`,
    ...LANGUAGES.map(
      (l) => `<link rel="alternate" hreflang="${l}" href="${escape(`${base}/${l}`)}" />`,
    ),
    `<meta property="og:type" content="website" />`,
    `<meta property="og:title" content="${title}" />`,
    `<meta property="og:description" content="${description}" />`,
    `<meta property="og:url" content="${url}" />`,
  ].join('\n    ');

  return html
    .replace(/<!-- seo -->[\s\S]*<!-- \/seo -->/, () => head)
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
