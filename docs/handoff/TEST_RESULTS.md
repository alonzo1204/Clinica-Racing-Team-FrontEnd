# Pruebas: FE-MP-05 (2026-12-24, Windows 11, Node 24.19.0)

| Verificación                                                      | Resultado                                                              |
| ----------------------------------------------------------------- | ---------------------------------------------------------------------- |
| `npm run check` (typecheck, lint, formato, unit, contrato, build) | OK                                                                     |
| Unitarias (Vitest)                                                | 136/136                                                                |
| E2E con **respuestas simuladas** (Chromium)                       | 67/67                                                                  |
| `npm run api:generate` (Temurin 21 portátil)                      | OK, 14 + 34 + 23 modelos                                               |
| Capturas de listado y detalle (360, 768 y escritorio)             | Revisadas; 1 defecto corregido (la barra de consulta tapaba el nombre) |

| Bundle inicial | FE-MP-04  | FE-MP-05  |
| -------------- | --------- | --------- |
| Sin comprimir  | 390.73 kB | 382.94 kB |
| Transferencia  | 102.25 kB | 101.49 kB |

Chunks diferidos nuevos: `products` 12.08 kB, `product-detail` 12.80 kB (sin contar los compartidos). Aviso 400 kB y error 500 kB sin cambios.

No ejecutado: integración real (backend apagado, puerto 3000), `e2e:integration`, gitleaks en local (lo corre el CI), Firefox/Safari, dispositivos reales, auditoría de accesibilidad, lector de pantalla, métricas LCP/INP/CLS. No se revisaron las capturas de escritorio/tablet del inicio en esta etapa.
