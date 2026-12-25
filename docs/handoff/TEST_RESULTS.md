# Pruebas: FE-MP-13 (2026-12-24, Windows 11)

## Simuladas (datos ficticios)

| Verificación                                                      | Resultado                                        |
| ----------------------------------------------------------------- | ------------------------------------------------ |
| `npm run check` (typecheck, lint, formato, unit, contrato, build) | OK                                               |
| Unitarias (Vitest)                                                | 201/201                                          |
| `npm run e2e` (Chromium)                                          | 121/122; el fallo (4 px de desborde) se corrigió |
| `admin-raffles` tras la corrección                                | 6/6                                              |

**No cubierto**: permisos y transiciones reales, sorteo, cierre, resultado externo y CSV contra el backend. No se ejecutó ningún sorteo real.

## Reales contra Railway

`npm run cloud:check`: **502** (inicio de la ejecución).

## Bundle

Inicial 389.52 kB; transferencia 103.08 kB. Presupuestos sin cambios.

## CI

FE-MP-12 (#17, `896add4`): verde.
