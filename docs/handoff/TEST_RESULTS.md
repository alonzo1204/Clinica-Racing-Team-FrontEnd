# Pruebas: FE-MP-15 (2026-12-24, Windows 11)

## Simuladas (datos ficticios)

| Verificación                                                      | Resultado |
| ----------------------------------------------------------------- | --------- |
| `npm run check` (typecheck, lint, formato, unit, contrato, build) | OK        |
| Unitarias (Vitest)                                                | 206/206   |
| `npm run e2e` (Chromium, suite completa)                          | 131/131   |

**No cubierto**: ejecución real de procesos, concurrencia, idempotencia, correo, SMS, Telegram y permisos contra el backend.

## Reales contra Railway

`npm run cloud:check`: **502** (inicio de la ejecución).

## Bundle

Inicial 390.30 kB; transferencia 103.19 kB. Presupuestos sin cambios.
