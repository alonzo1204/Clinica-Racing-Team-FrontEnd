# Última implementación: FE-MP-07

- Rutas: `/buscar?q=…&pagina=…` (noindex, datos solo en el navegador) y `/promociones` (SSR, canonical, migas, sitemap).
- Buscador: panel `<dialog>` con patrón combobox, carga diferida (`@defer`), 300 ms de espera, mínimo 2 caracteres, cancelación, caché de 60 s en memoria, 429 sin reintento.
- Resultados agrupados por dominio en el orden del backend: productos, motocicletas, servicios, categorías, marcas y modelos.
- Promociones: `PromotionCard` (inicio y página), `CampaignTerms` en los detalles, `CrtCountdown` (reutilizable en sorteos).
- `PriceBlock`: un único componente de precio (antes, actual, ahorro, campaña) en tarjetas y detalles.
- Catálogo: banner `PRODUCTS`; catálogo y showroom enlazan a las promociones.
- Cliente generado `search`. Sin dependencias nuevas.

Endpoints y límites del contrato: [API_COMPATIBILITY.md](../contracts/API_COMPATIBILITY.md). Diseño: [ARCHITECTURE.md](../architecture/ARCHITECTURE.md).

```text
feat(frontend): implement smart search and racing promotions [FE-MP-07]
```
