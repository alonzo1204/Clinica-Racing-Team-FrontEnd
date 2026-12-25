# Operación

## Instalación local

Node 24 y npm 11. `npm ci`, `npm start`. Validación: `npm run check`, `npm run e2e` (requiere build y `npx playwright install chromium`). Java 17+ solo para `npm run api:generate`.

## Salud y logs

- `GET /healthz`: el proceso vive. **No** comprueba el backend: usar además `GET /api/v1/health/ready` en el monitor.
- Logs en JSON por línea: `server.started`, `server.stopping`, `config.invalid`, `request.failed` (5xx y 429, con ruta sin identificadores), `proxy.failed`, `render.failed`. Nunca cuerpos, cabeceras, consultas, códigos ni tokens. Conservar esa regla al añadir eventos.
- `upstreamRequestId` enlaza con los logs del backend.
- Sin proveedor externo de observabilidad. Pendiente de autorizar: errores del navegador, fallos de hidratación y Web Vitals de campo; hoy solo se ven en la consola del visitante. Monitor externo sugerido (el backend ya prevé Uptime Kuma): `/healthz`, `health/ready` y la portada.

## Incidentes

| Síntoma                                                      | Comprobar                                                                | Actuar                                                                                                                                       |
| ------------------------------------------------------------ | ------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------------------------------------------- |
| Backend no disponible (502/503/504, páginas «no disponible») | `health/ready`, logs `proxy.failed`                                      | Restaurar el backend. La web no muestra datos ficticios ni repite operaciones. Si dura, `MAINTENANCE_MODE=true`                              |
| El servidor no arranca                                       | log `config.invalid`                                                     | Corregir la variable nombrada                                                                                                                |
| Nadie puede ingresar (401/403)                               | `CORS_ORIGINS` del backend = origen exacto; HTTPS; `Set-Cookie` presente | Corregir configuración del backend o del proxy; no relajar cookies                                                                           |
| Ingresos cerrados en todas las pestañas                      | Refresh reutilizado o respuesta perdida                                  | El usuario vuelve a ingresar (esperado)                                                                                                      |
| Muchos 429                                                   | ¿Llega la IP real? (`CLIENT_IP_HEADER`, `CLIENT_IP_SOURCE`)              | Corregir IP o límites del backend. No esquivar con más peticiones                                                                            |
| Imágenes rotas o lentas                                      | `no-store` y cupo por IP                                                 | Requiere cambio en el backend                                                                                                                |
| Checkout: «no sabemos si se registró»                        | Buscar la compra por código en Finanzas                                  | No crear otra; el botón «Comprobar» usa la misma clave                                                                                       |
| Comprobante no sube (503)                                    | Almacenamiento del backend                                               | Sin almacenamiento no se puede vender: cerrar ventas                                                                                         |
| Pago aplicado mal, dinero duplicado, emisión incorrecta      | Auditoría y casos en el panel                                            | Pausar el sorteo; **anular** solo movimientos manuales sin usar; resolver con el backend. Un despliegue del frontend no revierte operaciones |
| Errores de CSP en consola                                    | Recurso de otro origen nuevo                                             | Servirlo desde el propio origen o ajustar la política con revisión                                                                           |

## Mantenimiento

`MAINTENANCE_MODE=true` y reiniciar: páginas y API responden 503 con `Retry-After`; `/healthz` sigue en 200. **No detiene** los procesos del backend (reservas y sorteos siguen su calendario): pausar antes lo que corresponda.
