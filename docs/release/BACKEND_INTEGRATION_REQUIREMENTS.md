# Requisitos al backend

El backend no se modificó. Referencia: `main` `090703b` y su guía de Railway.

## Configuración

| Requisito                                                                                    | Motivo                                                                                         |
| -------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------- |
| `CORS_ORIGINS` y `PUBLIC_SITE_ORIGIN` con el origen HTTPS exacto del frontend                | El `Origin` llega sin modificar                                                                |
| `CLIENT_IP_SOURCE=x-real-ip` (Railway), o `TRUST_PROXY_HOPS` igual al número real de proxies | Límites por visitante; un valor mayor permite falsear la IP                                    |
| Alcanzable por red privada desde el frontend                                                 | Conservar la IP real                                                                           |
| `RATE_LIMIT_MAX_REQUESTS` dimensionado                                                       | 100 cada 15 min por IP no basta para una web con imágenes; además el SSR lee desde una sola IP |
| Almacenamiento privado, correo y SMS activos                                                 | Sin ellos no hay comprobantes, registro ni recuperación                                        |
| Scheduler y worker                                                                           | Vencimientos, envíos y conciliación                                                            |

## Cambios que necesitaría

| Cambio                                                                                  | Prioridad                    |
| --------------------------------------------------------------------------------------- | ---------------------------- |
| Caché para imágenes públicas y fuera del límite global                                  | Antes de producción          |
| Eximir o ampliar el límite para las lecturas del servidor SSR                           | Antes de producción          |
| Permiso de pago recuperable para invitados                                              | Antes de vender a invitados  |
| Publicar los esquemas de automatización, proveedores, conciliación y OCR; `operationId` | Media                        |
| Lista de boletos, totales, búsquedas y filtros                                          | Media                        |
| Confirmar y publicar resultados externos                                                | Si se usa esa modalidad      |
| Endpoints OAuth; contrato de PayCap                                                     | Fuera del primer lanzamiento |
