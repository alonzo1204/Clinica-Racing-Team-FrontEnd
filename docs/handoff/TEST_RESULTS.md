# Pruebas: FE-MP-03 (2026-12-24, Windows 11, Node 24.19.0)

| Verificación                                                                          | Resultado                    |
| ------------------------------------------------------------------------------------- | ---------------------------- |
| `npm run check` (typecheck, lint, formato, unit, contrato, build)                     | OK                           |
| Unitarias (Vitest)                                                                    | 93/93 (9 archivos)           |
| E2E con **respuestas simuladas** (Chromium)                                           | 23/23                        |
| `npm audit`                                                                           | 0 vulnerabilidades           |
| Contraste de tokens (cálculo WCAG)                                                    | Cumple AA; ver DESIGN_SYSTEM |
| Revisión visual con capturas (showcase, login, admin móvil, fotogramas del encendido) | Sin defectos pendientes      |

| Bundle inicial | FE-MP-02  | FE-MP-03  |
| -------------- | --------- | --------- |
| Sin comprimir  | 352.99 kB | 373.35 kB |
| Transferencia  | 93.31 kB  | 98.61 kB  |

Aviso 400 kB y error 500 kB sin cambios. Fuera del bundle: fuentes 93 kB (3 archivos WOFF2).

No ejecutado: integración real con backend, gitleaks en local (lo corre el CI), `api:generate` (contrato sin cambios), Firefox/Safari, dispositivos reales, escucha del audio, auditoría automática de accesibilidad, lector de pantalla, métricas LCP/INP/CLS.
