# Pruebas: rediseño visual (2026-12-25, Windows 11)

## Simuladas (datos ficticios)

| Verificación                                                    | Resultado |
| --------------------------------------------------------------- | --------- |
| `npm run check`                                                 | OK        |
| Unitarias (Vitest)                                              | 211/211   |
| `npm run e2e` (Chromium; accesibilidad, 320 px y CSP incluidos) | 141/141   |
| Capturas de la demo a 390 y 1366 px                             | Revisadas |

**No repetido** tras el rediseño: Firefox, WebKit, Lighthouse, dispositivos reales. Docker lo comprueba CI.

## Bundle

Inicial 390.44 kB; transferencia 103.28 kB.
