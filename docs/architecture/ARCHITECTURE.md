# Arquitectura

## Estructura

```text
src/app/core/        singletons transversales (hoy: config)
src/app/layouts/     un layout por área
src/app/features/    public, customer, admin; cada una con sus rutas
src/app/api/         cliente generado (ignorado por Git)
src/styles/          abstracts, base, themes (tokens)
src/environments/    configuración pública de build
```

Se añaden `core/{auth,guards,interceptors,services}` y `shared/` cuando exista contenido.

Dependencias permitidas: `features` usa `core`, `shared`, `layouts` y `api`. `core` y `shared` no importan `features`. Las áreas no se importan entre sí.

## Carga y render

`app.routes.ts` carga cada área con `loadChildren`; layouts y páginas con `loadComponent`. El área pública va al final porque contiene el `**`.

`app.routes.server.ts` define el render:

| Ruta                       | Modo                             |
| -------------------------- | -------------------------------- |
| `/`                        | Prerender                        |
| `/account/**`, `/admin/**` | Client (`X-Robots-Tag: noindex`) |
| Resto                      | Server, estado 404               |

Contenido estático nuevo: Prerender. Contenido que depende de datos (catálogo, sorteos): Server.

## Límites actuales

Las áreas privadas son scaffolding sin datos. No hay autenticación, guards ni llamadas HTTP. La autorización real la impone siempre el backend.

## Presupuestos

Inicial: aviso 350 kB, error 500 kB. Estilo por componente: 4 kB / 8 kB.
