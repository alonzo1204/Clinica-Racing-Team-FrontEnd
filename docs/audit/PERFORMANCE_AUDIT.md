# Rendimiento (FE-MP-16, 2026-12-24)

Laboratorio: Lighthouse (móvil simulado) sobre el build de producción en una máquina de desarrollo, con API **simulada** y datos ficticios. No son métricas de usuarios ni de producción. No hay INP de laboratorio; TBT es la referencia y varía mucho entre ejecuciones.

| Página             | Rendimiento antes → después | LCP antes → después | CLS   |
| ------------------ | --------------------------- | ------------------- | ----- |
| `/`                | 70 → 81–91                  | 4.1 s → 2.6 s       | 0     |
| `/productos`       | 82 → 94                     | 1.5 → 1.1 s         | 0.001 |
| `/productos/:slug` | 88 → 93                     | 3.3 → 2.3 s         | 0     |
| `/motocicletas`    | 79 → 90                     | 3.5 → 1.2 s         | 0     |
| `/sorteos`         | 85 → 74–96                  | 3.0 → 2.3 s         | 0     |
| `/contacto`        | 100 → 99                    | 1.3 → 1.1 s         | 0.002 |

Accesibilidad 100. Buenas prácticas 96–100 (los 404 son imágenes que el stub no tiene). SEO 100 en públicas; el login es `noindex` a propósito.

## Cambios

Compresión en el servidor SSR, `h1` del hero sin fundido, `sizes` del logo.

## Bundle

Inicial 390.30 kB (transferencia 103.21 kB), sin cambios. Presupuestos intactos: aviso 400, error 500 kB. **Quedan menos de 10 kB de margen.**

## Pendiente

- Inicio: LCP 2.6 s frente al objetivo de 2.5 s; TBT por encima de 200 ms en varias páginas (arranque de Angular).
- Imágenes del backend con `no-store`: se descargan en cada visita y consumen el límite por IP.
- Medir con datos, fotos, red y dispositivos reales (LCP, INP, CLS de campo).
- Sin sondeos ni fugas halladas: suscripciones y temporizadores se liberan.
