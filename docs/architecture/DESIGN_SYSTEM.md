# Design System (preliminar)

Concepto: **Premium Motorsport Immersive Experience**. Identidad propia; Material/CDK personalizado, sin aspecto de plantilla. Implementación completa en FE-MP-03.

## Tokens (`src/styles/themes/_tokens.scss`)

| Token             | Valor     | Uso                             |
| ----------------- | --------- | ------------------------------- |
| Racing Red        | `#ED0712` | Protagonista: acciones, acentos |
| Performance Green | `#009B39` | Acento secundario, foco         |
| Carbon Black      | `#101114` | Fondo público                   |
| Graphite          | `#202329` | Superficies oscuras             |
| Titanium Silver   | `#A6ADB7` | Texto secundario sobre oscuro   |
| Ice White         | `#F5F5F7` | Texto sobre oscuro, fondo admin |

Tipografías: Barlow Condensed (títulos) e Inter (texto), aún no autohospedadas.

## Temas

`data-theme="dark"`: público y cliente. `data-theme="light"`: administración. Mobile first (`from-tablet`, 48rem).

## Contraste (WCAG 2.2 AA)

- Rojo sobre Carbon no llega a 4.5:1: usarlo en texto grande, gráficos o fondos, no en texto pequeño.
- Texto sobre rojo: blanco puro `#FFF`, no Ice White.
- Verde sobre fondos claros no llega a 4.5:1: no usarlo para texto pequeño.

Obligatorio además: foco visible, enlace para saltar al contenido, teclado completo, objetivos táctiles de 24px o más.

## Angular Material

Tema en `themes/_material.scss`, sobrescrito con los tokens CRT. Las etiquetas enfocadas y los botones de texto usan el color de texto, no rojo.

## Logo

- Original: `docs/branding/logo-oficial.png` (1920×1080, transparente). No editar.
- Web: `public/assets/branding/logo-crt-{320,640,1280}.webp` (recorte de margen y redimensión) y `public/favicon.png`.
- El texto "CLINICA RACING TEAM" es blanco: **solo sobre fondo oscuro**.
- Los tonos del archivo no coinciden exactamente con los tokens.

El propietario dispone del original AI, aún no entregado. No vectorizar el PNG.

Pendiente del propietario: entregar el AI o exportar SVG (necesario para animarlo sin redibujar), variante para fondo claro, isotipo legible para favicon y valores de color corporativos.
