# Compatibilidad con el backend

| Dato              | Valor                                                                                     |
| ----------------- | ----------------------------------------------------------------------------------------- |
| Commit consultado | `70144c475a55d10e6a302ae6f30d310c0303596c` (`main`, sin cambios en FE-MP-07)              |
| OpenAPI / API     | 3.1.0 / 0.1.0                                                                             |
| Base path         | `/api/v1`                                                                                 |
| Tamaño            | 221 rutas                                                                                 |
| SHA-256           | En `contract.lock.json`                                                                   |
| Snapshot          | `openapi.json` (copia exacta) + `contract.lock.json`                                      |
| Estado            | Válido y genera cliente que compila. Sin probar contra datos reales: Railway responde 502 |

## Backend en Railway

`https://clinica-racing-team-backend-production.up.railway.app/api/v1`. Comprobado el 2026-12-24 (solo GET):

| Petición                                                                        | Resultado |
| ------------------------------------------------------------------------------- | --------- |
| `/health/ready`, `/health/live`, `/public/settings`, `/public/motorcycles`, `/` | 502       |

Cuerpo: `Application failed to respond`, cabecera `x-railway-fallback: true`: el borde de Railway no obtiene respuesta del contenedor. **La versión desplegada no se puede verificar** y no se asume igual a `main`. Sin datos, tampoco se verificaron caché de imágenes, 429, cookies ni CORS.

Revisar en el proyecto de Railway: logs de arranque (`Startup failed. Check environment configuration.` o `PostgreSQL or HTTP initialization failed`), variables y base de datos, y que el puerto público coincida con `PORT`. La imagen ya fija `HOST=0.0.0.0`.

Riesgos a confirmar cuando responda (leídos del código de `70144c4`):

- En producción `CORS_ORIGINS` solo admite HTTPS: desde `http://localhost` el ingreso dará 403. No se falsifica `Origin`.
- Imágenes públicas con `Cache-Control: no-store` y contadas en el límite global.
- El backend ya permite `TRUST_PROXY_HOPS` y `CLIENT_IP_SOURCE=x-real-ip`. Con un proxy del frontend delante de Railway, hay que verificar qué IP ve el límite.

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

`/health/ready`, `/{admin,customer}/auth/{login,refresh,logout}`, `/admin/auth/me`, `/customer/profile`. Contenido público: `/public/{home,settings,promotions}`, `/public/services[/{slug}]`, `/public/gallery[/{slug}]`, `/public/cms/{key}` y `/public/media/{id}/{variant}` (URL de imagen). Catálogo: `/public/products`, `/public/products/{slug}`, `/public/products/{slug}/related`, `/public/products/brands` y `/public/products/categories`. Motocicletas: `/public/motorcycles`, `/public/motorcycles/{slug}`, `/public/motorcycles/{slug}/related`, `/public/motorcycles/{brands,models,segments}` y `/public/banners` (placement `MOTORCYCLES`). El filtro de generación incluye además `logout-all`, sin uso. Los filtros por dominio están en `scripts/openapi/generate.mjs`.

FE-MP-07 añade `/public/search`, `/public/promotions` paginado y `/public/banners` (placement `PRODUCTS`).

## Búsqueda y promociones: soporte del contrato

| Capacidad       | Soporte                                                                                                           |
| --------------- | ----------------------------------------------------------------------------------------------------------------- |
| Búsqueda global | `q` (2 a 80), `page`, `pageSize`; ordenada por relevancia, **sin total** ni filtro por dominio                    |
| Dominios        | producto, motocicleta, servicio, categoría, marca y modelo. No: promociones ni sorteos                            |
| Cada resultado  | título, slug, código; precio, ahorro, campaña, disponibilidad e imagen solo en productos y motos; sin descripción |
| Sugerencias     | Solo marcas y modelos; sin uso                                                                                    |
| Promociones     | nombre, descripción, fechas, tipo, valor y moneda. Sin slug, imagen ni elementos asociados                        |
| Vigencia        | El backend solo lista campañas publicadas, en fecha y aplicadas a algo visible                                    |
| Banners         | Sin ubicación para promociones; el backend oculta el banner de una campaña no vigente                             |

