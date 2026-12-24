# Pendientes y revisión

## Bloquea dar FE-MP-02 por cumplido

- **Integración real**: arrancar el backend, usar cuentas de prueba propias y ejecutar `npm run e2e:integration` (ver README). Falta confirmar CORS, `Set-Cookie`, rotación y logout contra el servidor.
- Revisar el CI remoto del commit, incluido el job `api-client` en Linux.

## Riesgos para el backend o el despliegue

- **Límites por IP**: con `trust proxy` desactivado, detrás de un proxy inverso todos comparten los cupos (global 100, refresh 30 cada 15 min). Cada recarga de un área privada consume un refresh. Resolver en el backend antes de producción.
- Frontend y API deben compartir origen (cookies `SameSite=Strict`).
- Una respuesta de refresh perdida obliga a ingresar de nuevo (detección de reutilización).
- Sin `operationId` ni `tags` en el contrato.
- Actualizar el snapshot cuando MP-16 llegue a `main`.
- Cabeceras de seguridad (CSP, HSTS) del sitio: pendientes del hosting (FE-MP-16/17).

## Fuera de alcance por ahora

Registro, recuperación y verificación OTP (FE-MP-09). Cambio de contraseña, sesiones y `logout-all` de admin: endpoints existentes sin pantalla.

## Propietario

- Entregar el logo original AI (disponible; no se vectorizó el PNG), variante clara e isotipo.
- Videos, fotos y audio con licencia. Hosting y dominio.
- Protección de `main` en GitHub.
