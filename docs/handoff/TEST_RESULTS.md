# Pruebas: rediseño visual (2026-12-25, Windows 11)

## Simuladas (datos ficticios)

| Verificación                                                    | Resultado |
| --------------------------------------------------------------- | --------- |
| `npm run check`                                                 | OK        |
| Unitarias (Vitest)                                              | 211/211   |
| `npm run e2e` (Chromium; accesibilidad, 320 px y CSP incluidos) | 141/141   |
| Capturas de la demo a 390 y 1366 px                             | Revisadas |

**No repetido** tras el rediseño: Firefox, WebKit, Lighthouse, dispositivos reales. Docker lo comprueba CI.

## Bundle

Inicial 390.44 kB; transferencia 103.28 kB.

## Segunda ronda (2026-12-25)

- `npm run check`: correcto, 211 unitarias, inicial 390.44 kB, sin avisos.
- `npm run e2e`: 141/141. En una corrida previa una prueba de `server.spec` agotó los 5 s de arranque; aislada pasó.
- Demo: 20 rutas sin imágenes rotas ni huecos; sin desbordes a 360 y 1024 px.
- Sin repetir: Firefox, WebKit, Lighthouse, dispositivos reales.

## Prueba de Firebase (2026-12-25)

- `npm run build:firebase` y emulador de Hosting: 9 rutas públicas sin imágenes rotas. **Desplegado** en https://clinica-racing-team.web.app (autorizado por el propietario): 7 rutas sin imágenes rotas ni errores de consola.

## Sin sonido, header móvil y tarjetas (2026-12-25)

- `npm run check`: 206 unitarias; `npm run e2e`: 141/141.
- Header alineado y sin desbordes a 320, 390, 768, 1024 y 1366 px.
- Backend Railway: `health/ready` 200, contenido público vacío, preflight con origen `web.app` 403.

## Firebase App Hosting (2026-12-25)

- https://crt-web--clinica-racing-team.us-central1.hosted.app: páginas 200, proxy a `health/ready` 200.
- Ingreso **pendiente**: el backend responde 403 al origen hasta añadirlo a `CORS_ORIGINS`. No se probó ningún inicio de sesión.
- Ingreso de administrador verificado en App Hosting (autorizado por el propietario): sesión estable al recargar y módulos del panel cargan.
- Imágenes 503 en producción: el backend no tiene proveedor de almacenamiento (`storageFor("production")` no devuelve ninguno); no se puede corregir desde el frontend.
- `npm run e2e` tras el último cambio: fallos intermitentes (2 y luego 1, distintos); esas especificaciones aisladas 20/20 y CI #32 correcto.

## Carga en producción (2026-12-25, datos de muestra)

- Script ejecutado contra App Hosting: productos, motos, servicios, galería, banners y 3 sorteos en borrador; 6 textos (CMS) publicados.
- **No probado:** subida de fotos, publicación, compra, comprobante y aprobación; el backend con Storage no está desplegado.
