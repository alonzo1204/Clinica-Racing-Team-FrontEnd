# Arquitectura

## Estructura

```text
src/app/core/        config, http, auth, experience (preferencias, movimiento, sonido)
src/app/layouts/     un layout por área
src/app/features/    public, customer, admin; cada una con sus rutas
src/app/api/         adaptadores por dominio y generated/{core,content,catalog,motorcycles,search} (no editar)
src/app/shared/      components (login, unavailable) y ui (biblioteca CRT)
src/app/dev/         showcase, excluido de producción
src/testing/         utilidades de pruebas
src/styles/          abstracts, base, themes (tokens)
src/environments/    configuración pública de build
```

Dependencias permitidas: `features` usa `core`, `shared`, `layouts` y `api`. `core` y `shared` no importan `features`. Las áreas no se importan entre sí.

## Carga y render

`app.routes.ts` carga cada área con `loadChildren`; layouts y páginas con `loadComponent`. El área pública va al final porque contiene el `**`.

`app.routes.server.ts` define el render:

| Ruta                                                                                                                                 | Modo                             |
| ------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------- |
| `/`, `/nosotros`, `/productos[/:slug]`, `/motocicletas[/:slug]`, `/servicios[/:slug]`, `/proyectos[/:slug]`, `/galeria`, `/contacto` | Server                           |
| `/account/**`, `/admin/**`                                                                                                           | Client (`X-Robots-Tag: noindex`) |
| Resto                                                                                                                                | Server, estado 404               |

El contenido viene del CMS, así que nada se prerenderiza y el build no necesita la API. Un slug inexistente responde 404 y un fallo de carga 503.

## Contenido público

`ContentApi` (`src/app/api`) llama al cliente generado y `content.mappers` valida cada valor: las imágenes se arman desde el `mediaId`, y enlaces y teléfonos no válidos se descartan. Las páginas usan `rxResource` (carga, vacío, error y reintento). `BusinessInfoStore` comparte la configuración del negocio.

En SSR, `ServerApiBackend` sustituye a `HttpBackend`: envía solo GET `/public/` a `CRT_API_ORIGIN` (nunca al host de la petición), sin reintentos, con tope de 4 s y caché de 30 s. La respuesta viaja al navegador por la caché de transferencia y no se vuelve a pedir.

SEO: el servicio `Seo` gestiona título, descripción, Open Graph, Twitter, canonical y JSON-LD. `server.ts` genera `robots.txt` y `sitemap.xml` con `PUBLIC_SITE_ORIGIN`.

| Sección pública              | Endpoint                    | Se administrará en |
| ---------------------------- | --------------------------- | ------------------ |
| Hero y banners               | `/public/home` (banners)    | FE-MP-08           |
| Introducción del inicio      | `/public/home` (CMS)        | FE-MP-08           |
| Nosotros, preguntas          | `/public/cms/{key}`         | FE-MP-08           |
| Servicios                    | `/public/services[/{slug}]` | FE-MP-08           |
| Proyectos y galería          | `/public/gallery[/{slug}]`  | FE-MP-08           |
| Contacto, pie, redes         | `/public/settings`          | FE-MP-08           |
| Productos y motos destacados | `/public/home` (featured)   | FE-MP-08           |
| Promociones                  | `/public/promotions`        | FE-MP-08           |

## Catálogo

Páginas en `features/public/products` con `CatalogApi` y el cliente `catalog`, ambos en chunks diferidos. `catalog.query` traduce la URL a los filtros de `GET /public/products` y descarta lo que la API rechazaría. `ProductCard` se comparte con el inicio, que usa los destacados de `/public/home` sin pedir el catálogo.

- Sin total de resultados: hay "Siguiente" cuando la página llega completa (12).
- Marcas y categorías se piden una vez (máximo 100 de cada una).
- Las vistas filtradas u ordenadas llevan `noindex`; `?pagina=N` tiene canonical propio.
- El sitemap incluye hasta 1000 productos.

## Showroom de motocicletas

Páginas en `features/public/motorcycles` con `MotorcycleApi` y el cliente `motorcycles`, en chunks diferidos. Mismo patrón que el catálogo: `motorcycle.query` traduce la URL, `motorcycle.mappers` valida y agrupa la ficha técnica (sin convertir unidades; los grupos vacíos no existen).

