# Decisiones técnicas

## FE-MP-01 (2026-12-24), propuestas para revisión

- **Angular 22.3, TypeScript 6.0, Vitest 5, Node 24.** Compatibilidad verificada con `engines` y `peerDependencies`. Sin zone.js (predeterminado).
- **URL de API en build** (`src/environments`), relativa `/api/v1`. Asume mismo origen con proxy inverso: las cookies de refresco son `SameSite=Strict` y `__Host-`.
- **Render:** home prerender, áreas privadas CSR, resto SSR con estado 404.
- **Material/CDK instalado, aún sin uso.** El tema se define en FE-MP-03.
- **Tipografías sin instalar.** Barlow Condensed e Inter se declaran con fallback; autohospedaje en FE-MP-03.
- **Cliente OpenAPI:** generator 7.29.0 fijado en `openapitools.json`, salida ignorada por Git mientras nada la importe. FE-MP-02 decide si se versiona.
- **Validación del contrato** con `@readme/openapi-parser` (no requiere Java) más huella SHA-256 en `contract.lock.json`.
- **Sin carpetas vacías:** `guards`, `interceptors`, `auth`, `shared` y `public/assets/{images,icons,audio,video}` se crean cuando tengan contenido.
- **LF en todo el repositorio** (`.gitattributes`) para que la huella del contrato y Prettier coincidan en Windows y CI.
- **Secretos:** gitleaks en CI, sobre todo el historial.

## FE-MP-02 (2026-12-24), propuestas para revisión

- **Cliente generado versionado.** El equipo de desarrollo no tiene Java, así que no se puede garantizar generarlo en cada entorno. El job `api-client` del CI lo regenera y falla si difiere.
- **Generación filtrada por ruta** (`openapi-generator.config.yaml`) y poda de modelos sin uso. El contrato no se modifica.
- **Servicio y store unificados** en `AuthSession`, para no duplicar la lógica de concurrencia entre áreas.
- **Web Locks + BroadcastChannel** entre pestañas, sin compartir tokens.
- **Mutaciones sin repetición** tras 401.
- **Aviso de presupuesto inicial de 350 a 400 kB** (error sigue en 500): HTTP y sesiones están en la raíz porque el interceptor es global. Inicial actual 353 kB (93 kB transferidos).

## Entrega por Git (2026-12-24, instrucción del propietario)

Cada FE-MP termina con commit y push automáticos, desde FE-MP-02. Sustituye la regla anterior de entrega manual. Condiciones en [CLAUDE.md](../../CLAUDE.md).

## FE-MP-03 (2026-12-24), propuestas para revisión

- **Animación nativa** (CSS, Web Animations, View Transitions, Intersection Observer). Sin GSAP, Three.js ni Storybook.
- **Logo por máscaras sobre el raster oficial**, sin vectorizar. El SVG sustituirá las capas.
- **Fuentes copiadas a `public/`** desde `@fontsource`, sin dependencia.
- **Sonido sintético** hasta contar con grabaciones licenciadas.
- **Sin envoltorios de Material**: CrtInput es `mat-form-field` con tokens.
- **Showcase por reemplazo de archivo**, no por comprobación en ejecución.
- **Sin transición al salir de contenido privado.**

### Ingreso social (ampliación aprobada; FE-MP-09)

Google Sign-In, Facebook Login y Sign in with Apple, **solo clientes**.

- Las identidades externas se vinculan a un cliente; la sesión es propia de CRT, independiente del proveedor.
- Puede haber clientes sin contraseña local.
- Apple puede entregar un correo privado de retransmisión.
- **Prohibido vincular cuentas por coincidencia de correo**: la vinculación exige que el titular demuestre control de ambas.
- Se mantienen OTP y verificaciones.
- OAuth 2.0 / OIDC con `state`, `nonce` y PKCE según admita cada proveedor, validados en el backend.
- Sin SDK ni endpoints hasta que exista el contrato. Los botones del showcase son conceptuales y deberán cumplir las guías de marca de cada proveedor.

## FE-MP-04 (2026-12-24), propuestas para revisión

- **Páginas públicas en SSR, sin prerender**, para no depender de datos de producción al compilar.
- **URL de API para SSR en `CRT_API_ORIGIN`**, aplicada en el `HttpBackend` del servidor para conservar la caché de transferencia. Resuelve la decisión abierta.
- **Caché SSR de 30 s** de lecturas anónimas, por el límite de peticiones por IP del backend.
- **Rutas en español** (`/servicios`, `/proyectos`); código en inglés.
- **Sin página ni sección de sorteos** hasta FE-MP-10. Productos y motos destacados solo ofrecen consulta por WhatsApp.
- **Sin botón de encendido de motor** en el hero: opcional, se mantiene el control de sonido.
- **Lightbox con `<dialog>` nativo**, sin CDK ni librerías.

## Abiertas

- Hosting y dominio (recomendación en la [guía de despliegue](../release/DEPLOYMENT_GUIDE.md)).

## FE-MP-05 (2026-12-24), propuestas para revisión

- **Un cliente generado por dominio** (`core`, `content`, `catalog`) para sacar lo público del bundle inicial sin editar código generado.
- **Filtros con formulario GET y botón "Aplicar"**, sin búsqueda mientras se escribe: menos peticiones contra el límite por IP, sin debounce.
- **Identificadores (UUID) en la URL** para marca y categoría, como los exige la API; sin rutas propias de marca o categoría.
- **12 productos por página**, sin contador de resultados porque la API no lo publica.
- **Atributos sin definición en la categoría no se muestran.**