Leído del código de `70144c4`: una búsqueda sin resultados se registra como demanda solo si todas sus palabras están en un vocabulario fijo. El límite global por IP también cuenta el autocompletado.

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

## Motocicletas: soporte del contrato

| Capacidad         | Soporte                                                                                                                    |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------- |
| Filtros usados    | `q`, `brandId`, `modelId`, `segment`, `condition`, `availability`, año, cilindrada, kilometraje y precio (mínimo y máximo) |
| Sin uso           | `featured` (el inicio usa `/public/home`), `currency`                                                                      |
| Orden             | recientes; precio, año y kilometraje en ambos sentidos                                                                     |
| Paginación        | `page`/`pageSize`, **sin total**                                                                                           |
| Disponibilidad    | `AVAILABLE`, `SOLD`, `UNAVAILABLE`; sin cantidades                                                                         |
| Relacionados      | Tarjetas compactas sin marca, año, condición ni kilometraje                                                                |
| Kilometraje       | El contrato no declara la unidad; se muestra en km                                                                         |
| Visor 360°, video | No existen                                                                                                                 |

El `whatsappUrl` de la API no se usa; el mensaje se arma con el número publicado.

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

## Administración: recurso, operación y permiso

Prefijo `/admin`. L = listar y ver; C = crear y editar; P = publicar y despublicar; A = archivar (borrado lógico).

| Recurso                                     | Operaciones                       | Leer                              | Gestionar                  | Filtros                                       |
| ------------------------------------------- | --------------------------------- | --------------------------------- | -------------------------- | --------------------------------------------- |
| `/settings`                                 | ver, editar                       | `business.settings.read`          | `business.settings.manage` | —                                             |
| `/cms`, `/banners`, `/services`, `/gallery` | L C P A                           | `<cms                             | banner                     | service                                       | gallery>.read` | `.manage` | `q`, estado, ubicación (banners) |
| `/media`                                    | listar, subir, archivar           | `media.read`                      | `media.manage`             | **ninguno**                                   |
| `/products`                                 | L C P A                           | `catalog.read` o `catalog.manage` | `catalog.manage`           | `q`, estado, disponibilidad                   |
| `/products/{brands,categories,attributes}`  | L C A                             | igual                             | `catalog.manage`           | `categoryId` (atributos, sin uso en pantalla) |
| `/motorcycles`                              | L C P A                           | `motorcycle.read`                 | `motorcycle.manage`        | `q`, estado, condición, disponibilidad        |
| `/motorcycles/models`                       | L C A (edición: ficha y «activo») | `motorcycle.read`                 | `motorcycle.manage`        | segmento                                      |
| `/promotions`                               | L C P A                           | `promotion.read`                  | `promotion.manage`         | **ninguno**                                   |

Reglas observadas en el backend `70144c4`: se edita con `version` (409 si cambió); se publica solo un borrador y se despublica solo lo publicado; publicar exige imagen principal (`desktop` en banners, `cover` en galería); una promoción tiene exactamente un destino; los errores de datos responden 400 (no hay 422 en el contrato). Listados sin total (máximo 100).

No soportado o sin pantalla: restaurar archivados, acciones masivas, búsqueda y filtros en multimedia, métricas de panel (`/admin/analytics`, FE-MP-15), sinónimos, destacados automáticos y candidatos duplicados.

La subida de archivos usa `HttpClient` directamente: el método generado envía siempre `Content-Type: image/webp`. Límites locales = predeterminados del backend (10 MB, 10000 px, 25 MP).

La web pública muestra lo publicado por sus endpoints `/public`; el panel no duplica datos ni calcula precios. Las fechas se editan en la zona del navegador y se envían en UTC (el contrato no publica `APP_TIMEZONE`).

## Cuenta de cliente (FE-MP-09)

Todas bajo `/customer`. Sin endpoints OAuth ni edición de perfil.

| Operación                         | Sesión | Notas                                    |
| --------------------------------- | ------ | ---------------------------------------- |
| `POST /auth/register`, `/forgot`  | No     | 202 siempre                              |
| `POST /auth/activate`, `/recover` | No     | 401 si el código no vale                 |
| `POST /auth/change-password`      | Sí     | Revoca todas las sesiones                |
| `POST /auth/revoke-all`           | Sí     | Cierra todas las sesiones                |
| `POST /auth/verification/request` | Sí     | `SMS_OTP` solo para propósitos `PHONE_*` |
| `POST /auth/verification/confirm` | Sí     | Los `*_CHANGE` revocan las sesiones      |