- `MotorcycleCard` sirve al listado, relacionados e inicio. El inicio y los relacionados usan tarjetas compactas sin marca, año ni kilometraje.
- `MediaGallery` (productos y motos) y `TechSheet` son compartidos.
- Marcas, modelos y segmentos salen solo de unidades publicadas (máximo 100).
- Hero: banner `MOTORCYCLES` de `/public/banners`; sin banner, encabezado propio.
- SSR 200/404/503, canonical, JSON-LD (`Motorcycle`, `Offer` solo con precio, `BreadcrumbList`) y hasta 1000 motos en el sitemap.

## Búsqueda y promociones

`SearchApi` (cliente `search`) alimenta el panel de `features/public/search`, diferido desde la cabecera, y la página `/buscar`. `search.mappers` decide el destino de cada resultado y agrupa sin reordenar. `features/public/promotions` usa `ContentApi.promotions`. Para reutilizar: `CrtCountdown` (`shared/ui`), `PriceBlock`, `PromotionCard` y `CampaignTerms` (`features/public/parts`).

## Compra de boletos

`features/public/checkout` es diferido y se renderiza solo en el navegador. Sus rutas proveen un `HttpClient` con XHR (progreso de subida) y `CheckoutApi`, escrito a mano para elegir la credencial en cada llamada: el interceptor no sustituye una `Authorization` explícita ni la reintenta. Nada se guarda en el navegador.

## Portal de compras

`CustomerPurchasesApi` usa la sesión del cliente (el interceptor añade token y CSRF). Los boletos se piden por compra y solo a demanda. El reclamo reutiliza `CheckoutApi` para el acceso de invitado; ni el permiso ni las pruebas se guardan.

## Panel administrativo

`features/admin` se define por datos: cada entidad es un `Resource` (permisos, adaptador, columnas, campos) y comparte `ResourceList` y `ResourceEditor`. Los campos construyen formularios reactivos (`shared/form`) y el cuerpo de la petición; hay que declarar **todos** los campos del contrato, porque el backend reemplaza el contenido al editar.

- Adaptadores en `src/app/api/admin`; clientes `admin-content` y `admin-catalog`.
- Reutilizables: `AdminPageHeader`, `AdminDataTable`, `AdminPagination`, `AdminStatusBadge`, `AdminFields`, `RefSelect`, `AdminMediaPicker`, `AdminMediaUpload`, `Can`, `unsavedChangesGuard`, y `AdminConfirmDialog` en el layout.
- Las rutas admin aportan un `HttpClient` con XHR (progreso de subida).
- Permisos: `permissionGuard(...)` por ruta (cualquiera de la lista), menú y acciones. Autoriza el servidor.

## Sorteos administrativos

Listado y editor reutilizan `Resource` (con `frozen` y `links`). Las acciones críticas pasan por `adminOperation`: confirmación, un solo envío, sin reintento y relectura del estado ante conflicto o resultado desconocido.

## Finanzas

`AdminFinanceApi` no calcula ni compara importes. La clave de idempotencia se conserva mientras la decisión sea la misma. El comprobante se lee como blob privado.

## Operación y analítica

`features/admin/operations` solo observa y ordena: los procesos viven en el backend, sin temporizadores ni sondeo en el navegador. Las lecturas de automatización no tienen esquema y se validan campo a campo en `AdminOperationsApi`; lo no declarado como inofensivo se trata como sensible. Los gráficos son una tabla con barras CSS (`BarTable`), sin librería.

## Acceso a la API

El navegador siempre usa `/api/v1` en su propio origen. Lo reenvían `proxy.conf.mjs` en desarrollo y el proxy inverso del hosting en producción. SSR llama directamente a `CRT_API_ORIGIN`, solo GET públicos.

**Un cliente por dominio:** cada uno tiene su `DefaultService` y su token `BASE_PATH` (`provideApiBasePaths`). Solo `core` (autenticación y salud) entra en el bundle inicial.

## Experiencia

Las preferencias y el manejo de View Transitions cargan al arrancar; sonido, controles y biblioteca viajan en los chunks de cada área. Las APIs del navegador se usan solo en cliente. Detalle: [MOTION_SYSTEM.md](MOTION_SYSTEM.md) y [DESIGN_SYSTEM.md](DESIGN_SYSTEM.md).

