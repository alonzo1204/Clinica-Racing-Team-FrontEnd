# Última implementación: FE-MP-01

- Angular 22.3.4 (CLI/build/SSR 22.3.2), Material/CDK 22.3.5, TypeScript 6.0.3 strict + strictTemplates, Vitest 5.1.2, Playwright 1.66.1, ESLint 10.17.0 (angular-eslint 22.9.0), Prettier 3.10.3.
- Áreas `/`, `/account`, `/admin` con lazy loading; home prerender, privadas CSR, 404 SSR.
- `API_BASE_URL`, entornos, proxy de desarrollo, aliases, presupuestos.
- Tokens y temas base; logo web derivado del PNG oficial.
- Snapshot OpenAPI, validación y generación de cliente reproducible.
- CI (`quality`, `api-client`, `secrets`) y documentación.

Commit sugerido:

```text
feat(frontend): initialize Angular foundation and immersive experience architecture [FE-MP-01]
```
