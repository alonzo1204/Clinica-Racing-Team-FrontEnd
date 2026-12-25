# Pruebas: FE-MP-17 (2026-12-24, Windows 11)

## Simuladas (datos ficticios)

| Verificación                                                                  | Resultado          |
| ----------------------------------------------------------------------------- | ------------------ |
| `npm run check`                                                               | OK                 |
| Unitarias (Vitest)                                                            | 211/211            |
| `npm run e2e` (Chromium; incluye servidor de producción, CSP y accesibilidad) | 141/141            |
| `npm audit`                                                                   | 0 vulnerabilidades |
| gitleaks                                                                      | Sin hallazgos      |

Firefox, WebKit y Lighthouse: medidos en [FE-MP-16](../audit/UX_ACCESSIBILITY_AUDIT.md), no repetidos.

CI #24 (`23b18ea`): correcto, incluida la construcción y el arranque de la imagen. CI #23 falló en una prueba E2E que no esperaba el cierre de un diálogo; corregida y confirmada.

**No ejecutado**: Docker en local, despliegue, backend real.

## Reales contra Railway

**404** «Application not found».

## Bundle

Inicial 390.30 kB; transferencia 103.21 kB.
