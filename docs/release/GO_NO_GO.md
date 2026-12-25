# GO / NO-GO (2026-12-24)

## Decisión: **NO-GO**

Frontend **implementado** y candidato a probarse en staging. **Staging no validado. Producción no autorizada.** No se puede cobrar.

«PASS» con datos simulados se refiere solo al frontend; ningún mock convierte en PASS algo que depende del backend.

| Criterio                    | Estado         | Evidencia                                                                                   |
| --------------------------- | -------------- | ------------------------------------------------------------------------------------------- |
| Build                       | PASS           | 390.30 kB (aviso 400, error 500)                                                            |
| CI                          | PASS           | CI #24 (`23b18ea`); [informe final](../handoff/FINAL_PROJECT_REPORT.md)                     |
| Seguridad del frontend      | PASS           | [Auditoría](../audit/SECURITY_AUDIT.md), `npm audit` 0, gitleaks sin hallazgos; sin pentest |
| Accesibilidad               | BLOCKED        | axe sin violaciones; faltan lector de pantalla y dispositivos reales                        |
| Rendimiento                 | BLOCKED        | Solo laboratorio; LCP de inicio 2.6 s; sin datos de campo                                   |
| Hosting                     | BLOCKED        | Sin contratar                                                                               |
| Dominio                     | BLOCKED        | Sin definir                                                                                 |
| HTTPS                       | BLOCKED        | Depende del hosting                                                                         |
| Proxy                       | BLOCKED        | Probado contra API ficticia; no en un despliegue                                            |
| Cookies                     | BLOCKED        | Sin verificar contra backend real                                                           |
| CORS                        | BLOCKED        | Sin verificar                                                                               |
| CSRF                        | BLOCKED        | El cliente envía la cabecera; sin verificar en servidor                                     |
| Railway                     | FAIL           | 404 «Application not found»                                                                 |
| Base de datos (vía backend) | BLOCKED        | Sin backend desplegado; migraciones sin aplicar en Railway según su documentación           |
| Integración real            | BLOCKED        | `e2e:integration` no ejecutado                                                              |
| Autenticación               | BLOCKED        | Solo simulada                                                                               |
| OTP                         | BLOCKED        | Correo y SMS sin activar                                                                    |
| Compras                     | BLOCKED        | Solo simuladas                                                                              |
| Pagos                       | BLOCKED        | Almacenamiento de comprobantes sin aprobar                                                  |
| Emisión                     | BLOCKED        | La hace el backend; sin probar                                                              |
| Permisos                    | BLOCKED        | Guards probados; autorización del servidor sin probar                                       |
| Sorteos                     | BLOCKED        | Sin probar; falta validación legal                                                          |
| Resultados                  | BLOCKED        | Sin probar; resultado externo no publicable                                                 |
| Conciliación                | BLOCKED        | Sin probar                                                                                  |
| Notificaciones              | BLOCKED        | Proveedores sin activar                                                                     |
| Ingreso social              | NOT APPLICABLE | Sin soporte del backend; fuera del primer lanzamiento                                       |
| PayCap                      | NOT APPLICABLE | En espera; revisión manual                                                                  |
| Contenido                   | BLOCKED        | [Lista del propietario](OWNER_CHECKLIST.md)                                                 |
| Revisión legal              | BLOCKED        | Pendiente                                                                                   |
| Observabilidad              | BLOCKED        | Logs del servidor listos; sin monitor ni recolección                                        |
| Rollback                    | BLOCKED        | [Procedimiento](ROLLBACK_GUIDE.md) sin ensayar                                              |

## Para pasar a GO

1. Backend desplegado y staging aislado.
2. `e2e:integration` y recorrido completo de compra, aprobación, emisión y sorteo con datos ficticios.
3. Proveedores activos, límites e imágenes resueltos.
4. Contenido y revisión legal.
5. Pruebas en dispositivos reales, monitor y ensayo de rollback.
6. Autorización expresa del propietario.
