# Guía de despliegue

Nada de esto se ha desplegado ni probado en un hosting. No se contrató ningún servicio ni se eligió dominio. Antes de publicar: [GO / NO-GO](GO_NO_GO.md).

## Arquitectura

```text
Navegador ─HTTPS─> Frontend Angular SSR (contenedor Node)
                     ├─ páginas, estáticos, cabeceras
                     ├─ /api/v1 (proxy same-origin, API_PROXY=true)
                     └─> Backend (servicio independiente) ─> PostgreSQL
```

El navegador solo habla con su propio origen (cookies `__Host-` y `SameSite=Strict`) y nunca con PostgreSQL. No basta con publicar estáticos: se perdería el SSR.

## Hosting recomendado

**Segundo servicio en el mismo proyecto de Railway que el backend**, con este `Dockerfile` y red privada. Motivos: un solo proveedor, TLS y dominio gestionados, y el proxy puede entregar la IP real del visitante.

| Ajuste del servicio              | Valor                                                  |
| -------------------------------- | ------------------------------------------------------ |
| Origen                           | repositorio, rama `main`, `Dockerfile`                 |
| Dominio público                  | sí (solo el frontend necesita ser el origen de la web) |
| Healthcheck                      | `/healthz`                                             |
| `CRT_API_ORIGIN`                 | `http://<servicio-backend>.railway.internal:<puerto>`  |
| `API_PROXY` / `CLIENT_IP_HEADER` | `true` / `x-real-ip`                                   |
| Resto                            | [variables](ENVIRONMENT_CONFIGURATION.md)              |

**Por verificar en el primer staging**: que el backend escuche en la red privada (usa `HOST=0.0.0.0`; los entornos antiguos de Railway solo tienen IPv6 privado) y que reciba la IP real.

**Alternativa**: cualquier hosting de contenedores o Node 24. Si el proxy apunta a la URL **pública** de Railway, su borde sustituye `x-real-ip` por la IP del frontend y **todos los visitantes comparten los límites del backend**. No es aceptable en producción sin un cambio en el backend.

Con un proxy inverso propio (Nginx, Caddy, CDN), dejar `API_PROXY=false` y reenviar `/api/` sin tocar `Origin`, `Cookie`, `Set-Cookie`, `Authorization` ni `X-CRT-CSRF`, verificando TLS, sin caché, con cuerpos de 10 MB y tiempo de espera de 130 s.

## Construir y ejecutar

```bash
docker build -t crt-frontend .
docker run -p 4000:4000 --env-file <archivo-fuera-del-repo> crt-frontend
```

Sin Docker: `npm ci && npm run build && node dist/clinica-racing-team/server/server.mjs`. Nunca `ng serve` en producción. La imagen no lleva secretos, corre como usuario `node` y termina ordenadamente con `SIGTERM`. El equipo de desarrollo no tiene Docker: la imagen se comprueba en el trabajo `container` de CI.

## Pasos

1. Backend desplegado y sano, con los [requisitos](BACKEND_INTEGRATION_REQUIREMENTS.md).
2. **Staging** (`APP_ENV=staging`, sin indexación) con base de datos aislada.
3. `npm run e2e:integration` contra el backend aislado y la lista de [brechas](../audit/INTEGRATION_GAPS.md).
4. Comprobar `/healthz`, cabeceras (`curl -I`), cookies, una página por tipo y que no haya errores de CSP en la consola.
5. Producción con aprobación manual del propietario. Activar `HSTS_MAX_AGE` (empezar en 300) solo tras verificar HTTPS; subirlo después. Sin `preload` ni `includeSubDomains` hasta revisar todo el dominio.

## Despliegue continuo

CI valida cada push y **no despliega**. No hay flujo de despliegue porque no hay destino elegido. Importante: Railway despliega `main` automáticamente si se conecta el repositorio; activar **Wait for CI**, o conectar una rama `release` para que producción exija una fusión aprobada.

## Cabeceras y caché que emite el servidor

CSP con nonce por respuesta (sin `unsafe-eval`; `unsafe-inline` solo en atributos `style`), `X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`, `Cross-Origin-Opener-Policy` y HSTS opcional. Están **preparadas y probadas en local**, no activas en ningún sitio público.

| Recurso                              | `Cache-Control`                      |
| ------------------------------------ | ------------------------------------ |
| JS y CSS con hash                    | 1 año, `immutable`                   |
| Fuentes                              | 30 días                              |
| Otros estáticos (logo, favicon)      | 1 hora                               |
| HTML público                         | `private, no-cache`                  |
| Cuenta, admin, checkout, seguimiento | `no-store`                           |
| API por el proxy                     | la del backend; si falta, `no-store` |

Una CDN no debe cachear HTML (cada respuesta lleva su nonce) ni `/api`. No hay service worker.
