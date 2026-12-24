# Pruebas: FE-MP-07 (2026-12-24, Windows 11)

## Simuladas (datos ficticios)

| Verificación                                                      | Resultado                                   |
| ----------------------------------------------------------------- | ------------------------------------------- |
| `npm run check` (typecheck, lint, formato, unit, contrato, build) | OK                                          |
| Unitarias (Vitest)                                                | 166/166                                     |
| E2E con respuestas simuladas (Chromium)                           | 84/84                                       |
| `npm run api:generate` (Temurin 21 portátil)                      | OK, cliente `search` con 4 modelos          |
| Capturas de panel, resultados y promociones (375, 768, 1366)      | Revisadas; corregidos cabecera y formulario |

## Reales contra Railway (solo GET)

| Verificación          | Resultado                                   |
| --------------------- | ------------------------------------------- |
| `npm run cloud:check` | **502** en `health/ready`; no pide más nada |

## Bundle

| Sin comprimir             | FE-MP-06  | FE-MP-07  |
| ------------------------- | --------- | --------- |
| Inicial                   | 382.98 kB | 385.48 kB |
| Transferencia estimada    | 101.46 kB | 102.22 kB |
| `public-layout`           | 10.80 kB  | 13.76 kB  |
| `search-panel` (diferido) | —         | 9.58 kB   |
| `search`                  | —         | 6.88 kB   |
| `promotions`              | —         | 4.57 kB   |

Presupuestos sin cambios (aviso 400 kB, error 500 kB).

No ejecutado: datos reales, autenticación real, `e2e:integration`, pruebas de carga, gitleaks en local, Firefox/Safari, dispositivos reales, auditoría de accesibilidad, lector de pantalla, LCP/INP/CLS.
