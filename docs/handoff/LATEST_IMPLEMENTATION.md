# Última implementación: FE-MP-02

- Cliente generado filtrado por ruta, versionado, con adaptadores `AdminAuthApi`, `CustomerAuthApi`, `PublicApi`.
- Interceptores de errores, autenticación y resiliencia.
- `AdminSession` y `CustomerSession` (refresh single-flight, Web Locks entre pestañas), guards y `permissionGuard`.
- Pantallas de login, acceso denegado, sesión expirada y servicio no disponible (Material + tokens CRT).
- Gateway de prueba para E2E y prueba de integración real opcional.

Detalle: [ARCHITECTURE.md](../architecture/ARCHITECTURE.md). Sin dependencias nuevas.

Incluye además la política de entrega automática por Git. Commit:

```text
feat(frontend): implement typed API client and secure authentication [FE-MP-02]
```
