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

## FE-MP-02 (2026-12-24), propuestas para revisión

- **Cliente generado versionado.** El equipo de desarrollo no tiene Java, así que no se puede garantizar generarlo en cada entorno. El job `api-client` del CI lo regenera y falla si difiere.
- **Generación filtrada por ruta** (`openapi-generator.config.yaml`) y poda de modelos sin uso. El contrato no se modifica.
- **Servicio y store unificados** en `AuthSession`, para no duplicar la lógica de concurrencia entre áreas.
- **Web Locks + BroadcastChannel** entre pestañas, sin compartir tokens.
- **Mutaciones sin repetición** tras 401.
- **Aviso de presupuesto inicial de 350 a 400 kB** (error sigue en 500): HTTP y sesiones están en la raíz porque el interceptor es global. Inicial actual 353 kB (93 kB transferidos).

## Entrega por Git (2026-12-24, instrucción del propietario)

Cada FE-MP termina con commit y push automáticos, desde FE-MP-02. Sustituye la regla anterior de entrega manual. Condiciones en [CLAUDE.md](../../CLAUDE.md).

## Abiertas

- Hosting, dominio y proxy inverso.
- URL absoluta de API para peticiones hechas desde SSR (FE-MP-02/04).
