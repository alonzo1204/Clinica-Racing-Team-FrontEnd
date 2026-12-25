# Configuración de entornos

Plantilla: [.env.example](../../.env.example). El servidor **no lee** archivos `.env`: las variables las pone el hosting. No hay secretos: todo lo de `src/environments` es público.

| Variable                | Obligatoria en producción   | Uso                                                                                        |
| ----------------------- | --------------------------- | ------------------------------------------------------------------------------------------ |
| `CRT_API_ORIGIN`        | Sí                          | Origen del backend, sin ruta. `https`, o `http` solo en `localhost` y `*.railway.internal` |
| `PUBLIC_SITE_ORIGIN`    | Sí con `APP_ENV=production` | Canonical, Open Graph, sitemap                                                             |
| `NG_ALLOWED_HOSTS`      | Sí, sin `*`                 | Hosts que se renderizan                                                                    |
| `PORT`                  | No (4000)                   | Puerto                                                                                     |
| `APP_ENV`               | No (`production`)           | `staging` añade `noindex` y bloquea `robots.txt`                                           |
| `API_PROXY`             | No (`false`)                | Reenviar `/api/v1`                                                                         |
| `CLIENT_IP_HEADER`      | Según hosting               | Cabecera con la IP real que la plataforma **sobrescribe**                                  |
| `HSTS_MAX_AGE`          | No (0)                      | Segundos                                                                                   |
| `MAINTENANCE_MODE`      | No (`false`)                | 503 en páginas y API                                                                       |
| `CRT_SSR_CACHE_SECONDS` | No (30)                     | Caché de lecturas anónimas en SSR                                                          |

Con `NODE_ENV=production` (lo fija la imagen) una variable ausente o no válida **impide arrancar**; el log `config.invalid` nombra la variable sin mostrar su valor.

| Entorno    | Cómo        | Particularidades                                                      |
| ---------- | ----------- | --------------------------------------------------------------------- |
| Desarrollo | `npm start` | `proxy.conf.mjs` reenvía `/api` a `CRT_API_ORIGIN` o `127.0.0.1:3000` |
| Staging    | contenedor  | `APP_ENV=staging`, backend y datos aislados, dominio propio           |
| Producción | contenedor  | Todas las obligatorias; HSTS tras verificar HTTPS                     |
