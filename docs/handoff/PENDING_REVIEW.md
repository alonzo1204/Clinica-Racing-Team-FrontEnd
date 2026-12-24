# Pendientes y revisión

## Revisar de FE-MP-03

- Aprobar visualmente el encendido del logo y escuchar los sonidos (no verificados de oído; las pruebas usan un audio simulado).
- Probar en Safari, Firefox y móviles reales.
- Auditoría de accesibilidad con herramienta y lector de pantalla; medir LCP, INP y CLS.
- La secuencia completa del logo solo se aprecia en el showcase y, brevemente, en el loader. Decidir en FE-MP-04 si abre el hero público.

## Bloquea dar FE-MP-02 por cumplido

- **Integración real**: arrancar el backend, usar cuentas de prueba propias y ejecutar `npm run e2e:integration` (ver README). Falta confirmar CORS, `Set-Cookie`, rotación y logout.

## Riesgos para el backend o el despliegue

- **Límites por IP**: con `trust proxy` desactivado, detrás de un proxy inverso todos comparten los cupos (global 100, refresh 30 cada 15 min). Resolver en el backend antes de producción.
- Frontend y API deben compartir origen (cookies `SameSite=Strict`).
- Una respuesta de refresh perdida obliga a ingresar de nuevo.
- Sin `operationId` ni `tags` en el contrato. Actualizar el snapshot cuando MP-16 llegue a `main`.
- Cabeceras de seguridad (CSP, HSTS): pendientes del hosting (FE-MP-16/17).

## Fuera de alcance por ahora

Registro, recuperación, OTP e ingreso social (FE-MP-09). Cambio de contraseña, sesiones y `logout-all` de admin sin pantalla.

## Propietario

- SVG o AI del logo, variante clara e isotipo.
- Grabaciones de motor, videos y fotos con licencia.
- Hosting, dominio y protección de `main`.
