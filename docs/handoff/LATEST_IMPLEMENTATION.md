# Última implementación: FE-MP-12

Portal privado de compras y boletos (CSR, diferido). Sin dependencias nuevas.

| Ruta                   | Contenido                                                      |
| ---------------------- | -------------------------------------------------------------- |
| `/account/compras`     | Compras propias, filtros por estado y sorteo, paginación       |
| `/account/compras/:id` | Detalle, boletos, reenvío de aviso y cancelación sin pagar     |
| `/account/tickets`     | Boletos por compra confirmada, agrupados por sorteo, impresión |
| `/account/reclamar`    | Agregar una compra de invitado con dos códigos                 |

- Boletos: solo códigos emitidos por el servidor, leídos al pedirlos (límite global por IP). El sonido `TICKET_REVEAL` suena solo al pulsar.
- «Enviado» nunca se presenta como recibido. Sin polling: actualización manual.
- Ingresar desde la compra vuelve al sorteo.
- El paginador pasó a `shared/ui/pagination`.

```text
feat(frontend): implement customer purchases and digital ticket garage [FE-MP-12]
```
