# Clínica Racing Team — Frontend

Sitio público, portal de clientes y panel administrativo de Clínica Racing Team (Angular 22, SSR híbrido).

Estado: **web pública con contenido del CMS (FE-MP-04)**. Showcase de desarrollo en `/dev/design-system`. Accesos en `/admin/login` y `/account/login`. Todavía no hay catálogo, sorteos ni pagos.

## Requisitos

- Node.js 24.15 o superior (línea 24) y npm 11.
- Java 17+ solo para generar el cliente API.

## Uso

```bash
npm ci
npm start                      # http://localhost:4200, proxy /api -> localhost:3000
npm run build                  # build de producción
NG_ALLOWED_HOSTS=localhost PORT=4000 npm run serve:ssr
```

En PowerShell: `$env:NG_ALLOWED_HOSTS='localhost'; $env:PORT='4000'; npm run serve:ssr`.

## Calidad

```bash
npm run check                  # typecheck, lint, formato, unit, contrato, build
npx playwright install chromium   # una sola vez
npm run e2e                    # requiere build previo
npm run api:generate           # regenera el cliente OpenAPI (versionado; requiere Java)
```

## Integración local con el backend

1. Arrancar el backend (puerto 3000) con `CORS_ORIGINS=http://localhost:4200`.
2. `npm start` y abrir `http://localhost:4200/admin/login`. El proxy reenvía `/api` en el mismo origen, así que las cookies `__Host-` funcionan en `localhost` sin HTTPS (verificado en Chromium).
3. Prueba opcional con cuentas de prueba propias:

```bash
CRT_ADMIN_EMAIL=... CRT_ADMIN_PASSWORD=... npm run e2e:integration
```

También admite `CRT_CUSTOMER_EMAIL` y `CRT_CUSTOMER_PASSWORD`. Para abrir la app desde otro equipo o nombre de host hace falta HTTPS y añadir ese origen a `CORS_ORIGINS`.

## Configuración

| Variable                | Dónde                       | Uso                                  |
| ----------------------- | --------------------------- | ------------------------------------ |
| `apiBaseUrl`            | `src/environments/` (build) | URL de la API. Pública.              |
| `NG_ALLOWED_HOSTS`      | runtime SSR                 | Hosts aceptados, separados por coma. |
| `PORT`                  | runtime SSR                 | Puerto (4000 por defecto).           |
| `CRT_API_ORIGIN`        | runtime SSR                 | Origen de la API para renderizar.    |
| `PUBLIC_SITE_ORIGIN`    | runtime SSR                 | Dominio para canonical y sitemap.    |
| `CRT_SSR_CACHE_SECONDS` | runtime SSR                 | Caché de lecturas públicas (30).     |

Sin `CRT_API_ORIGIN`, en producción las páginas de contenido responden 503 desde el servidor y el navegador carga los datos a través del proxy. Sin `PUBLIC_SITE_ORIGIN` no hay canonical ni sitemap.

## Documentación

[CLAUDE.md](CLAUDE.md) · [Arquitectura](docs/architecture/ARCHITECTURE.md) · [Alcance](docs/planning/PROJECT_SCOPE.md) · [Roadmap](docs/planning/ROADMAP.md) · [Estado](docs/handoff/CURRENT_STATUS.md)

## Revisión y protección de ramas (propuesta, no configurada en GitHub)

- Cada etapa termina con commit y push automáticos (política en [CLAUDE.md](CLAUDE.md)) y revisión externa del commit.
- Mientras `main` no esté protegida se publica en `main`. Si se protege: rama `feat/fe-mp-XX` y pull request.
- En `main`: exigir PR, checks `quality`, `api-client` y `secrets`, rama actualizada, sin force push ni borrado.
