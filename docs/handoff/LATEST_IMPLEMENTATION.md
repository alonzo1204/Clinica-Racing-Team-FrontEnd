# Última implementación: rediseño visual

- Tipografía y estilo nuevos; fotos libres acreditadas en `/creditos`.
- Portada: carrusel de flyers, banda de flyers, accesos con foto, pasos del sorteo.
- Banner por sección y animaciones al desplazar.
- Panel: inicio por tareas y ayuda en cada pantalla.
- `npm run demo` con datos ficticios (`demo/`).

```text
feat(frontend): redesign the site with photography, flyers and a simpler admin
```

## Segunda ronda (2026-12-25)

- Header: logo oficial grande con encendido, cuatro enlaces y panel "Más" con fotos; fijo en escritorio.
- Flyer grande por sección con tres fotos rotando y botón de pausa; dos flyers cruzados al pie.
- Demo: puerto 4300 (no choca con `npm start`) y nombres que corresponden a cada foto.

## Fotos y datos en producción (2026-12-25)

- Storage: cuenta `crt-media` (solo el bucket `clinica-racing-team.firebasestorage.app`) y variables `MEDIA_*` guardadas en Railway, sin desplegar.
- `scripts/production-seed/seed.mjs`: carga datos de muestra por el panel; respeta el límite de peticiones y no duplica lo que encuentra.
