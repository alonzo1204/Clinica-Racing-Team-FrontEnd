# Pendientes y revisión

## Revisar de FE-MP-05

- **Integración real**: arrancar el backend, publicar productos propios y revisar listado, filtros, paginación, imágenes, SSR y el número de WhatsApp.
- Falta en la API: total de resultados, filtro por compatibilidad de moto, inclusión de subcategorías, marca y categoría en los relacionados.
- Marcas y categorías limitadas a 100; sitemap a 1000 productos.
- Aprobar el diseño con fotos reales autorizadas (se muestran completas, sin recorte).

## Revisar de FE-MP-04

- **Integración real** del contenido público con `CRT_API_ORIGIN`.
- Aprobar el diseño con contenido real; fotos de servicios y proyectos se recortan a 4:3.
- Listados de servicios y galería limitados a 100 elementos, sin paginación.

## Contenido pendiente del propietario

Configuración del negocio (nombre, WhatsApp, teléfonos, correo, dirección, horarios, redes), banner `HOME_HERO` con foto autorizada, secciones `ABOUT_US` y `CONTACT_INTRO`, servicios y proyectos con imágenes, y productos con marca, categoría, precio y fotos.

## Revisar de FE-MP-03

- Aprobar visualmente el encendido del logo (ahora abre el hero) y escuchar los sonidos.
- Probar en Safari, Firefox y móviles reales.
- Auditoría de accesibilidad con herramienta y lector de pantalla; medir LCP, INP y CLS.

## Bloquea dar FE-MP-02 por cumplido

- **Integración real**: arrancar el backend, usar cuentas de prueba propias y ejecutar `npm run e2e:integration` (ver README). Falta confirmar CORS, `Set-Cookie`, rotación y logout.

## Riesgos para el backend o el despliegue

- **Imágenes públicas `no-store`** y dentro del límite global de 100 peticiones por IP cada 15 min: una galería o unas páginas de catálogo (12 imágenes cada una) lo agotan. Subir el límite o excluir/cachear las imágenes antes de producción.
- Definir `CRT_API_ORIGIN`, `PUBLIC_SITE_ORIGIN` y `NG_ALLOWED_HOSTS` en el hosting.
- **Límites por IP**: con `trust proxy` desactivado, detrás de un proxy inverso todos comparten los cupos (global 100, refresh 30 cada 15 min). Resolver en el backend antes de producción.
- Frontend y API deben compartir origen (cookies `SameSite=Strict`).
- Una respuesta de refresh perdida obliga a ingresar de nuevo.
- Sin `operationId` ni `tags` en el contrato.
- Cabeceras de seguridad (CSP, HSTS): pendientes del hosting (FE-MP-16/17).

## Fuera de alcance por ahora

Registro, recuperación, OTP e ingreso social (FE-MP-09). Cambio de contraseña, sesiones y `logout-all` de admin sin pantalla.

## Propietario

- SVG o AI del logo, variante clara e isotipo.
- Grabaciones de motor, videos y fotos con licencia.
- Hosting, dominio y protección de `main`.
