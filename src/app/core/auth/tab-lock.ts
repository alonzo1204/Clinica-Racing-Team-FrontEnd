/**
 * Serialises cookie-changing calls across tabs. The backend rotates refresh tokens and treats
 * a reused one as theft (it revokes the whole session family), so two tabs must never refresh
 * with the same cookie. Without Web Locks the call simply runs.
 */
export function withTabLock<T>(name: string, task: () => Promise<T>): Promise<T> {
  const locks = typeof navigator === 'undefined' ? undefined : navigator.locks;
  return locks ? (locks.request(name, task) as Promise<T>) : task();
}
