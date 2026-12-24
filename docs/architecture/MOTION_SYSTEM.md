# Motion & Sound (implementado en FE-MP-03)

## Preferencias (`core/experience/experience-preferences.ts`)

| Preferencia        | Inicial | Notas                                    |
| ------------------ | ------- | ---------------------------------------- |
| Modo               | Racing  | Street: movimiento corto y logo estático |
| Sonido             | Apagado | Solo se activa con un clic               |
| Volumen            | 0.5     |                                          |
| Reducir movimiento | No      | El ajuste del sistema siempre prevalece  |

Se guardan en `localStorage` (`crt-experience`) solo cuando el usuario cambia algo, y se leen tras la hidratación. `<html>` recibe `data-mode` y `data-motion` (`full`, `light`, `none`). Ambos modos tienen las mismas funciones.

## Movimiento

- CSS: `styles/base/_motion.scss` (`crt-fade-in`, `crt-rise-in`, `crt-scale-in`, `crt-stagger`, `crt-hover-lift`, sacudida de error). Con `none` o `prefers-reduced-motion` se anulan.
- `MotionService.animate()`: Web Animations API (`fade`, `reveal`, `scale`, `press`, `success`, `error`), cancelable.
- `appReveal`: Intersection Observer; no oculta contenido antes de animar.
- Navegación: View Transitions del router; sin soporte, navegación inmediata. Se omite con movimiento reducido y **al salir de contenido privado** (logout, sesión vencida).
- Foco: tras cambiar de página pasa a `#content` si la página no lo colocó.

No se usan GSAP ni Three.js.

## Logo y encendido

`AnimatedLogo` muestra el WebP oficial a través de máscaras `clip-path` (`logo-layers.ts`): seis segmentos del tacómetro, letras CRT y nombre, en 1.5 s. Las máscaras cortan por zonas transparentes y el último cuadro es la imagen original completa. Nada se vectoriza ni se redibuja. Con Street Mode o movimiento reducido es estático.

**Sustitución por SVG:** reemplazar en `animated-logo.html` las copias enmascaradas por los trazados del SVG con las mismas clases (`segment`, `letters`, `wordmark`) y retardos; tamaños, API y keyframes no cambian.

El encabezado usa el logo estático. La secuencia se ve en el loader y en el showcase; el hero público corresponde a FE-MP-04.

## Loader

`BrandLoader`: tacómetro SVG. `progress` (0 a 1) solo con progreso medible; si no, indeterminado. Hoy se usa al comprobar la sesión en la primera carga de un área privada. Aparece tras 150 ms mediante CSS y desaparece al terminar la navegación, sin esperas añadidas.

## Sonido (`sound.ts`, `sound-catalog.ts`, `sound-player.ts`)

- Web Audio; el reproductor se descarga al usarlo por primera vez.
- Eventos: `ENGINE_START`, `ENGINE_REV`, `ACTION_SUCCESS`, `ACTION_ERROR`, `TICKET_REVEAL`, `CELEBRATION`.
- Un sonido a la vez, espera mínima por evento, contexto cerrado al silenciar.
- Silencio en `/admin`. Sin sonido en carga, navegación ni autenticación.
- Hoy suenan: activar el sonido, pasar a Racing Mode y el showcase ("Encender" sincroniza motor y logo).

**Todos los sonidos son sintéticos y originales; no son grabaciones de motocicletas.** Para usar archivos licenciados, cambiar en el catálogo `source` a `{ kind: 'file', url, license }` (ruta aún sin probar con un archivo real).

## Objetivos, no medidos

LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1.