## Identidades externas (preparación)

`AuthSession` solo usa contraseña en `login()`; refresh, perfil, guards y logout no dependen del método de ingreso. Un proveedor externo terminará en la cookie de sesión CRT emitida por el backend y la app la recuperará con `restore()`. Requiere backend (FE-MP-09).

## HTTP

Interceptores, de fuera hacia dentro:

1. `errorInterceptor`: todo fallo sale como `ApiError` (network, timeout, validation, authentication, authorization, not-found, conflict, rate-limit, server) sin detalle del backend.
2. `authInterceptor`: solo para URL bajo `API_BASE_URL` del mismo origen. Elige token por prefijo (`/admin`, `/customer`), añade CSRF a mutaciones y omite cookies en endpoints públicos.
3. `resilienceInterceptor`: timeout de 15 s por intento (`TIMEOUT_MS`) y hasta 2 reintentos solo en GET/HEAD ante red, timeout o 502/503/504 (`MAX_RETRIES`). Nunca en mutaciones ni 429.

## Sesiones

`AuthSession` es la base; `AdminSession` y `CustomerSession` son instancias independientes (servicio y store a la vez), con adaptadores `AdminAuthApi` y `CustomerAuthApi`.

Estados: `initializing`, `anonymous`, `authenticated`, `refreshing`, `expired`, `unavailable`.

| Momento                    | Comportamiento                                                                                  |
| -------------------------- | ----------------------------------------------------------------------------------------------- |
| Ruta privada sin sesión    | El guard llama a `restore()`: refresh + perfil. 401 lleva al login; otro fallo, a `unavailable` |
| Token a punto de vencer    | Se renueva antes de enviar (margen 20 s)                                                        |
| 401                        | Un solo refresh compartido; GET/HEAD se repiten una vez, las mutaciones no                      |
| Refresh 401                | Sesión `expired`, se cancelan sus peticiones, redirección al login                              |
| Refresh con red, 429 o 5xx | La sesión se conserva                                                                           |
| Logout                     | Si el servidor no responde, la sesión se conserva y se avisa                                    |

Un contador de época descarta respuestas tardías tras login o cierre.

### Varias pestañas

Como reutilizar un refresh rotado revoca la familia, login, refresh y logout se serializan con **Web Locks** por área. Cada pestaña mantiene su token en memoria; al usar uno invalidado recibe 401 y renueva. `BroadcastChannel` avisa solo `login` y `logout`, nunca tokens.

Residual: si se pierde la respuesta de un refresh (cierre de pestaña, corte o timeout), el siguiente intento cuenta como reutilización y obliga a ingresar de nuevo. Sin Web Locks no hay serialización entre pestañas.

## Guards y permisos

`adminAuthGuard`, `customerAuthGuard`, sus variantes para invitados y `permissionGuard(código)`. Los permisos salen de `/admin/auth/me`; no se usan roles. Son solo navegación: autoriza el servidor.

| Ruta                         | Requiere          |
| ---------------------------- | ----------------- |
| `/admin`, `/admin/forbidden` | sesión admin      |
| `/account`                   | sesión de cliente |
| login y `unavailable`        | nada              |

Las rutas de cada módulo exigen su permiso de lectura y `/nuevo` el de gestión.

## SSR

Las áreas privadas son CSR; `restore()` no corre en servidor; la web pública no inyecta sesiones ni renderiza datos privados; la caché de transferencia excluye `/admin` y `/customer`.

## Servidor de producción

`server.ts` solo compone; la lógica está en `core/server`: `server-config` (variables), `security-headers` (CSP, caché, rutas sin identificadores), `server-middleware` (cabeceras, logs, mantenimiento) y `api-proxy`. Orden: `/healthz`, cabeceras, mantenimiento, proxy, compresión, estáticos y Angular. `index.html` lleva un `ngCspNonce` fijo que se sustituye en cada respuesta; `e2e/server.spec.ts` lo comprueba. Despliegue: [guía](../release/DEPLOYMENT_GUIDE.md).

## Presupuestos

Inicial: aviso 400 kB, error 500 kB. Estilo por componente: 4 kB / 8 kB.
