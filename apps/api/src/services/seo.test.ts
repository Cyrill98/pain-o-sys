import { describe, expect, it } from 'vitest';
import { robots, sitemap, withSeo } from './seo.js';

const SITE = 'https://example.test';
const PAGE = `<html lang="en"><head>
    <!-- seo -->
    <title>PakManCat</title>
    <!-- /seo -->
  </head></html>`;

describe('withSeo', () => {
  it('uses the language of the home page', () => {
    const en = withSeo(PAGE, '/en', SITE);
    expect(en).toContain('House painter in Johor Bahru');
    expect(en).toContain('over 30 years');
    expect(en).toContain('<link rel="canonical" href="https://example.test/en" />');

    const ms = withSeo(PAGE, '/ms/', SITE);
    expect(ms).toContain('<html lang="ms"');
    expect(ms).toContain('Tukang cat rumah di Johor Bahru');
    expect(ms.match(/<title>/g)).toHaveLength(1);
  });

  it('gives the bare address the Malay text', () => {
    expect(withSeo(PAGE, '/', SITE)).toContain('href="https://example.test/ms"');
  });

  it('leaves other pages alone', () => {
    expect(withSeo(PAGE, '/en/admin', SITE)).toBe(PAGE);
  });
});

describe('sitemap and robots', () => {
  it('lists public pages in both languages, and no admin pages', () => {
    const xml = sitemap(SITE);
    expect(xml).toContain('<loc>https://example.test/en</loc>');
    expect(xml).toContain('<loc>https://example.test/ms/request</loc>');
    expect(xml).not.toContain('admin');
  });

  it('points crawlers to the sitemap', () => {
    expect(robots(SITE)).toContain('Sitemap: https://example.test/sitemap.xml');
  });
});
