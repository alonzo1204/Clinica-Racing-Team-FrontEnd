# Pruebas: FE-MP-16 (2026-12-24, Windows 11)

## Simuladas (datos ficticios)

| Verificación                                                      | Resultado                                           |
| ----------------------------------------------------------------- | --------------------------------------------------- |
| `npm run check` (typecheck, lint, formato, unit, contrato, build) | OK                                                  |
| Unitarias (Vitest)                                                | 207/207                                             |
| `npm run e2e` (Chromium)                                          | 135/135                                             |
| Firefox (suite completa)                                          | Correcta; un `timeout` aislado, correcto al repetir |
| WebKit (páginas públicas, movimiento reducido)                    | 61/61; flujos con sesión no verificables            |
| `npm audit`                                                       | 0 vulnerabilidades                                  |
| gitleaks 8.30.1 (historial, cambios, `dist`)                      | Sin hallazgos                                       |
| Lighthouse (laboratorio)                                          | Ver [rendimiento](../audit/PERFORMANCE_AUDIT.md)    |

**No cubierto**: backend real, dispositivos reales, lector de pantalla.

## Reales contra Railway

`npm run cloud:check`: **404** «Application not found».

## Bundle

Inicial 390.30 kB; transferencia 103.21 kB. Presupuestos sin cambios.
