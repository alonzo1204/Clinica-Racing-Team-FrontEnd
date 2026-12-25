# UX y accesibilidad (FE-MP-16, 2026-12-24)

Objetivo: WCAG 2.2 AA. **No se declara conformidad.**

## Automatizado

`e2e/quality.spec.ts` (queda en CI): axe con reglas A y AA sobre 61 rutas públicas, de cuenta y de administración, más reflujo a 320 px y ausencia de estados de error. Resultado final: sin violaciones ni desbordamiento. Lighthouse accesibilidad: 100 en las páginas medidas.

Cubierto además por otras pruebas: teclado en login, combobox del buscador, cierre con Escape y retorno del foco, menú móvil, movimiento reducido, sonido apagado por defecto.

## Visual

Capturas a 390 y 1440 px de 24 pantallas; comprobación de desbordamiento a 360, 390, 768, 1024, 1440 y 1920 px. Los defectos hallados están en la [auditoría funcional](FINAL_FUNCTIONAL_AUDIT.md). Identidad, tokens y logo oficial sin cambios.

## Navegadores (Playwright en Windows)

| Motor    | Resultado                                                                                                                                                                                                                             |
| -------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Chromium | 135/135                                                                                                                                                                                                                               |
| Firefox  | Suite completa correcta (un `timeout` aislado en checkout, correcto al repetir)                                                                                                                                                       |
| WebKit   | Páginas públicas 61/61 con movimiento reducido. Los flujos con sesión no son verificables: WebKit no guarda cookies `Secure` en `http://localhost`. Con transiciones de vista, el WebKit de Playwright para Windows cierra la pestaña |

Emulación de escritorio: **no equivale a dispositivos reales**.

## Manual pendiente

Lector de pantalla (NVDA y VoiceOver); iPhone y Android reales, incluidas transiciones de vista en Safari; zoom de texto del navegador; contraste sobre fotografías reales; escuchar los sonidos; revisión de textos por el propietario.
