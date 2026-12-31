import { describe, expect, it } from 'vitest';
import { pageAt } from '@app/shared';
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

  it('gives each public page its own title, language and links', () => {
    const en = withSeo(PAGE, '/en/request', SITE);
    expect(en).toContain('<html lang="en"');
    expect(en).toContain('<title>Get a quote | PakManCat</title>');
    expect(en).toContain('hreflang="ms" href="https://example.test/ms/request"');
    expect(withSeo(PAGE, '/ms/privacy', SITE)).toContain(
      '<title>Notis privasi | PakManCat</title>',
    );
  });

  it('keeps admin pages plain and unknown pages out of search', () => {
    expect(withSeo(PAGE, '/en/admin', SITE)).toContain('<title>PakManCat</title>');
    expect(withSeo(PAGE, '/en/nope', SITE)).toContain('noindex');
  });
});

describe('pageAt', () => {
  it('knows every address the app has, with or without a language', () => {
    for (const path of ['/', '/en', '/ms/request', '/request', '/en/privacy', '/admin/login'])
      expect(pageAt(path).page, path).not.toBe('notFound');
    for (const path of ['/en/admin/requests/abc', '/ms/admin/colors', '/en/admin/settings/'])
      expect(pageAt(path).page, path).toBe('admin');
  });

  it('calls anything else not found', () => {
    for (const path of ['/nope', '/en/nope', '/en/admin/nope', '/en/request/x', '/models/x.onnx'])
      expect(pageAt(path).page, path).toBe('notFound');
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
