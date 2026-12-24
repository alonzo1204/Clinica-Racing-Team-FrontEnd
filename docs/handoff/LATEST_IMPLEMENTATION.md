# Última implementación: FE-MP-06

- Rutas: `/motocicletas`, `/motocicletas/:slug`.
- `MotorcycleApi` con mappers validados; filtros y página en la URL; las peticiones obsoletas se cancelan.
- `MotorcycleCard`, `TechSheet`, `MediaGallery` (también en productos; sustituye código duplicado).
- Inicio: destacadas con `MotorcycleCard` desde `/public/home`, sin pedir el inventario. `OfferGrid` eliminado.
- SSR 200/404/503, canonical, JSON-LD y motos en el sitemap.
- Cloud: `proxy.conf.mjs` con `CRT_API_ORIGIN` y `npm run cloud:check`.
- Cabecera: navegación en fila propia entre 64 y 90 rem.
- Cliente generado en `core`, `content`, `catalog` y `motorcycles`. Contrato `70144c4`. Sin dependencias nuevas.

Endpoints, filtros y estado de Railway: [API_COMPATIBILITY.md](../contracts/API_COMPATIBILITY.md). Diseño: [ARCHITECTURE.md](../architecture/ARCHITECTURE.md).

```text
feat(frontend): implement premium motorcycle marketplace and Railway integration [FE-MP-06]
```
