# Estado actual

**FE-MP-06 · Marketplace de motocicletas** (2026-12-24): implementado y validado en local con **API simulada**. Publicado en `main`; pendiente de revisión externa. Ver el CI en GitHub Actions.

Showroom en `/motocicletas` y detalle con galería y ficha técnica, filtros y paginación según contrato, WhatsApp, destacadas en el inicio, SSR y SEO. Bundle inicial **382.98 kB**. Contrato en backend `70144c4`.

**Railway está configurado pero caído**: responde 502 en todas las rutas probadas. Siguen **sin integración real** el contenido (FE-MP-04), el catálogo (05), las motocicletas (06) y la autenticación (FE-MP-02, parcial). Cuando responda: `npm run cloud:check`.

Siguiente: FE-MP-07 (no iniciado).

[Implementación](LATEST_IMPLEMENTATION.md) · [Pruebas](TEST_RESULTS.md) · [Pendientes](PENDING_REVIEW.md)
