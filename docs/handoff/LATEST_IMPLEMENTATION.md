# Última implementación: FE-MP-09

Portal de clientes (CSR, noindex, diferido). Sin dependencias nuevas. Cliente generado `account`.

| Ruta bajo `/account` | Contenido                                      |
| -------------------- | ---------------------------------------------- |
| `/`                  | Perfil (solo lectura) y estado de verificación |
| `/login`             | Ingreso, con enlaces a registro y recuperación |
| `/registro`          | Código al correo y creación de la cuenta       |
| `/recuperar`         | Código al correo y contraseña nueva            |
| `/verificacion`      | Verificar o cambiar correo y teléfono          |
| `/seguridad`         | Cambiar contraseña y cerrar todas las sesiones |

## Canales

- `EMAIL_OTP` (6 dígitos) y `EMAIL_LINK` para registro, recuperación y correo. `EMAIL_LINK` **no envía un enlace**: envía un código de 43 caracteres que se pega en la página.
- `SMS_OTP` solo para teléfono. El contrato no dice si el SMS está configurado.

## Seguridad

- El código nunca va en la URL, almacenamiento, registros ni analítica.
- Registro y recuperación van sin token y no revelan si la cuenta existe.
- Un 401 por código o contraseña errónea no refresca ni cierra la sesión.
- Tras cambiar contraseña o contacto se descarta la sesión en todas las pestañas, sin llamar a logout.

```text
feat(frontend): implement customer portal, social login and account verification [FE-MP-09]
```
