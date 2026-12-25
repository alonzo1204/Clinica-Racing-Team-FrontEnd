# Última implementación: FE-MP-15

Operación y analítica (CSR, diferido). Sin dependencias nuevas ni sondeo; cliente generado `admin-operations`.

| Ruta (`/admin`)         | Contenido                                                                 | Permiso          |
| ----------------------- | ------------------------------------------------------------------------- | ---------------- |
| `/automation`           | Procesos, ejecuciones e historial; pausar, ejecutar, reintentar, cancelar | `automation.*`   |
| `/automation/monitoreo` | Cola, procesos, integraciones, incidentes, Telegram                       | `automation.*`   |
| `/notificaciones`       | Correo y SMS: resumen, estados y reintento                                | `delivery.*`     |
| `/analytics`            | Interacciones por periodo, búsquedas y promociones                        | `analytics.read` |

- Toda orden pide motivo (salvo reenvíos, que el contrato no admite), confirmación, una sola a la vez y sin repetición automática.
- Procesos sensibles o desconocidos: sin ejecutar ni reintentar. El contenido de una ejecución nunca se lee.
- «Enviado» no se presenta como entregado; salud solo según lo que informa el servidor.
- El inicio del panel muestra la cola si hay `automation.read`.

```text
feat(frontend): implement automation command center and business analytics [FE-MP-15]
```
