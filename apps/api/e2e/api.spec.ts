import { expect, test } from '@playwright/test';

test('GET /api/health reports ok', async ({ request }) => {
  const response = await request.get('/api/health');

  expect(response.status()).toBe(200);
  expect(await response.json()).toMatchObject({ ok: true, time: expect.any(String) });
});

test('GET /api/colors returns the palette', async ({ request }) => {
  const response = await request.get('/api/colors');

  expect(response.status()).toBe(200);
  const { colors } = await response.json();
  expect(colors.length).toBeGreaterThan(0); // the migrations add starter colors
  expect(colors[0]).toMatchObject({ id: expect.any(String), name: expect.any(String) });
});

test('unknown API path returns 404', async ({ request }) => {
  const response = await request.get('/api/does-not-exist');

  expect(response.status()).toBe(404);
  expect(await response.json()).toEqual({ error: { code: 'NOT_FOUND' } });
});

test('admin routes need a signed-in admin', async ({ request }) => {
  const response = await request.get('/api/admin/requests');

  expect(response.status()).toBe(401);
  expect(await response.json()).toEqual({ error: { code: 'UNAUTHENTICATED' } });
});

// Rejected before any route runs, so nothing is written.
test('a POST from another origin is refused', async ({ request }) => {
  const response = await request.post('/api/requests', {
    headers: { Origin: 'https://other.example' },
    data: {},
  });

  expect(response.status()).toBe(403);
  expect(await response.json()).toEqual({ error: { code: 'BAD_ORIGIN' } });
});
