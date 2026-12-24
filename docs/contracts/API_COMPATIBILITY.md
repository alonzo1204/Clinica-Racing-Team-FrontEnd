# Compatibilidad con el backend

| Dato              | Valor                                                                    |
| ----------------- | ------------------------------------------------------------------------ |
| Commit consultado | `66690e8c0f6dfaf2dcc178cae567517eb75f4cab` (`main`, 2026-12-24)          |
| OpenAPI / API     | 3.1.0 / 0.1.0                                                            |
| Base path         | `/api/v1`                                                                |
| Tamaño            | 208 rutas, 262 operaciones, 111 schemas                                  |
| Snapshot          | `openapi.json` (copia exacta) + `contract.lock.json`                     |
| Estado            | Válido y genera cliente que compila. **Sin integraciones implementadas** |

## Esquemas de seguridad

| Esquema           | Tipo                                 |
| ----------------- | ------------------------------------ |
| `adminJWT`        | Bearer                               |
| `customerJWT`     | Bearer, audiencia `crt-customer`     |
| `refreshCookie`   | Cookie `__Host-crt-refresh`          |
| `customerRefresh` | Cookie `__Host-crt-customer-refresh` |
| `guestSession`    | `Authorization: Guest <token>`       |
| `purchaseGrant`   | `Authorization: Purchase <grant>`    |

## Observado en el código del backend (para FE-MP-02)

- Refresco con cookie `SameSite=Strict` y cabecera `X-CRT-CSRF: 1`; se valida Origin.
- CORS por lista (`CORS_ORIGINS`, local `http://localhost:4200`); puerto local 3000.

## Riesgos

1. **Ninguna operación tiene `operationId` ni `tags`.** El cliente sale como un único `DefaultService` con nombres derivados de la ruta: poco legible, sensible a cambios de ruta y sin tree-shaking por dominio. Recomendado corregirlo en el backend antes de FE-MP-02.
2. El backend tenía cambios locales sin commit al consultarlo; no están en este snapshot.

## Contrato en camino (no adoptado)

La rama local del backend `mp-16/operations-monitoring-recovery` (`c941608`, aún fuera de `main`) amplía el contrato a 220 rutas, 275 operaciones y 118 schemas, también sin `operationId` ni `tags`. Actualizar el snapshot cuando llegue a `main`.

## Actualizar

1. `git show <sha>:openapi.json > docs/contracts/openapi.json` desde un clon del backend.
2. Actualizar `contract.lock.json` (commit, sha256) y este documento.
3. `npm run api:validate && npm run api:generate && npx tsc -p tsconfig.api.json`.
