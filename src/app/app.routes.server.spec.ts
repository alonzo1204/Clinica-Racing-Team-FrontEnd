import { RenderMode } from '@angular/ssr';
import { PUBLIC_PAGES, serverRoutes } from './app.routes.server';

describe('rendering strategy', () => {
  const route = (path: string) => serverRoutes.find((r) => r.path === path);

  it.each(PUBLIC_PAGES)('renders the public page "%s" on demand with its own status', (path) => {
    expect(route(path)?.renderMode).toBe(RenderMode.Server);
    expect(route(path)).not.toHaveProperty('status');
  });

  it.each(['account', 'account/**', 'admin', 'admin/**'])('renders %s on the client', (path) => {
    expect(route(path)?.renderMode).toBe(RenderMode.Client);
  });

  it('keeps 404 for unknown addresses', () => {
    expect(route('**')).toMatchObject({ status: 404 });
  });
});
