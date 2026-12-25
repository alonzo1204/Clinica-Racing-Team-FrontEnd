# Informe de la ejecución autónoma FE-MP-12 → 15 (2026-12-24)

Las cuatro etapas están publicadas en `main` con CI en verde. **Todo se validó contra una API simulada: nada está probado contra un backend real. El sistema no está apto para producción ni para cobros reales.** FE-MP-16 y 17 no se iniciaron.

## Por etapa

| Etapa            | FE-MP-12           | FE-MP-13                   | FE-MP-14                   | FE-MP-15           |
| ---------------- | ------------------ | -------------------------- | -------------------------- | ------------------ |
| Estado           | Implementado       | Implementado               | Implementado               | Implementado       |
| Commit           | [`896add4`][c12]   | [`105fff3`][c13]           | [`cf8cffe`][c14]           | [`2008da3`][c15]   |
| Rama y push      | `main`, verificado | `main`, verificado         | `main`, verificado         | `main`, verificado |
| CI               | #17 verde          | #18 verde                  | #19 verde                  | #20 verde          |
| Unitarias        | 198/198            | 201/201                    | 204/204                    | 206/206            |
| E2E simuladas    | 116/116            | 121/122 y la corregida 6/6 | 125/126 y la corregida 4/4 | 131/131            |
| Bundle inicial   | 389.50 kB          | 389.52 kB                  | 390.00 kB                  | 390.30 kB          |
| Integración real | No                 | No                         | No                         | No                 |
| Bloqueos         | Railway 502        | Railway 502                | Railway 502; sin PayCap    | Railway 502        |

[c12]: https://github.com/alonzo1204/Clinica-Racing-Team-FrontEnd/commit/896add4
[c13]: https://github.com/alonzo1204/Clinica-Racing-Team-FrontEnd/commit/105fff3
[c14]: https://github.com/alonzo1204/Clinica-Racing-Team-FrontEnd/commit/cf8cffe
[c15]: https://github.com/alonzo1204/Clinica-Racing-Team-FrontEnd/commit/2008da3

Presupuestos sin cambios (aviso 400 kB, error 500 kB).

## Funcionalidades, rutas, endpoints y permisos

| Etapa | Funcionalidades                                                                  | Rutas                                                                        | Endpoints (`/api/v1`)                                                                                   | Permisos                                                                                                        |
| ----- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| 12    | Compras propias, detalle, boletos digitales, reclamo, reenvío                    | `/account/compras[/:id]`, `/account/tickets`, `/account/reclamar`            | `/customer/purchases/**`, `/customer/access/**`                                                         | Sesión de cliente                                                                                               |
| 13    | Sorteos, premios, bases, transiciones, cierre, sorteo, participantes, auditoría  | `/admin/raffles/**`                                                          | `/admin/raffles/**`, `/admin/purchases`, `/participants`, `/customers/{id}`, `/audit`                   | `event.*`, `winner.manage`, `ticket.manage`, `purchase.read`, `participant.read`, `customer.read`, `audit.read` |
| 14    | Pagos, comprobantes, aprobación, movimientos, excepciones, conciliación, métodos | `/admin/finanzas/**`                                                         | `/admin/purchases/**`, `/payments/**`, `/payment-*`, `/reconciliation-results`, `/evidence-extractions` | `finance.read`, `purchase.read`, `payment.*`                                                                    |
| 15    | Procesos, ejecuciones, monitoreo, incidentes, correo/SMS, Telegram, analítica    | `/admin/automation[/monitoreo]`, `/admin/notificaciones`, `/admin/analytics` | `/admin/automation/**`, `/operations/**`, `/deliveries/**`, `/analytics/**`                             | `automation.*`, `delivery.*`, `analytics.read`                                                                  |

## Estado final

- **Railway**: `health/ready` responde **502** al inicio y al final. No se envió nada más ni se modificó infraestructura, base de datos ni el backend.
- **Portal de clientes**: cuenta, compras, reclamo y reenvío implementados. Falta probar propiedad, OTP y límites.
- **Boletos**: se muestran por compra; son una copia visual sin QR ni valor oficial. No hay lista global en la API.
- **Administración de sorteos**: completa según el contrato. El resultado externo queda pendiente en el backend y no se puede publicar.
- **Selección de ganadores**: la hace solo el servidor; exige exactamente un premio activo. El navegador no elige nada.
- **Financiero**: bandeja, revisión y aprobación; solo un `approvalId` del servidor se muestra como aprobado. No se aprobó ningún pago real.
- **Conciliación y OCR**: solo lectura, sin cálculos en el navegador.
- **PayCap**: sin contrato ni integración directa; solo se muestra el estado que informa el servidor.
- **Telegram**: historial y estado de alertas; sin tokens ni mensajes desde el frontend. No se sabe si está configurado.
- **Correo y SMS**: estados y reintento de fallos conocidos. «Enviado» no significa entregado. No se envió nada.
- **Analítica**: interacciones, búsquedas y promociones. La API no da ventas, ingresos ni exportaciones comerciales; los importes aprobados se ven por sorteo en Finanzas.

## Pendientes del backend

- Volver a estar disponible (502).
- Publicar en el contrato la anulación de movimientos y `RELEASE`, o retirarlas.
- Esquemas de respuesta para automatización, proveedores, conciliación y OCR.
- Lista de boletos del cliente, totales y búsquedas, métricas comerciales.
- Confirmación y publicación de resultados externos; endpoints OAuth; contrato de PayCap.

## Riesgos de seguridad

- Permisos, aislamiento entre clientes, CSRF, idempotencia, concurrencia y emisión **sin verificar** contra el backend. Los guards del frontend no son el control de acceso.
- Límites por IP e imágenes `no-store` (ver [pendientes](PENDING_REVIEW.md)).
- CSP y HSTS pendientes del hosting.

## Pendientes del propietario

- Revisar los logs de Railway y preparar un entorno aislado con cuentas de prueba.
- Aprobar diseños de boleto digital y paneles; contenido, logo vectorial, hosting, dominio y protección de `main`.
- `angular.json` (`analytics: false`) sigue como cambio local sin commit.

## Preparación para FE-MP-16

El código está listo para la auditoría: `main` en verde y decisiones en [DECISIONS.md](../planning/DECISIONS.md). Conviene tener antes el backend aislado, porque auditar seguridad y flujos financieros solo con la API simulada no basta.
