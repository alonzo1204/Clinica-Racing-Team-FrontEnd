# Motion & Sound (requisito; se implementa en FE-MP-03)

Nada de esto existe todavía.

## Experiencia

Logo SVG animado con su geometría original; loader tipo tacómetro CRT; secuencia de encendido y aceleración; transiciones de página; hero con video de motos; animaciones de scroll; microinteracciones (botones, formularios, tarjetas, menús); skeletons; galerías; zoom de producto; 360° si hay recursos; contadores y barras de progreso; indicadores tipo instrumentación; revelación de tickets; presentación de ganadores; feedback de éxito y error.

## CRT Sound Engine

Servicio único: encendido, aceleración breve, confirmaciones, revelación de tickets, celebración. Apagado por defecto, se activa con interacción explícita, control visible y preferencia persistida. Nunca en navegación habitual ni en administración.

## Modos

**Racing Mode** (inmersivo) y **Street Mode** (ligero). Mismas funciones en ambos.

## Responsabilidades

| Pieza                          | Responsabilidad                                                         |
| ------------------------------ | ----------------------------------------------------------------------- |
| `ExperiencePreferencesService` | Modo, sonido, reduced motion; persistencia segura en SSR                |
| `MotionService`                | Decide si y cómo animar según preferencias; carga diferida de librerías |
| `SoundService`                 | Web Audio, carga diferida, desbloqueo por gesto, silencio por área      |
| `AnimatedLogoComponent`        | Animación del SVG oficial con alternativa estática                      |
| `BrandLoaderComponent`         | Loader ligado a carga real                                              |
| `PageTransitionComponent`      | Transiciones que no bloquean la navegación                              |
| `RacingProgressComponent`      | Progreso accesible (`role="progressbar"`)                               |

## Tecnología a evaluar, en este orden

CSS Animations, SVG, View Transitions API, Web Animations API, Intersection Observer, Web Audio API. GSAP/ScrollTrigger solo si lo nativo no basta. Three.js solo con necesidad justificada.

## Reglas

- Respetar `prefers-reduced-motion`; alternativas accesibles.
- Compatible con SSR; proteger APIs del navegador.
- No bloquear navegación ni añadir esperas artificiales.
- Priorizar `transform` y `opacity`; sin scroll forzado ni parallax excesivo.
- Video, imagen y audio con carga diferida y licencia adecuada.
- Objetivos: LCP ≤ 2.5 s, INP ≤ 200 ms, CLS ≤ 0.1.
