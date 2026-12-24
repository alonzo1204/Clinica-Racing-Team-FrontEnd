/** Server only configuration. Values come from the environment, never from request headers. */
export function originFrom(value: string | undefined): string | null {
  if (!value) return null;
  try {
    const url = new URL(value);
    const web = url.protocol === 'https:' || url.protocol === 'http:';
    return web && !url.username && !url.password ? url.origin : null;
  } catch {
    return null;
  }
}
