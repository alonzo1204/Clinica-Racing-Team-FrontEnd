# Última implementación: FE-MP-14

Centro financiero (CSR, diferido). Sin dependencias nuevas; cliente generado `admin-finance`.

| Ruta (`/admin/finanzas`) | Contenido                                        | Permiso                                 |
| ------------------------ | ------------------------------------------------ | --------------------------------------- |
| `/`                      | Integraciones y resumen por sorteo y moneda      | `finance.read`                          |
| `/pagos[/:id]`           | Bandeja, comprobante, revisar, rechazar, aprobar | `purchase.read`, `payment.*`            |
| `/movimientos`           | Movimientos y registro manual                    | `finance.read`, `payment.verify`        |
| `/excepciones`           | Casos de revisión                                | `finance.read`, `payment.reconcile`     |
| `/conciliacion`          | Conciliación y OCR, solo lectura                 | `finance.read`, `payment.evidence.read` |
| `/metodos`               | Métodos de pago y compra en línea por sorteo     | `payment.method.*`                      |

- Solo un `approvalId` del servidor se muestra como aprobado. La misma decisión repetida usa la misma clave.
- Comprobante: blob privado con token, `object URL` liberada; sin caché ni SSR.
- Sin cálculos ni coincidencias en el navegador; importes por moneda como llegan.
- PayCap: se muestra el estado del servidor (`STANDBY`). Sin integración directa.

```text
feat(frontend): implement financial operations and payment reconciliation [FE-MP-14]
```
