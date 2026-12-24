# Decisiones técnicas

## FE-MP-01 (2026-12-24), propuestas para revisión

- **Angular 22.3, TypeScript 6.0, Vitest 5, Node 24.** Compatibilidad verificada con `engines` y `peerDependencies`. Sin zone.js (predeterminado).
- **URL de API en build** (`src/environments`), relativa `/api/v1`. Asume mismo origen con proxy inverso: las cookies de refresco son `SameSite=Strict` y `__Host-`.
- **Render:** home prerender, áreas privadas CSR, resto SSR con estado 404.
- **Material/CDK instalado, aún sin uso.** El tema se define en FE-MP-03.
- **Tipografías sin instalar.** Barlow Condensed e Inter se declaran con fallback; autohospedaje en FE-MP-03.
- **Cliente OpenAPI:** generator 7.29.0 fijado en `openapitools.json`, salida ignorada por Git mientras nada la importe. FE-MP-02 decide si se versiona.
- **Validación del contrato** con `@readme/openapi-parser` (no requiere Java) más huella SHA-256 en `contract.lock.json`.
- **Sin carpetas vacías:** `guards`, `interceptors`, `auth`, `shared` y `public/assets/{images,icons,audio,video}` se crean cuando tengan contenido.
- **LF en todo el repositorio** (`.gitattributes`) para que la huella del contrato y Prettier coincidan en Windows y CI.
- **Secretos:** gitleaks en CI, sobre todo el historial.

## Abiertas

- Hosting, dominio y proxy inverso.
- URL absoluta de API para peticiones hechas desde SSR (FE-MP-02/04).
- Versionado del cliente generado (FE-MP-02).
