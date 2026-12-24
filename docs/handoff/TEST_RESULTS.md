# Pruebas: FE-MP-10 (2026-12-24, Windows 11)

## Simuladas (datos ficticios)

| Verificación                                                      | Resultado                              |
| ----------------------------------------------------------------- | -------------------------------------- |
| `npm run check` (typecheck, lint, formato, unit, contrato, build) | OK                                     |
| Unitarias (Vitest)                                                | 190/190                                |
| `npm run e2e` (Chromium)                                          | 102/103: falló 1 aserción de la prueba |
| `raffles.spec.ts` tras corregirla, 3 repeticiones                 | 15/15                                  |
| `npm run api:generate` (Microsoft OpenJDK 21 portátil)            | OK: `raffles`, 29 modelos              |

La aserción fallida buscaba cifras de disponibilidad con un patrón demasiado amplio.

## Reales contra Railway

| Verificación          | Resultado                 |
| --------------------- | ------------------------- |
| `npm run cloud:check` | **502** en `health/ready` |

Los sorteos **no se han probado contra el backend**. No se ejecutó ningún sorteo.

## Bundle

Inicial 389.57 kB (antes 389.53); transferencia 103.00 kB. Presupuestos sin cambios.

## CI

FE-MP-09 quedó en verde en `ba3cfbc`, tras ignorar un falso positivo de gitleaks y corregir una prueba de admin inestable.
