# Pendientes y revisión

## Fotos y datos en producción (2026-12-25)

- **Desplegar el backend:** unir la rama `feat/cloud-media-storage` (Railway despliega `main`). Sin eso no hay fotos, publicaciones, clientes, compras ni tickets.
- **Límite de peticiones:** el backend cuenta por la IP del servidor web; todos los visitantes comparten 100 cada 15 minutos. Corregirlo antes de abrir al público.
- Producción ya tenía borradores `DEMO` del 2026-12-24; revisar duplicados con lo cargado.
- Contactos, precios, textos y método de pago son de muestra: cambiarlos antes de publicar.
- Cambiar la contraseña del administrador: se compartió por chat.

## Revisar del rediseño

- Aprobar el estilo con `npm run demo`.
- Cambiar las fotos decorativas por fotos propias del taller.
- Repetir Lighthouse (hay más imágenes y movimiento), Firefox, WebKit y móvil real.

## Revisar de FE-MP-17

- Decidir hosting y dominio ([guía](../release/DEPLOYMENT_GUIDE.md)); verificar en staging la red privada, la IP real y las cookies.
- Sin recolección de errores ni métricas del navegador.
- Aprobar la [decisión NO-GO](../release/GO_NO_GO.md) y la [lista del propietario](../release/OWNER_CHECKLIST.md).

## Revisar de FE-MP-16

- Aprobar las correcciones visuales y probar en iPhone, Android y lector de pantalla.
- Quedan menos de 10 kB hasta el aviso de presupuesto inicial.
- Los diálogos del panel no devuelven el foco en Safari; las fotos de premios se recortan a 4:3.

## Revisar de FE-MP-15

- Probar contra un backend aislado: pausa, ejecución, reintento, cancelación, incidentes y reenvíos. Nada se ejecutó contra un servidor real.
- Los procesos sensibles no se ejecutan ni reintentan desde el panel; el backend exige una autorización aparte que no se implementó.
- Sin pantalla: configurar un proceso, fallos agregados, historial de órdenes, recuperación operativa y reintento de alertas de Telegram.
- La analítica es de interacciones de la web (tipos tal como llegan), no de ventas. No hay totales comerciales ni exportaciones nuevas en la API.
- Incidentes, alertas y avisos muestran tipos y códigos del servidor sin traducir; los avisos no muestran destinatario.

## Revisar de FE-MP-14 (antes de operar dinero)

- Probar aprobación, rechazo, conciliación, 409, emisión y comprobantes contra un backend aislado, con comprobantes ficticios.
- Anular movimientos y liberar casos: implementados en FE-MP-16, sin probar contra un backend real.
- Tres lecturas (proveedores, conciliación, OCR) no tienen esquema en el contrato: se validan campo a campo.
- La bandeja solo filtra por estado (el API además por sorteo); no hay filtro por método, referencia, cliente, importe ni fecha.
- Sin reintentos de OCR ni de eventos de proveedor desde el panel.
- Los selectores de sorteo, movimientos y métodos muestran la primera página (20 a 50).

## Revisar de FE-MP-13

- Probar con un backend aislado: transiciones, bases, premios, cierre, sorteo, resultado externo, CSV y 409.
- **Resultado externo**: el backend lo guarda como pendiente y no permite confirmarlo ni publicarlo.
- El sorteo interno exige exactamente un premio activo (regla del backend); varios premios no se pueden sortear.
- No hay publicación manual de resultados: se publican solos al finalizar un sorteo publicado.
- Falta en la API: métricas y totales, lista de lotes en la pantalla de asignación (se escribe el identificador), código de boleto en la lista administrativa, búsqueda de sorteos.

## Revisar de FE-MP-12

- Probar propiedad, OTP, reclamo, reenvío y límites contra un backend aislado.
- Reclamar exige que el correo de la compra sea el de la cuenta y pide dos códigos (así lo define el backend).
- Falta en la API: lista de boletos propia, nombre del sorteo en cada compra, búsqueda de boletos, fecha y estado por boleto, premio por boleto, totales.
- Los nombres de sorteo salen de la lista pública (hasta 50); el detalle de boletos usa el nombre del servidor.
- Aprobar el diseño del boleto digital: es una copia visual, sin QR ni valor oficial.

## Revisar de FE-MP-11 (antes de cobrar)

- **Probar toda la compra contra un backend aislado** con cuentas de prueba: CSRF, `Origin`, idempotencia, caducidad, subida, revisión y emisión.
- El invitado no puede pagar después de recargar o cerrar la página: el permiso vive solo en memoria y el backend no permite recuperarlo para pagar. La reserva vence sola.
- El límite de 10 MB es el valor por defecto del backend (`MEDIA_MAX_BYTES`): confirmar el de producción.
- PayCap: sin contrato. La validación automática no se expone; solo se muestran los estados.

## Revisar de FE-MP-10

- Aprobar el diseño con premios y fotos reales.
- Falta en la API: boletos vendidos o disponibles, modo de asignación, método y evidencia del sorteo, filtro de finalizados, total de resultados, banner y búsqueda de sorteos.
- El total de boletos (`capacity`) se muestra: confirmar que es público a propósito.
- Las bases se muestran como las publica el organizador; no se añade ningún texto legal.

