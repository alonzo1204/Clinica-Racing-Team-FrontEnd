/**
 * Development proxy: the browser only talks to its own origin and `/api` is forwarded to
 * CRT_API_ORIGIN (the same variable server rendering uses), or to a local backend.
 *
 * `changeOrigin` rewrites `Host`, which a hosted backend needs to route the request. `Origin`,
 * cookies and `Set-Cookie` pass through untouched, and TLS certificates are verified.
 */
const target = process.env.CRT_API_ORIGIN || 'http://127.0.0.1:3000';

export default {
  '/api': { target, changeOrigin: true, secure: true },
};
