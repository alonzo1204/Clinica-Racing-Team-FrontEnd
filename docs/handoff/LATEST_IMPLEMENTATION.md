# Última implementación: FE-MP-11

Compra de boletos (CSR, noindex, `no-store`, diferida). Sin dependencias nuevas.

| Ruta                     | Contenido                                            |
| ------------------------ | ---------------------------------------------------- |
| `/sorteos/:slug/comprar` | Boletos, datos, bases, pago con comprobante y estado |
| `/seguimiento`           | Consulta de compra de invitado con verificación      |

- Credenciales: `Bearer` (cliente), `Guest` (invitado, 24 h) y `Purchase` (consulta, 15 min), solo en memoria.
- Precio, total, disponibilidad, estado y números son del servidor; el total previo se marca como estimado.
- **Sin duplicados**: tras una respuesta perdida solo se puede «Comprobar» con el mismo identificador. Nada se reenvía solo.
- Pago: métodos publicados (Yape, Plin, transferencia u otro), imagen JPG/PNG/WebP hasta 10 MB con progreso real.
- Un cliente puede retomar una compra pendiente; se avisa antes de salir con algo sin terminar.
- Sin PayCap, OCR, SDK de pagos ni elección de números.

Detalle: [ARCHITECTURE.md](../architecture/ARCHITECTURE.md).

```text
feat(frontend): implement secure raffle checkout and payment submission [FE-MP-11]
```
