# Design System

**CRT Immersive Motorsport Experience** (FE-MP-03). Deportivo y técnico, sin aspecto de plantilla ni neón.

## Tokens (`src/styles/themes/_tokens.scss`)

| Marca             | Valor     | Uso                             |
| ----------------- | --------- | ------------------------------- |
| Racing Red        | `#ED0712` | Acciones primarias, acentos     |
| Performance Green | `#009B39` | Acento del portal cliente, foco |
| Carbon Black      | `#101114` | Fondo público y encabezados     |
| Graphite          | `#202329` | Superficies oscuras             |
| Titanium Silver   | `#A6ADB7` | Texto secundario sobre oscuro   |
| Ice White         | `#F5F5F7` | Texto sobre oscuro, fondo claro |

Además: tipografía, espaciado, radios, bordes, sombras, gradiente, duraciones, easing, estados, tamaño táctil y z-index (`--crt-*`). Breakpoints en `abstracts/_breakpoints.scss` (48rem y 64rem).

## Temas

`data-theme`: `dark` (público), `customer` (portal, acento verde) y `light` (administración, encabezado oscuro por el texto blanco del logo). No hay tema oscuro de administración.

Semánticos: `--crt-surface`, `-surface-raised`, `-text`, `-text-muted`, `-border`, `-border-strong`, `-danger-text`, `-success-text`, `-focus`, `-accent`.

## Contraste (calculado, WCAG 2.2 AA)

| Par                                  | Ratio     |
| ------------------------------------ | --------- |
| Texto principal (oscuro y claro)     | 17.3      |
| Texto secundario (oscuro / claro)    | 7.0 / 7.5 |
| Error (`#FF7077` / `#B3050D`)        | 5.9 / 6.6 |
| Éxito (`#3FCF70` / `#006E29`)        | 7.8 / 5.9 |
| Blanco sobre rojo (normal / hover)   | 4.5 / 6.2 |
| Borde de control y foco (no textual) | 3.6 o más |

El rojo de marca no se usa en texto pequeño sobre fondo oscuro.

## Tipografía

Saira variable (títulos: 800–900, ancho 110–115 %, cursiva) y Manrope variable (texto). WOFF2 autohospedados, subconjunto latino, `font-display: swap`, precarga de Manrope y Saira cursiva. Licencias SIL OFL 1.1 junto a los archivos en `public/assets/fonts`. Origen: paquetes `@fontsource-variable` (copiados, no son dependencias).

## Fotografías y flyers (rediseño de diciembre de 2026)

`public/assets/photos` (640 y 1280 px, WebP), con autor y licencia en `credits.json`, visibles en `/creditos`. Son decorativas: nunca se presentan como un producto en venta; las fotos reales se cargan desde el panel. Los flyers son HTML sobre foto (portada, banda y banner por sección), así el texto sigue siendo accesible. Todo movimiento automático se puede pausar y se apaga con movimiento reducido.

## Componentes (`src/app/shared/ui`)

| Componente                       | Selector / uso                                                                                                  |
| -------------------------------- | --------------------------------------------------------------------------------------------------------------- |
| `CrtButton`                      | `button[appCrtButton]`: `primary`, `secondary`, `ghost`, `icon` (CrtIconButton); `loading`, `state`, `disabled` |
| `CrtCard`                        | `app-crt-card` (`interactive`)                                                                                  |
| `CrtBadge`, `CrtAlert`           | tonos con texto, no solo color                                                                                  |
| `CrtSectionHeading`              | nivel 1 o 2                                                                                                     |
| `CrtSkeleton`                    | decorativo (`aria-hidden`)                                                                                      |
| `CrtEmptyState`, `CrtErrorState` | estados de sección o página                                                                                     |
| `CrtDialog`                      | `<dialog>` nativo                                                                                               |
| `ToastService` + `CrtToaster`    | los errores no se cierran solos                                                                                 |
| `RacingProgress`                 | CrtProgress y barra segmentada; indeterminado sin valor                                                         |
| `AnimatedLogo`, `BrandLoader`    | ver [MOTION_SYSTEM.md](MOTION_SYSTEM.md)                                                                        |
| `ExperienceControls`             | modo, movimiento                                                                                                |
| `Reveal`, `CountUp`              | aparición al hacer scroll, contador                                                                             |

**CrtInput** es `mat-form-field` con tokens: envolverlo no aportaba. Los estados hover, foco, activo, deshabilitado, carga, error y éxito viven en cada componente.

Material se personaliza solo con sus variables públicas (`--mat-*`), sin selectores internos.

## Showcase

`/dev/design-system`, solo en desarrollo: `npm start` y abrir `http://localhost:4200/dev/design-system`. En producción `dev.routes.ts` está vacío (el reemplazo de archivo solo existe en `development`); una prueba E2E exige 404. En el servidor de desarrollo la página responde con estado 404 por la regla `**` de SSR, pero se muestra.

## Logo

- Original: `docs/branding/logo-oficial.png` (1920×1080). Copia idéntica del propietario en `branding-source/` (ignorada por Git). No editar.
- Web: `public/assets/branding/logo-crt-{320,640,1280}.webp` (17, 40 y 94 kB) y `public/favicon.png`.
- El texto "CLINICA RACING TEAM" es blanco: solo sobre fondo oscuro.

Pendiente del propietario: SVG oficial (o AI), variante para fondo claro, isotipo para favicon y colores corporativos.

## Web pública (FE-MP-04)

- Estilos comunes (`.cta`, `.cards`, `.band`, `.point`, `.prose`) en `public-content.scss`, cargados con el layout público.
- `app-crt-media`: imagen con proporción fija, `srcset`, carga diferida y reserva si falta. `priority` solo para la imagen LCP.
- `app-crt-lightbox`: `<dialog>` nativo, flechas, Escape y ampliación.
- Hero sin foto publicada: composición abstracta con tokens. Sin fotos, videos ni recursos de terceros incorporados.
