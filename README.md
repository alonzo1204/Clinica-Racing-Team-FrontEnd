# Clínica Racing Team — Frontend

Sitio público, portal de clientes y panel administrativo de Clínica Racing Team (Angular 22, SSR híbrido).

Estado: roadmap implementado (FE-MP-00 a 17), validado con **API simulada**. **No apto para producción ni cobros** ([GO / NO-GO](docs/release/GO_NO_GO.md)).

## Ver la web con contenido de ejemplo

```bash
npm run demo   # http://localhost:4200
```

Datos ficticios con fotos reales, sin backend ni base de datos. Cuentas: `full@example.test` (panel en `/admin`) o `customer@example.test` (en `/account`), contraseña `stub-only-password`.

## Requisitos

- Node.js 24.15 o superior (línea 24) y npm 11.
- Java 17+ solo para generar el cliente API.

## Uso

```bash
npm ci
npm start                      # http://localhost:4200, proxy /api -> CRT_API_ORIGIN o 127.0.0.1:3000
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

## Backend en la nube (Railway)

API de referencia: `https://clinica-racing-team-backend-production.up.railway.app/api/v1`. Es producción: solo lecturas.

```bash
npm run cloud:check            # GET limitados: salud, contenido, catálogo y una imagen
CRT_API_ORIGIN=https://clinica-racing-team-backend-production.up.railway.app npm start
```

En PowerShell: `$env:CRT_API_ORIGIN='https://clinica-racing-team-backend-production.up.railway.app'; npm start`. El navegador sigue pidiendo `/api` a su propio origen y el proxy lo reenvía con TLS verificado. En desarrollo local contra Railway no se espera que funcione el ingreso: el backend en producción solo admite orígenes HTTPS.

En el hosting, el servidor Node puede reenviar `/api/v1` (`API_PROXY=true`) o dejarlo a un proxy inverso. Ver [despliegue](docs/release/DEPLOYMENT_GUIDE.md).

## Integración local con el backend

1. Arrancar el backend (puerto 3000) con `CORS_ORIGINS=http://localhost:4200`.
2. `npm start` y abrir `http://localhost:4200/admin/login`. El proxy reenvía `/api` en el mismo origen, así que las cookies `__Host-` funcionan en `localhost` sin HTTPS (verificado en Chromium).
3. Prueba opcional con cuentas de prueba propias:

```bash
CRT_ADMIN_EMAIL=... CRT_ADMIN_PASSWORD=... npm run e2e:integration
```

También admite `CRT_CUSTOMER_EMAIL` y `CRT_CUSTOMER_PASSWORD`. Para abrir la app desde otro equipo o nombre de host hace falta HTTPS y añadir ese origen a `CORS_ORIGINS`.

## Configuración

`apiBaseUrl` es pública y se fija en el build (`src/environments/`). Las variables del servidor están en [.env.example](.env.example) y en [configuración de entornos](docs/release/ENVIRONMENT_CONFIGURATION.md).

```bash
docker build -t crt-frontend .
```

## Documentación

[CLAUDE.md](CLAUDE.md) · [Arquitectura](docs/architecture/ARCHITECTURE.md) · [Alcance](docs/planning/PROJECT_SCOPE.md) · [Roadmap](docs/planning/ROADMAP.md) · [Estado](docs/handoff/CURRENT_STATUS.md) · [Informe final](docs/handoff/FINAL_PROJECT_REPORT.md) · [Operación](docs/release/OPERATIONS_RUNBOOK.md)

## Revisión y protección de ramas (propuesta, no configurada en GitHub)

- Cada etapa termina con commit y push automáticos (política en [CLAUDE.md](CLAUDE.md)) y revisión externa del commit.
- Mientras `main` no esté protegida se publica en `main`. Si se protege: rama `feat/fe-mp-XX` y pull request.
- En `main`: exigir PR, checks `quality`, `container`, `api-client` y `secrets`, rama actualizada, sin force push ni borrado.
