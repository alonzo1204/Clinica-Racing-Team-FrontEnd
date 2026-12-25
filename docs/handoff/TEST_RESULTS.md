# Pruebas: FE-MP-14 (2026-12-24, Windows 11)

## Simuladas (datos ficticios)

| Verificación                                                      | Resultado                                      |
| ----------------------------------------------------------------- | ---------------------------------------------- |
| `npm run check` (typecheck, lint, formato, unit, contrato, build) | OK                                             |
| Unitarias (Vitest)                                                | 204/204                                        |
| `npm run e2e` (Chromium)                                          | 125/126; el fallo era un selector de la prueba |
| `admin-finance` tras corregirla                                   | 4/4                                            |

**No cubierto**: permisos, concurrencia, conciliación, emisión, comprobantes reales y límites contra el backend. No se aprobó ningún pago real.

## Reales contra Railway

`npm run cloud:check`: **502** (inicio de la ejecución).

## Bundle

Inicial 390.00 kB; transferencia 103.12 kB. Presupuestos sin cambios.
