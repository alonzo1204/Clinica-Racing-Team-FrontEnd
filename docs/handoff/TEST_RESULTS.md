# Pruebas: FE-MP-06 (2026-12-24, Windows 11)

## Simuladas (datos ficticios)

| Verificación                                                      | Resultado                            |
| ----------------------------------------------------------------- | ------------------------------------ |
| `npm run check` (typecheck, lint, formato, unit, contrato, build) | OK                                   |
| Unitarias (Vitest)                                                | 147/147                              |
| E2E con respuestas simuladas (Chromium)                           | 78/78                                |
| `npm run api:generate` (Temurin 21 portátil)                      | OK, 14 + 36 + 23 + 25 modelos        |
| Capturas de listado y detalle (360, 768, 1366)                    | Revisadas; corregidos foto y filtros |

## Reales contra Railway (solo GET)

| Verificación                                    | Resultado                                               |
| ----------------------------------------------- | ------------------------------------------------------- |
| `health/ready`, `health/live`, contenido, motos | **502** `Application failed to respond`                 |
| `npm run cloud:check`                           | Falla en `health/ready` (502); no pide nada más         |
| Proxy de desarrollo → Railway                   | Reenvía con TLS; devuelve el 502 de Railway             |
| SSR de producción → Railway                     | `/` 200; `/motocicletas`, `/productos` y un detalle 503 |

## Bundle

| Chunk (sin comprimir)  | FE-MP-05  | FE-MP-06  |
| ---------------------- | --------- | --------- |
| Inicial                | 382.94 kB | 382.98 kB |
| Transferencia estimada | 101.59 kB | 101.46 kB |
| `home`                 | 12.43 kB  | 11.40 kB  |
| `public-layout`        | 7.26 kB   | 10.80 kB  |
| `products`             | 12.08 kB  | 10.59 kB  |
| `product-detail`       | 12.80 kB  | 9.50 kB   |
| `motorcycles`          | —         | 13.37 kB  |
| `motorcycle-detail`    | —         | 8.03 kB   |

Ambas columnas medidas en esta sesión (sin contar chunks compartidos). `public-layout` crece porque ahora lleva los estilos comunes de listados y detalles. Presupuestos sin cambios.

No ejecutado: datos reales, autenticación real, `e2e:integration`, pruebas de carga, gitleaks en local (lo corre el CI), Firefox/Safari, dispositivos reales, auditoría de accesibilidad, lector de pantalla, LCP/INP/CLS.