## Revisar de FE-MP-09

- **Ingreso social (Google, Facebook, Apple): bloqueado**, el backend no tiene endpoints OAuth. No hay botones.
- Probar con un backend aislado: entrega de correos y SMS, caducidad, límites, cookies y revocación.
- Falta en la API: editar perfil, lista de sesiones, disponibilidad de canales, vigencia e intentos restantes del código, y términos en el registro.
- La espera de 60 s para reenviar y los 5 min de vigencia están fijos en el frontend según el backend `70144c4`.
- Una cuenta ya existente al activar responde igual que un código erróneo.

## Revisar de FE-MP-08

- **Probar el panel contra un backend real aislado** (cuentas de prueba autorizadas): formas de respuesta, reglas de publicación, subida de imágenes y 409.
- Aprobar el diseño del panel con datos reales.
- Falta en la API: totales, búsqueda y filtros de multimedia y promociones, restaurar archivados.
- Las miniaturas del panel cuentan en el límite global por IP.
- Los selectores de marcas y categorías cargan de 50 en 50 («Cargar más»); no tienen búsqueda.

## Revisar de FE-MP-07

- Aprobar el botón de búsqueda (solo icono en pantallas angostas) y el diseño de promociones con datos reales.
- Falta en la API: productos o motos, imagen, slug y banner de cada promoción (no hay detalle ni asociados).
- La búsqueda no incluye promociones ni sorteos, ni devuelve descripción o total; una marca no dice si vende productos o motos.
- No hay ubicación de banner para `/promociones`.

## Bloqueo: Railway responde 404

El dominio no está asociado a ningún servicio (antes, 502). Desplegar el backend siguiendo su guía de Railway y revisar el dominio; después: `npm run cloud:check` ([brechas](../audit/INTEGRATION_GAPS.md)).

## Revisar de FE-MP-06

- Aprobar el diseño con fotos reales (se muestran completas, sin recorte) y la cabecera en dos filas.
- Confirmar que el kilometraje del backend está en km.
- Falta en la API: total de resultados y datos completos en tarjetas relacionadas y destacadas.
- Modelos, marcas y segmentos limitados a 100; sitemap a 1000 motos.

## Revisar de FE-MP-05

- Falta en la API: total de resultados, filtro por compatibilidad de moto, inclusión de subcategorías, marca y categoría en los relacionados.
- Marcas y categorías limitadas a 100; sitemap a 1000 productos.

## Revisar de FE-MP-04

- Aprobar el diseño con contenido real; fotos de servicios y proyectos se recortan a 4:3.
- Listados de servicios y galería limitados a 100 elementos, sin paginación.

## Contenido pendiente del propietario

Configuración del negocio (nombre, WhatsApp, teléfonos, correo, dirección, horarios, redes), banner `HOME_HERO` con foto autorizada, secciones `ABOUT_US` y `CONTACT_INTRO`, servicios y proyectos con imágenes, y productos con marca, categoría, precio y fotos, y motocicletas publicadas (con banner `MOTORCYCLES` opcional).

## Revisar de FE-MP-03

- Aprobar visualmente el encendido del logo (ahora abre el hero) y escuchar los sonidos.
- Probar en móviles reales y con lector de pantalla; medir LCP, INP y CLS de campo.

## Bloquea dar FE-MP-02 por cumplido

- **Integración real**: con cuentas de prueba autorizadas, contra un backend local (`npm run e2e:integration`, ver README), no contra producción. Falta confirmar CORS, `Set-Cookie`, rotación y logout.

## Riesgos para el backend o el despliegue

- **Imágenes públicas `no-store`** y dentro del límite global de 100 peticiones por IP cada 15 min: una galería o unas páginas de catálogo (12 imágenes cada una) lo agotan. Subir el límite o excluir/cachear las imágenes antes de producción.
- Definir `CRT_API_ORIGIN`, `PUBLIC_SITE_ORIGIN` y `NG_ALLOWED_HOSTS` en el hosting.
- **Límites por IP**: configurar `TRUST_PROXY_HOPS` o `CLIENT_IP_SOURCE` en Railway y verificar la IP real; si no, todos comparten los cupos (global 100, refresh 30 cada 15 min).
- Frontend y API deben compartir origen (cookies `SameSite=Strict`).
- Una respuesta de refresh perdida obliga a ingresar de nuevo.
- Sin `operationId` ni `tags` en el contrato.
- Cabeceras y CSP preparadas en el servidor; HSTS se activa al verificar HTTPS.

## Fuera de alcance por ahora

Ingreso social (sin soporte del backend). Cambio de contraseña, sesiones y `logout-all` de admin sin pantalla.

## Propietario

- SVG o AI del logo, variante clara e isotipo.
- Grabaciones de motor, videos y fotos con licencia.
- Hosting, dominio y protección de `main`.
- Base local de desarrollo: registros `DEMO ·` y catálogo sin imágenes; cargar fotos requiere permiso del propietario y sus credenciales, o sus propias fotos.
- Backend: falta un proveedor de almacenamiento de medios en producción (subir y ver fotos responde 503).
