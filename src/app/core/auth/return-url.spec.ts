import { safeReturnUrl } from './return-url';

describe('safeReturnUrl', () => {
  it.each(['/admin', '/admin/x?y=1', '/admin#top'])('keeps %s', (url) => {
    expect(safeReturnUrl(url, '/admin')).toBe(url);
  });

  it.each([
    'https://evil.example',
    '//evil.example',
    '/\\evil.example',
    '/admin\\@evil.example',
    '/administrator',
    '/account',
    '/admin/login',
    'javascript:alert(1)',
    null,
  ])('rejects %s', (url) => {
    expect(safeReturnUrl(url, '/admin')).toBe('/admin');
  });
});

describe('safeReturnUrl back to a purchase', () => {
  it('keeps a checkout only for customers', () => {
    const url = '/sorteos/sorteo-de-prueba/comprar';
    expect(safeReturnUrl(url, '/account')).toBe(url);
    expect(safeReturnUrl(url, '/admin')).toBe('/admin');
    expect(safeReturnUrl(`${url}?next=//evil.example`, '/account')).toBe('/account');
  });
});
