# Compatibilidad con el backend

| Dato              | Valor                                                                                                  |
| ----------------- | ------------------------------------------------------------------------------------------------------ |
| Commit consultado | `66690e8c0f6dfaf2dcc178cae567517eb75f4cab` (`main`, reverificado en FE-MP-02)                          |
| OpenAPI / API     | 3.1.0 / 0.1.0                                                                                          |
| Base path         | `/api/v1`                                                                                              |
| Tamaño            | 208 rutas, 262 operaciones, 111 schemas                                                                |
| SHA-256           | En `contract.lock.json`                                                                                |
| Snapshot          | `openapi.json` (copia exacta) + `contract.lock.json`                                                   |
| Estado            | Válido y genera cliente que compila. Autenticación implementada, **sin probar contra el backend real** |

## Esquemas de seguridad

| Esquema           | Tipo                                 |
| ----------------- | ------------------------------------ |
| `adminJWT`        | Bearer                               |
| `customerJWT`     | Bearer, audiencia `crt-customer`     |
| `refreshCookie`   | Cookie `__Host-crt-refresh`          |
| `customerRefresh` | Cookie `__Host-crt-customer-refresh` |
| `guestSession`    | `Authorization: Guest <token>`       |
| `purchaseGrant`   | `Authorization: Purchase <grant>`    |

Sin cambios de contrato entre FE-MP-01 y FE-MP-02: mismo commit, hash, rutas, operaciones y schemas.

## Consumido

`/health/ready`, `/{admin,customer}/auth/{login,refresh,logout}`, `/admin/auth/me`, `/customer/profile`. El filtro de generación incluye además `logout-all` y `health`/`live`, sin uso.

## Observado en el código del backend (`66690e8`)

- Cookies `__Host-crt-refresh` y `__Host-crt-customer-refresh`: `Secure`, `HttpOnly`, `SameSite=Strict`, `Path=/`, con `Expires`. El navegador envía ambas a toda la API salvo que la petición omita credenciales.
- Toda mutación bajo `/admin` y `/customer` exige `Origin` permitido y `X-CRT-CSRF: 1` (403 si no).
- Access token de 5 minutos. Refresh: inactividad 12 h, máximo 7 días.
- **Rotación:** cada refresh invalida el access token anterior. Reutilizar un refresh ya rotado revoca toda la familia.
- Errores: `{ success:false, error:{ code, message }, requestId }`. El frontend nunca muestra `message`.
- CORS por lista (`CORS_ORIGINS`); puerto local 3000, host `127.0.0.1`.
- Límites por IP cada 15 min: login admin 8, login cliente 10, refresh 30, y uno global configurable (100 en `.env.example`).

## Esquemas futuros

`guestSession` (`Authorization: Guest`) y `purchaseGrant` (`Authorization: Purchase`) se implementarán con el checkout (FE-MP-11). El interceptor no sobrescribe un `Authorization` ya presente; esas peticiones deberán fijarlo y añadir `X-CRT-CSRF` si van bajo `/public`.

## Riesgos

1. **Sin `operationId` ni `tags`.** Mitigado filtrando la generación por ruta y con adaptadores en `src/app/api`; los nombres siguen derivados de la ruta.
2. **Tipos laxos** del generador con OpenAPI 3.1 (`string | null`, `any`): los adaptadores validan y estrechan.
3. **Límite global por IP** con `trust proxy` desactivado: detrás de un proxy inverso todos los usuarios compartirían el cupo.

## Contrato en camino (no adoptado)

La rama `mp-16/operations-monitoring-recovery` (`c941608`, fuera de `main`) amplía el contrato a 220 rutas, 275 operaciones y 118 schemas.

## Actualizar

1. `git show <sha>:openapi.json > docs/contracts/openapi.json` desde un clon del backend.
2. Actualizar `contract.lock.json` (commit, sha256) y este documento.
3. `npm run api:validate && npm run api:generate && npm run check`.
