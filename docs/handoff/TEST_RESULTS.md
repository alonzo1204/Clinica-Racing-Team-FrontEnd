# Pruebas: FE-MP-02 (2026-12-24, Windows 11, Node 24.19.0)

| Verificación                                                      | Resultado                                                      |
| ----------------------------------------------------------------- | -------------------------------------------------------------- |
| `npm run api:generate` (JRE 21 temporal)                          | OK, 14 modelos; segunda ejecución sin diferencias              |
| `npm run check` (typecheck, lint, formato, unit, contrato, build) | OK                                                             |
| Unitarias (Vitest)                                                | 69/69 (5 archivos)                                             |
| Build production                                                  | Inicial 352.99 kB (93.31 kB transferidos), sin avisos          |
| E2E con **respuestas simuladas** (Chromium)                       | 16/16                                                          |
| **Integración real** (`npm run e2e:integration`)                  | **No ejecutada**: 2 pruebas omitidas por falta de credenciales |
| `npm audit`                                                       | 0 vulnerabilidades                                             |
| gitleaks 8.30.1                                                   | Sin hallazgos                                                  |
| `npm ci --dry-run`                                                | OK                                                             |

El gateway de E2E imita Origin, CSRF, cookies y rotación según el código del backend. Demuestra que Chromium acepta las cookies `__Host-` `Secure` en `http://localhost`; no demuestra compatibilidad con el backend.

No ejecutado: CI remoto de estos cambios, build en Linux, Firefox/Safari, auditoría automática de accesibilidad, métricas de rendimiento.
