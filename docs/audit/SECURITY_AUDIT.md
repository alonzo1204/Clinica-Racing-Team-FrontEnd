# Auditoría de seguridad del frontend (FE-MP-16, 2026-12-24)

Guía: OWASP Top 10 y ASVS, en lo aplicable a un cliente Angular con SSR. **No es una prueba de penetración**: la autorización, el aislamiento entre usuarios (IDOR), CSRF, CORS y los límites son del backend y no se probaron contra él.

| Control                    | Resultado                                                                                                                                    | Evidencia                              |
| -------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| XSS                        | Sin `innerHTML`, `bypassSecurityTrust*` ni `eval`; el CMS se interpola como texto                                                            | Búsqueda en `src`                      |
| JSON-LD en SSR             | `<` escapado                                                                                                                                 | `seo.ts`                               |
| Enlaces del CMS            | Solo rutas internas conocidas, `https` sin credenciales y teléfonos E.164                                                                    | `links.ts`                             |
| Redirección abierta        | `returnUrl` limitado a la misma área                                                                                                         | `return-url.spec`, `auth.spec`         |
| Tokens                     | Acceso solo en memoria; refresco en cookie `HttpOnly` del backend; `localStorage` solo para preferencias                                     | Código                                 |
| CSRF                       | `X-CRT-CSRF` en mutaciones; `Origin` lo pone el navegador                                                                                    | `auth.interceptor.spec`                |
| Separación admin / cliente | Sesiones, cookies y bloqueos independientes                                                                                                  | `auth.spec`                            |
| Guest y Purchase           | En memoria; nunca en URL ni almacenamiento                                                                                                   | `checkout.api.ts`                      |
| SSR y caché                | Solo GET `/public/` a `CRT_API_ORIGIN`, nunca al host de la petición; caché solo de respuestas anónimas; la transferencia excluye lo privado | `server-api.backend.ts`, `server.spec` |
| Indexación de privado      | `noindex` en cuenta, admin, checkout y seguimiento                                                                                           | `server.ts`                            |
| Archivos                   | Tipo y tamaño se revisan antes de subir (el servidor decide); comprobantes como blob local que se revoca                                     | Código                                 |
| Analítica y logs           | Sin rastreadores de terceros; el cliente no registra cuerpos ni credenciales                                                                 | Código                                 |
| Compresión                 | Las páginas comprimidas no llevan secretos ni token CSRF reflejado (riesgo BREACH no aplicable)                                              | `server.ts`                            |
| Dependencias               | `npm audit`: 0 vulnerabilidades. Nuevas: `compression` (servidor), `@axe-core/playwright` (pruebas)                                          | 2026-12-24                             |
| Secretos                   | gitleaks 8.30.1: 0 hallazgos en historial (22 commits), archivos cambiados y `dist`                                                          | 2026-12-24                             |

## Abierto

| Hallazgo                                                                                | Sev.                | Destino         |
| --------------------------------------------------------------------------------------- | ------------------- | --------------- |
| Autorización, propiedad, CSRF, idempotencia y límites sin verificar contra backend real | Bloquea lanzamiento | Entorno aislado |

## Resuelto en FE-MP-17

- Cabeceras de seguridad y CSP con nonce en el servidor; `X-Powered-By` desactivado. HSTS desactivado hasta verificar HTTPS.
- Proxy `/api/v1` propio y opcional. La revisión previa a publicar detectó y corrigió que un cuerpo sin longitud declarada en `GET`, `DELETE` u `OPTIONS` podía leerse en el backend como una segunda petición (prueba de regresión).
- Nada de esto está verificado en un despliegue.
