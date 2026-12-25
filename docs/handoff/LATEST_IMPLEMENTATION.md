# Última implementación: FE-MP-13

Administración de sorteos (CSR, diferida). Sin dependencias nuevas; cliente generado `admin-raffles`.

| Ruta                               | Contenido                                   | Permiso                                                            |
| ---------------------------------- | ------------------------------------------- | ------------------------------------------------------------------ |
| `/admin/raffles[/nuevo\|/:id]`     | Listado, alta, edición, publicar, archivar  | `event.read` / `.manage`                                           |
| `/admin/raffles/:id/premios`       | Premios                                     | `event.manage`                                                     |
| `/admin/raffles/:id/bases`         | Revisiones de bases y publicación           | `event.manage`                                                     |
| `/admin/raffles/:id/estado`        | Transiciones de venta, cierre y ganadores   | `event.manage`, `winner.manage`                                    |
| `/admin/raffles/:id/participacion` | Boletos, compras, participantes e historial | `ticket.manage`, `purchase.read`, `participant.read`, `audit.read` |

- Condiciones comerciales bloqueadas (no se envían) tras publicar o salir de borrador, como exige el backend.
- El ganador lo elige solo el servidor; sin animaciones ni repetición. Resultado externo: queda pendiente, sin publicar.
- Tras un resultado desconocido no se reintenta: se vuelve a leer el estado.

```text
feat(frontend): implement administrative raffle and winner management [FE-MP-13]
```
