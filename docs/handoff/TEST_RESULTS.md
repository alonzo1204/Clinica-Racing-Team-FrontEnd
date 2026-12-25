# Pruebas: FE-MP-12 (2026-12-24, Windows 11)

## Simuladas (datos ficticios)

| Verificación                                                      | Resultado |
| ----------------------------------------------------------------- | --------- |
| `npm run check` (typecheck, lint, formato, unit, contrato, build) | OK        |
| Unitarias (Vitest)                                                | 198/198   |
| `npm run e2e` (Chromium)                                          | 116/116   |

**No cubierto**: propiedad real de recursos, OTP, límites, entrega de avisos y emisión en el backend.

## Reales contra Railway

`npm run cloud:check`: **502** en `health/ready`. Nada más se pidió.

## Bundle

Inicial 389.50 kB; transferencia 103.02 kB. Presupuestos sin cambios.
