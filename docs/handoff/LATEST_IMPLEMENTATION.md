# Última implementación: FE-MP-10

Sorteos públicos (SSR, diferidos). Sin dependencias nuevas. Cliente generado `raffles`.

| Ruta             | Contenido                                                      |
| ---------------- | -------------------------------------------------------------- |
| `/sorteos`       | Listado, filtro por los 4 estados de la API y paginación       |
| `/sorteos/:slug` | Datos, premios, galería, fechas, bases y resultados publicados |

- Inicio muestra los destacados; menú y sitemap incluyen `/sorteos`.
- El estado y la elegibilidad son del servidor. Al llegar una fecha se vuelve a consultar una vez.
- Resultados: solo con estado `COMPLETED`; premio, número y fecha.
- Sin disponibilidad ni progreso: la API publica el total de boletos, no los vendidos.
- Sin botón de compra: solo consulta por WhatsApp.
- Modos: `INTERNAL_DRAW` y `EXTERNAL_RESULT` visibles. La asignación (`INCREMENTAL_POOL`/`LEGACY`) no se publica.

```text
feat(frontend): implement public raffles and premium prize experience [FE-MP-10]
```
