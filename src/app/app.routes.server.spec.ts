import { RenderMode } from '@angular/ssr';
import { serverRoutes } from './app.routes.server';

describe('rendering strategy', () => {
  const modeOf = (path: string) => serverRoutes.find((r) => r.path === path)?.renderMode;

  it('prerenders the public home', () => {
    expect(modeOf('')).toBe(RenderMode.Prerender);
  });

  it.each(['account', 'account/**', 'admin', 'admin/**'])('renders %s on the client', (path) => {
    expect(modeOf(path)).toBe(RenderMode.Client);
  });
});
