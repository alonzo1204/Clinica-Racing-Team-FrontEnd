# Checkpoint del pipeline final (FE-MP-16 → 17)

Si se pierde el contexto, continuar desde aquí. No repetir lo marcado como hecho.

## Punto de partida (2026-12-24)

- `main` en `62ffba8`, igual a `origin/main`; CI #21 verde. `npm audit`: 0.
- Cambio local del propietario, **no incluir en commits**: `angular.json` (`analytics: false`).
- Railway: `404 Application not found` (`x-railway-fallback`) en todas las rutas. Antes 502.
- Backend `main`: `090703b` (contrato fijado en `70144c4`). Cambios: anular movimientos, `VOIDED`, `RELEASE`, 429 en login admin, `EMAIL_LINK` envía un código. Sin OAuth ni recuperación del permiso de pago del invitado.
- Sin Docker, `gh` ni Java en el equipo.

## FE-MP-16

Hecho: contrato `090703b` y cliente regenerado (JDK 21 portátil en el scratchpad); anulación de movimientos, `VOIDED`, `RELEASE`; `e2e/quality.spec.ts` (axe + 320 px) en verde; revisión visual 390/1440 con 4 defectos corregidos.

Hecho además: rendimiento, seguridad, navegadores, informes en `docs/audit`, handoff. `npm run check` OK (207), `npm run e2e` 135/135.

Publicado: `e841b7a`, CI #22 verde.

## FE-MP-17

Validado en local: `check` (211 unitarias), `e2e` 141/141, `npm audit` 0, gitleaks sin hallazgos. Docker sin probar en local.

Bloqueos: backend no desplegado; decisión NO-GO.

Publicado: `7dec1c8` y `23b18ea`; CI #24 correcto. **Pipeline terminado.** Sin acciones pendientes del pipeline.
