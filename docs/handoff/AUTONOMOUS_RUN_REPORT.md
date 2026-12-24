# Informe de la ejecución autónoma FE-MP-09 → 11 (2026-12-24)

Las tres etapas están publicadas en `main` con CI en verde. **Todo se validó contra una API simulada: nada está probado contra un backend real.**

Repositorio: <https://github.com/alonzo1204/Clinica-Racing-Team-FrontEnd>. Los enlaces de commit son `/commit/<sha>`.

## Por etapa

| Etapa            | FE-MP-09                                        | FE-MP-10                              | FE-MP-11                               |
| ---------------- | ----------------------------------------------- | ------------------------------------- | -------------------------------------- |
| Estado           | Implementado; social bloqueado                  | Implementado                          | Implementado, no apto para cobrar aún  |
| Funcionalidades  | Registro, recuperación, verificación, seguridad | Listado, detalle, premios, resultados | Compra, comprobante, estado, consulta  |
| Commit principal | [`cf5a3fb`][c9]                                 | [`2e67ba1`][c10]                      | [`5d5de48`][c11]                       |
| Correcciones     | [`22bbd85`][c9b], [`ba3cfbc`][c9c]              | —                                     | —                                      |
| Rama y push      | `main`, verificado                              | `main`, verificado                    | `main`, verificado                     |
| CI               | Verde al tercer intento                         | Verde                                 | Verde                                  |
| Unitarias        | 186/186                                         | 190/190                               | 193/193                                |
| E2E simuladas    | 97/98 y la corregida 18/18                      | 102/103 y la corregida 15/15          | 111/111                                |
| Integración real | No                                              | No                                    | No                                     |
| Bundle inicial   | 389.53 kB                                       | 389.57 kB                             | 389.50 kB                              |
| Bloqueos         | Sin OAuth en el contrato; Railway 502           | Railway 502                           | Railway 502; sin PayCap en el contrato |

[c9]: https://github.com/alonzo1204/Clinica-Racing-Team-FrontEnd/commit/cf5a3fb
[c9b]: https://github.com/alonzo1204/Clinica-Racing-Team-FrontEnd/commit/22bbd85
[c9c]: https://github.com/alonzo1204/Clinica-Racing-Team-FrontEnd/commit/ba3cfbc
[c10]: https://github.com/alonzo1204/Clinica-Racing-Team-FrontEnd/commit/2e67ba1
[c11]: https://github.com/alonzo1204/Clinica-Racing-Team-FrontEnd/commit/5d5de48

FE-MP-08 quedó validada antes de empezar (`55e91f6`, `9edeeb4`, CI verde).

El CI de FE-MP-09 falló dos veces: un falso positivo de gitleaks (contraseña inventada de una prueba; se ignora solo esa huella en `.gitleaksignore`, sin reescribir historia) y una prueba de admin inestable.

El commit de este informe (`144f9e7`) también falló en CI por la misma prueba de admin (FE-MP-08): seguía antes de cerrarse el diálogo. Ahora espera el cierre en cada caso (80/80 en 10 repeticiones).

## Estado final

- **Railway**: `health/ready` responde **502** en las comprobaciones. No se envió nada más ni se modificó infraestructura.
- **Ingreso social**: Google, Facebook y Apple **bloqueados**; el backend no tiene endpoints. No hay botones.
- **`EMAIL_OTP`**: implementado (6 dígitos). **`EMAIL_LINK`**: implementado; es un código de 43 caracteres que se pega, no un enlace. **`SMS_OTP`**: implementado para teléfono y consulta de compra; no se sabe si hay proveedor configurado.
- **Modos de sorteo**: `INTERNAL_DRAW` y `EXTERNAL_RESULT` se muestran. `INCREMENTAL_POOL` y `LEGACY` no se publican en el sorteo y la compra no depende de ellos en el frontend.
- **Compra**: cliente registrado e invitado.
- **Validación de pagos**: manual por el organizador, reflejada como estados. La automática no está expuesta al cliente. Nada se aprueba por subir un archivo.

## Pendiente del backend

Endpoints OAuth; edición de perfil y lista de sesiones; disponibilidad de canales e intentos restantes; boletos disponibles, método y evidencia del sorteo; recuperar el pago de un invitado; términos en el registro; PayCap.

## Riesgos de seguridad y operación

- Sin integración real no está comprobado CSRF, `Origin`, cookies, idempotencia ni permisos.
- El invitado que recarga pierde la posibilidad de pagar su reserva.
- Los límites por IP del backend pueden agotarse con el SSR y las imágenes (ver [PENDING_REVIEW.md](PENDING_REVIEW.md)).
- Cabeceras CSP y HSTS pendientes del hosting.

## Pendiente del propietario

1. Levantar el backend en Railway (revisar logs, variables y puerto) o dar un entorno aislado con cuentas de prueba.
2. Probar la compra completa allí **antes de habilitar cobros**.
3. Configurar proveedor de correo y SMS, y definir `CRT_API_ORIGIN`, `PUBLIC_SITE_ORIGIN` y `NG_ALLOWED_HOSTS`.
4. Revisar diseño y textos legales con contenido real.
5. `angular.json` tiene un cambio local tuyo (`analytics: false`) que no se incluyó en ningún commit.

## ¿Listo para FE-MP-12?

Para desarrollarla, sí: el contrato ya publica listado de compras, boletos, reenvío y reclamo de compras de invitado, y la compra deja la base. Para darla por cumplida hace falta la integración real. **FE-MP-12 no se inició.**
