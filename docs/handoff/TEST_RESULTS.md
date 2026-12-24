# Pruebas: FE-MP-11 (2026-12-24, Windows 11)

## Simuladas (datos ficticios)

| Verificación                                                      | Resultado |
| ----------------------------------------------------------------- | --------- |
| `npm run check` (typecheck, lint, formato, unit, contrato, build) | OK        |
| Unitarias (Vitest)                                                | 193/193   |
| `npm run e2e` (Chromium)                                          | 111/111   |
| Compra, sorteos, cuenta y admin, `CI=1`, 3 repeticiones           | 81/81     |

Cubierto: invitado y cliente, verificación de propiedad, respuesta perdida y 429 posterior, doble clic, conflicto, archivo inválido, revisión, rechazo, confirmación, sorteo cerrado y privacidad.

**No cubierto**: CSRF y permisos reales, idempotencia del backend, caducidad de reservas y emisión de boletos.

## Reales contra Railway

| Verificación          | Resultado                 |
| --------------------- | ------------------------- |
| `npm run cloud:check` | **502** en `health/ready` |

No se creó ninguna compra ni pago real.

## Bundle

Inicial 389.50 kB; transferencia 103.05 kB. Presupuestos sin cambios.
