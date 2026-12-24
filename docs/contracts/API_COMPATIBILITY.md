# Compatibilidad con el backend

| Dato              | Valor                                                                                                           |
| ----------------- | --------------------------------------------------------------------------------------------------------------- |
| Commit consultado | `70144c475a55d10e6a302ae6f30d310c0303596c` (`main`, FE-MP-05)                                                   |
| OpenAPI / API     | 3.1.0 / 0.1.0                                                                                                   |
| Base path         | `/api/v1`                                                                                                       |
| Tamaño            | 221 rutas                                                                                                       |
| SHA-256           | En `contract.lock.json`                                                                                         |
| Snapshot          | `openapi.json` (copia exacta) + `contract.lock.json`                                                            |
| Estado            | Válido y genera cliente que compila. Autenticación, contenido y catálogo, **sin probar contra el backend real** |

## Esquemas de seguridad

| Esquema           | Tipo                                 |
| ----------------- | ------------------------------------ |
| `adminJWT`        | Bearer                               |
| `customerJWT`     | Bearer, audiencia `crt-customer`     |
| `refreshCookie`   | Cookie `__Host-crt-refresh`          |
| `customerRefresh` | Cookie `__Host-crt-customer-refresh` |
| `guestSession`    | `Authorization: Guest <token>`       |
| `purchaseGrant`   | `Authorization: Purchase <grant>`    |

En FE-MP-05 se adoptó `70144c4`: añade `/health/automation` y campos administrativos de finanzas. Nada de lo consumido cambia.

## Consumido

`/health/ready`, `/{admin,customer}/auth/{login,refresh,logout}`, `/admin/auth/me`, `/customer/profile`. Contenido público: `/public/{home,settings,promotions}`, `/public/services[/{slug}]`, `/public/gallery[/{slug}]`, `/public/cms/{key}` y `/public/media/{id}/{variant}` (URL de imagen). Catálogo: `/public/products`, `/public/products/{slug}`, `/public/products/{slug}/related`, `/public/products/brands` y `/public/products/categories`. El filtro de generación incluye además `logout-all`, sin uso. Los filtros por dominio están en `scripts/openapi/generate.mjs`.

## Catálogo: soporte del contrato

| Capacidad                                 | Soporte                                                                                                          |
| ----------------------------------------- | ---------------------------------------------------------------------------------------------------------------- |
| Filtros                                   | `q`, `categoryId`, `brandId`, `availability`, `minPrice`/`maxPrice`, un `attribute`+`value` (requiere categoría) |
| Orden                                     | recientes, nombre, precio ascendente y descendente                                                               |
| Paginación                                | `page`/`pageSize`, **sin total**                                                                                 |
| Precio                                    | `CONSULT` sin precio; `effectivePrice` para promociones                                                          |
| Filtro por compatibilidad de moto         | No existe                                                                                                        |
| Categoría padre                           | El filtro es exacto: no incluye subcategorías                                                                    |
| Garantías, reseñas, información adicional | No existen                                                                                                       |

Precio y orden por precio usan la moneda `APP_CURRENCY` del backend. El `whatsappUrl` del producto no se usa: no incluye la marca ni la consulta de reposición; el mensaje se arma en el frontend con el número publicado.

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

## Contenido público: observado en el backend

- No existe un recurso "proyectos": son las entradas de galería.
- `ABOUT_US` es una sección genérica (texto, puntos, imágenes); no hay campos de historia, misión, equipo ni instalaciones.
- `/public/home` trae solo servicios y galería marcados como destacados.
- Un CTA HTTPS solo se publica si su origen está en `CMS_HTTPS_ORIGINS`.
- **Imágenes con `Cache-Control: no-store`** y contadas en el límite global (100 cada 15 min por IP en `.env.example`): una galería puede agotarlo. Debe resolverse en el backend o el proxy antes de producción.
- Los anchos de las variantes (320, 800, 1600) son los predeterminados del backend; el contrato no los publica.

## Actualizar

1. `git show <sha>:openapi.json > docs/contracts/openapi.json` desde un clon del backend.
2. Actualizar `contract.lock.json` (commit, sha256) y este documento.
3. `npm run api:validate && npm run api:generate && npm run check`.
