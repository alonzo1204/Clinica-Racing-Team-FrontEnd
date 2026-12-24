# Última implementación: FE-MP-05

- Rutas: `/productos`, `/productos/:slug`.
- `CatalogApi` con mappers validados; filtros y página en la URL; las peticiones obsoletas se cancelan.
- `ProductCard` (listado, relacionados e inicio) y `CompatibilityList` (reutilizable en FE-MP-06).
- Detalle: galería con visor, precio, disponibilidad, SKU, códigos, especificaciones, compatibilidad, relacionados y CTA fijo en móvil.
- WhatsApp con producto, marca, SKU, URL y disponibilidad o reposición.
- SSR 200/404/503, canonical, JSON-LD (`Product`, `Offer` solo con precio, `BreadcrumbList`) y productos en el sitemap.
- Cliente generado en `core`, `content` y `catalog`. Contrato `70144c4`. Sin dependencias nuevas.

Endpoints y filtros: [API_COMPATIBILITY.md](../contracts/API_COMPATIBILITY.md). Diseño: [ARCHITECTURE.md](../architecture/ARCHITECTURE.md).

```text
feat(frontend): implement premium product catalog and optimize API loading [FE-MP-05]
```
