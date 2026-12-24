# Alcance del frontend CRT

Aprobado en FE-MP-00. La fuente de negocio es el `PROJECT_SCOPE.md` del backend (V2.2); este documento resume lo que el frontend implementará.

## Áreas

| Área                 | Ruta       | Render          |
| -------------------- | ---------- | --------------- |
| Web pública          | `/`        | Prerender o SSR |
| Portal del cliente   | `/account` | CSR             |
| Panel administrativo | `/admin`   | CSR             |

## Módulos futuros

- Web institucional y CMS administrable.
- Servicios, proyectos y galería.
- Catálogo de productos (disponible o agotado) y de motocicletas nuevas y usadas; contacto por WhatsApp.
- Buscador y promociones.
- Clientes registrados e invitados.
- Ingreso social solo para clientes: Google, Facebook y Apple (ampliación aprobada por el propietario en FE-MP-03; se implementa en FE-MP-09 con el backend).
- Verificación de cuenta: enlace por correo, OTP por correo y OTP por SMS.
- Sorteos presenciales y virtuales; tickets según las modalidades del backend.
- Compras, comprobantes y tickets privados.
- Validación manual y automática de pagos, y conciliación.
- Selección interna y publicación de resultados externos.
- Telegram y automatizaciones.
- Dashboard administrativo; roles, permisos y auditoría.

## Exclusiones

Carrito, suscripciones, membresías, duplicación de tickets, pagos parciales, ERP de taller, citas, logística, campañas masivas de correo y pases QR de ingreso presencial.

## Condicionado

PayCap: solo con un contrato técnico verificable. El backend lo mantiene en STANDBY. No simular integraciones.

## Requisito transversal

Experiencia inmersiva de motorsport: [MOTION_SYSTEM.md](../architecture/MOTION_SYSTEM.md) y [DESIGN_SYSTEM.md](../architecture/DESIGN_SYSTEM.md).