## Sorteos públicos (FE-MP-10)

`GET /public/raffles`, `/{slug}`, `/{slug}/prizes`, `/{slug}/terms`, `/{slug}/results`. El listado filtra por `SCHEDULED`, `OPEN`, `PAUSED` y `SALES_CLOSED`. No publica disponibilidad ni modo de asignación.

## Compra de boletos (FE-MP-11)

| Operación                                              | Credencial            |
| ------------------------------------------------------ | --------------------- |
| `GET /public/raffles/{slug}/payment-methods`           | Ninguna               |
| `POST /public/raffles/{slug}/guest-session`            | CSRF                  |
| `POST /public/raffles/{slug}/purchases`                | `Bearer` o `Guest`    |
| `GET /customer/purchases[/{id}]`, `cancel`, `attempts` | `Bearer` o `Guest`    |
| `POST /customer/access/request`, `exchange`            | CSRF                  |
| `GET /customer/purchases/{id}/tickets`                 | `Purchase` o `Bearer` |

La idempotencia es por comprador y clave. El listado de compras es solo para clientes.

## Compras y boletos (FE-MP-12)

Consumido: `GET /customer/purchases[/{id}]`, `/{id}/tickets`, `POST /{id}/resend|cancel|claim/request|claim/confirm` y `/customer/access/request|exchange`. No hay lista global de boletos; el boleto solo tiene `id` y `code`.

## Sorteos administrativos (FE-MP-13)

| Recurso                                   | Operaciones                                                    | Permiso                                                            |
| ----------------------------------------- | -------------------------------------------------------------- | ------------------------------------------------------------------ |
| raffles                                   | listar, leer / crear, editar, archivar, publicar, transiciones | `event.read` / `event.manage`                                      |
| prizes, terms                             | listar / crear, editar, archivar, publicar                     | `event.read` / `event.manage`                                      |
| closing                                   | informe, conciliar, legado, congelar, sortear, externo, CSV    | `winner.manage`                                                    |
| tickets                                   | lista y resumen                                                | `ticket.manage`                                                    |
| purchases, participants, customers, audit | lectura                                                        | `purchase.read`, `participant.read`, `customer.read`, `audit.read` |

## Finanzas (FE-MP-14)

| Recurso                                                      | Permiso                                                    |
| ------------------------------------------------------------ | ---------------------------------------------------------- |
| purchases, attempts, receipt, review, reject                 | `purchase.read`, `payment.review`, `payment.evidence.read` |
| payments/approve y reconcile                                 | `payment.approve` / `payment.reconcile`                    |
| payment-movements                                            | `finance.read` / `payment.verify`                          |
| payment-cases                                                | `finance.read` / `payment.reconcile`                       |
| payment-providers, reconciliation-results, financial-summary | `finance.read`                                             |
| evidence-extractions                                         | `payment.evidence.read`                                    |
| payment-methods y por sorteo                                 | `payment.method.read` / `.manage`                          |

El código del backend `70144c4` expone anulación de movimientos que el contrato no publica: no se consume.

## Operación y analítica (FE-MP-15)

Dominio generado `admin-operations`: `/admin/automation`, `/admin/deliveries`, `/admin/operations`, `/admin/analytics`.

- Sin esquema de respuesta: procesos, ejecuciones y su historial.
- Órdenes con `{version, reason}` (reenvíos: `{version}`). Ejecutar un proceso sensible exige además `payload.authorization`: no se ofrece.
- No consumidos: `PATCH` de configuración, fallos, historial de órdenes, `operations.recover` y reintento de alertas.
- Analítica: solo interacciones (`days` 1 a 90) con el periodo anterior calculado por el servidor. No hay ventas, ingresos ni exportaciones.

## Actualizar

1. `git show <sha>:openapi.json > docs/contracts/openapi.json` desde un clon del backend.
2. Actualizar `contract.lock.json` (commit, sha256) y este documento.
3. `npm run api:validate && npm run api:generate && npm run check`.
