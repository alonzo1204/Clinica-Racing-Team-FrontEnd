# Brechas de integración (FE-MP-16, 2026-12-24)

## Backend en la nube

`GET https://clinica-racing-team-backend-production.up.railway.app/health/ready` → **404 «Application not found»** (`x-railway-fallback: true`), igual en `/api/v1`. Antes respondía 502. Ahora el dominio no está asociado a ningún servicio de Railway. No se modificó infraestructura. **Integración real: bloqueada.** No existe un entorno aislado autorizado, así que `e2e:integration` no se ejecutó.

## Contrato

Actualizado de `70144c4` a `090703b` (`main` del backend). Cambios aplicados: `POST /admin/payment-movements/{id}/void`, estado `VOIDED`, acción `RELEASE`, 429 en el login administrativo. Sin verificar que coincida con ningún despliegue. La guía del backend indica que `EMAIL_LINK` envía un código para pegar, que es lo que la web ya pedía.

## Sin soporte del backend

| Brecha                                                            | Efecto                                           | ¿Bloquea lanzar?                |
| ----------------------------------------------------------------- | ------------------------------------------------ | ------------------------------- |
| Sin permiso de pago recuperable para invitados                    | Si recargan la página no pueden pagar la reserva | Sí, para vender a invitados     |
| Sin OAuth                                                         | Sin ingreso con Google, Facebook o Apple         | No                              |
| Correo (Resend) y SMS (Twilio) sin activar                        | No se puede registrar, verificar ni recuperar    | Sí                              |
| Almacenamiento de producción (R2) sin aprobar                     | Comprobantes y cargas responden 503              | Sí                              |
| PayCap en espera                                                  | Revisión manual de pagos                         | No, con proceso manual definido |
| Imágenes `no-store` y límite de 100 peticiones por IP cada 15 min | Una galería agota el cupo                        | Sí                              |
| Sin esquema en automatización, proveedores, conciliación y OCR    | Validación campo a campo                         | No                              |
| Sin lista de boletos propia, totales ni búsquedas                 | Funciones ausentes                               | No                              |
| Resultado externo sin confirmación ni publicación                 | Solo sorteo interno publica                      | Según la modalidad              |

## Por verificar con backend aislado

Cookies, CORS y `Origin`; CSRF; rotación y revocación; permisos y propiedad; OTP y límites; compra, comprobante, aprobación, anulación y emisión; sorteo; automatizaciones y entregas; imágenes, SSR y sitemap con contenido real.
