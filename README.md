# Clínica Racing Team — Frontend

Sitio público, portal de clientes y panel administrativo de Clínica Racing Team (Angular 22, SSR híbrido).

Estado: **base técnica (FE-MP-01)**. Todavía no hay funcionalidades comerciales.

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
npm run api:generate           # cliente OpenAPI (no versionado)
```

## Configuración

| Variable           | Dónde                       | Uso                                  |
| ------------------ | --------------------------- | ------------------------------------ |
| `apiBaseUrl`       | `src/environments/` (build) | URL de la API. Pública.              |
| `NG_ALLOWED_HOSTS` | runtime SSR                 | Hosts aceptados, separados por coma. |
| `PORT`             | runtime SSR                 | Puerto (4000 por defecto).           |

## Documentación

[CLAUDE.md](CLAUDE.md) · [Arquitectura](docs/architecture/ARCHITECTURE.md) · [Alcance](docs/planning/PROJECT_SCOPE.md) · [Roadmap](docs/planning/ROADMAP.md) · [Estado](docs/handoff/CURRENT_STATUS.md)

## Revisión y protección de ramas (propuesta, no configurada en GitHub)

- Una rama por etapa (`feat/fe-mp-XX`), pull request hacia `main`, revisión externa de cada commit.
- En `main`: exigir PR, checks `quality`, `api-client` y `secrets`, rama actualizada, sin force push ni borrado.
