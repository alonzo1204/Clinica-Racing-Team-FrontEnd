# Pruebas: FE-MP-09 (2026-12-24, Windows 11)

## Simuladas (datos ficticios)

| Verificación                                                      | Resultado                       |
| ----------------------------------------------------------------- | ------------------------------- |
| `npm run check` (typecheck, lint, formato, unit, contrato, build) | OK                              |
| Unitarias (Vitest)                                                | 186/186                         |
| `npm run e2e` (Chromium)                                          | 97/98: falló 1 prueba de cuenta |
| `account.spec.ts` tras corregir la prueba, 3 repeticiones         | 18/18                           |
| `npm run api:generate` (Microsoft OpenJDK 21 portátil)            | OK                              |

El fallo era de la prueba (escribía antes de que cargara `/account/registro`).

## Reales contra Railway

| Verificación          | Resultado                 |
| --------------------- | ------------------------- |
| `npm run cloud:check` | **502** en `health/ready` |

Sin backend real: registro, envío de códigos, SMS, cookies y revocación **no están probados**.

## CI

El primer CI de FE-MP-09 (`cf5a3fb`) falló en `secrets`: falso positivo de gitleaks sobre una contraseña inventada de `e2e/account.spec.ts`. Se ignora solo esa huella en `.gitleaksignore`. Análisis local con gitleaks 8.30.1: sin hallazgos.

## Bundle

Inicial 389.53 kB (antes 389.36); transferencia 102.99 kB. Presupuestos sin cambios.
