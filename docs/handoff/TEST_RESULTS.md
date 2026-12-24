# Pruebas: FE-MP-01 (2026-12-24, Windows 11, Node 24.19.0, npm 11.17.0)

| Verificación                                   | Resultado                                                       |
| ---------------------------------------------- | --------------------------------------------------------------- |
| `npm run typecheck`                            | OK                                                              |
| `npm run lint`                                 | OK                                                              |
| `npm run format:check`                         | OK                                                              |
| `npm test`                                     | 11/11 (2 archivos)                                              |
| `npm run api:validate`                         | OpenAPI 3.1.0 válido, 208 rutas, 0 avisos                       |
| `npm run build`                                | OK, inicial 273.29 kB (74.64 kB transferidos), 1 ruta prerender |
| `npm run e2e` (Chromium)                       | 7/7                                                             |
| `npm audit`                                    | 0 vulnerabilidades                                              |
| `npm run api:generate` (JRE 21 temporal)       | OK; el cliente compila con `tsc`                                |
| gitleaks 8.30.1 (árbol de trabajo e historial) | Sin hallazgos                                                   |
| `npm ci --dry-run`                             | OK                                                              |

No ejecutado: workflow de GitHub Actions, `npm ci` limpio, build en Linux, medición de LCP/INP/CLS, auditoría de accesibilidad.
