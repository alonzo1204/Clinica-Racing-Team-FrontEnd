# Pruebas: FE-MP-04 (2026-12-24, Windows 11, Node 24.19.0)

| Verificación                                                      | Resultado                        |
| ----------------------------------------------------------------- | -------------------------------- |
| `npm run check` (typecheck, lint, formato, unit, contrato, build) | OK                               |
| Unitarias (Vitest)                                                | 119/119 (13 archivos)            |
| E2E con **respuestas simuladas** (Chromium)                       | 49/49                            |
| `npm run api:generate` (Temurin 21 portátil)                      | OK, 48 modelos                   |
| Capturas del inicio (360, 768 y 1366 px)                          | Revisadas; 2 defectos corregidos |

| Bundle inicial | FE-MP-03  | FE-MP-04  |
| -------------- | --------- | --------- |
| Sin comprimir  | 373.35 kB | 390.73 kB |
| Transferencia  | 98.61 kB  | 102.25 kB |

Aviso 400 kB y error 500 kB sin cambios.

No ejecutado: integración real con backend (no había servidor en el puerto 3000), `e2e:integration`, gitleaks en local (lo corre el CI), Firefox/Safari, dispositivos reales, auditoría de accesibilidad, lector de pantalla, métricas LCP/INP/CLS. Las capturas de las demás páginas no se revisaron.
