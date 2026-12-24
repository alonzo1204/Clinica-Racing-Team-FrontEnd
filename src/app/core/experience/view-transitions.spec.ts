import { isPrivatePath } from './view-transitions';

describe('view transition privacy', () => {
  it.each(['/admin', '/account', '/admin/forbidden'])('treats %s as private', (path) => {
    expect(isPrivatePath(path)).toBe(true);
  });

  it.each(['/', '/admin/login', '/account/unavailable', '/administracion'])(
    'treats %s as public',
    (path) => expect(isPrivatePath(path)).toBe(false),
  );
});
