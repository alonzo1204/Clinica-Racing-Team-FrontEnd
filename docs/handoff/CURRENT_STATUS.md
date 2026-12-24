# Estado actual

**FE-MP-07 · Búsqueda y promociones** (2026-12-24): implementado y validado en local con **API simulada**. Publicado en `main`; pendiente de revisión externa. Ver el CI en GitHub Actions.

Buscador global en la cabecera (Ctrl/Cmd+K) y `/buscar`, promociones vigentes en `/promociones` y en el inicio, ahorro y vigencia en precios, cuenta regresiva reutilizable. Bundle inicial **385.48 kB**. Contrato en backend `70144c4`.

**Railway sigue caído**: `npm run cloud:check` responde 502 en `/health/ready`. Siguen **sin integración real** el contenido (FE-MP-04), el catálogo (05), las motocicletas (06), la búsqueda y las promociones (07) y la autenticación (FE-MP-02, parcial).

Siguiente: FE-MP-08 (no iniciado).

[Implementación](LATEST_IMPLEMENTATION.md) · [Pruebas](TEST_RESULTS.md) · [Pendientes](PENDING_REVIEW.md)