## FE-MP-07 (2026-12-24), propuestas para revisión

- **Autocompletado con `/public/search`**: `/public/search/suggestions` solo trae marcas y modelos.
- **Panel con `<dialog>` nativo** y `@defer`, sin CDK; el botón es un enlace a `/buscar` si no hay JavaScript.
- **`/buscar` consulta solo en el navegador**: los buscadores no gastan el límite de peticiones.
- **Sin detalle de promoción** ni productos asociados: el contrato no los publica.
- **La cuenta regresiva no decide vigencia**: al llegar a cero vuelve a preguntar a la API una vez.
- **El porcentaje de ahorro es informativo**; importe y precio final son los del backend.

## FE-MP-06 (2026-12-24), propuestas para revisión

- **Railway como backend cloud de referencia** (confirmado por el propietario), configurado solo con `CRT_API_ORIGIN`; sin URL de la nube en el build.
- **`proxy.conf.mjs`** sustituye al JSON para leer esa variable. `changeOrigin` cambia `Host`, no `Origin`.
- **Cuarto cliente generado** (`motorcycles`); el bundle inicial no crece.
- **Filtros plegados a todo ancho** en el showroom, para que las motos queden arriba.
- **Navegación en fila propia** entre 64 y 90 rem: nueve enlaces no caben junto al logo y los controles.
- **Encendido de motor solo con el sonido activado**, etiquetado como sintético.

## FE-MP-08 (2026-12-24), propuestas para revisión

- **Panel definido por datos**: un listado y un editor genéricos en lugar de doce pantallas casi iguales.
- **Controles nativos** en formularios densos; sin más módulos de Material.
- **Sin cifras en el panel de inicio**: la API no publica totales.
- **Vista previa orientativa** con interpolación de texto; no hay HTML en el CMS.

## FE-MP-09 (2026-12-24), propuestas para revisión

- Sin botones de ingreso social mientras el backend no lo soporte.
- Las llamadas con sesión de la cuenta renuevan el token antes y no reintentan ante 401, porque 401 también significa código erróneo.
- Cliente generado `account` aparte para no crecer el bundle inicial.
- `.gitleaksignore` solo admite huellas de falsos positivos revisados, sin desactivar reglas.

## FE-MP-10 y FE-MP-11 (2026-12-24), propuestas para revisión

- Resultados de sorteo solo con estado `COMPLETED`; no se inventa disponibilidad.
- `CheckoutApi` manual por las tres credenciales; modelos comprobados en tiempo de ejecución.
- Permisos de invitado y de consulta solo en memoria, aunque al recargar se pierdan.
- Tras un resultado desconocido se conserva el pedido y su clave hasta una respuesta definitiva.

## FE-MP-12 a FE-MP-15 (2026-12-24), propuestas para revisión

- Compras de clientes con adaptador propio sobre la sesión de cliente.
- No se implementan operaciones del backend ausentes del contrato (anular movimientos, `RELEASE`).
- Ninguna mutación se repite sola; ante un resultado desconocido se avisa y se vuelve a leer.
- Procesos sensibles sin ejecución ni reintento desde el panel.
- Sin librería de gráficos ni sondeo.
- El cliente se genera con un JRE 21 portátil: la máquina no tiene Java instalado.

## FE-MP-16 y FE-MP-17 (2026-12-24), propuestas para revisión

- Contrato actualizado al backend `090703b`.
- `compression` en el servidor SSR; el proxy de la API queda fuera de la compresión.
- Proxy same-origin propio y opcional (`API_PROXY`), sin dependencias; sin reintentos.
- CSP con nonce por respuesta. `style-src-attr 'unsafe-inline'` porque el SSR escribe estilos vinculados como atributos.
- El HTML público es `private, no-cache`: cada respuesta tiene su nonce.
- En producción una configuración no válida impide arrancar.
- CI construye y arranca la imagen; sin flujo de despliegue mientras no haya hosting.

## Rediseño visual (2026-12-25), pedido del propietario

- Tipografía Saira + Manrope; más color, profundidad y movimiento; portada con carrusel de flyers.
- Solo fotos con licencia libre (CC0, CC BY, CC BY-SA), autohospedadas y acreditadas. No se copian fotos de tiendas ni fabricantes.
- Las fotos decorativas no sustituyen las de productos, motos o premios: esas vienen del panel.
- `npm run demo` muestra datos ficticios sobre la API simulada; no se publica.
- El backend seguía en `090703b` (sin cambios que aplicar) y no se escribió en ninguna base de datos.
- Panel: inicio por tareas, primeros pasos y ayuda por pantalla.
- `npm run build:firebase` genera en `dist/firebase` una prueba estática para Firebase Hosting con datos de demostración (sin SSR, ingreso ni compras; `noindex`). No es el despliegue de producción.
- Sin sonido en toda la web (pedido del propietario). Tarjeta de compartir: `og-card.jpg` por defecto; el build de Firebase escribe una por página.
- El panel no puede enlazarse al backend desde Firebase en plan Spark: requiere un intermediario (Blaze) y el origen en `CORS_ORIGINS` del backend.
- Frontend con servidor en Firebase App Hosting (`apphosting.yaml`, backend `crt-web`, us-central1, máx. 2 instancias), `APP_ENV=staging`, proxy `/api/v1` a Railway.
