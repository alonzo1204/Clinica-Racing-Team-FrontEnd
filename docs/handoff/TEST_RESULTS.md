# Pruebas: FE-MP-08 (2026-12-24, Windows 11)

## Simuladas (datos ficticios)

| Verificación                                                      | Resultado                                        |
| ----------------------------------------------------------------- | ------------------------------------------------ |
| `npm run check` (typecheck, lint, formato, unit, contrato, build) | OK                                               |
| Unitarias (Vitest)                                                | 183/183                                          |
| E2E con respuestas simuladas (Chromium)                           | 92/92 (8 de administración)                      |
| `npm run api:generate` (Microsoft OpenJDK 21 portátil)            | OK: `admin-content` y `admin-catalog`            |
| Capturas del panel (360 y 1366)                                   | Revisadas banner (formulario) y multimedia móvil |

## Reales contra Railway

| Verificación          | Resultado                                   |
| --------------------- | ------------------------------------------- |
| `npm run cloud:check` | **502** en `health/ready`; no pide más nada |

No se ejecutó ninguna mutación real ni hay backend local: **el panel no se ha probado contra el backend**.

## Bundle

| Sin comprimir                | FE-MP-07  | FE-MP-08   |
| ---------------------------- | --------- | ---------- |
| Inicial                      | 385.48 kB | 389.36 kB  |
| Transferencia estimada       | 102.22 kB | 103.00 kB  |
| `resource-editor` (diferido) | —         | unos 38 kB |

Presupuestos sin cambios (aviso 400 kB, error 500 kB).

No ejecutado: gitleaks en local, Firefox/Safari, dispositivos reales, auditoría de accesibilidad, lector de pantalla.
