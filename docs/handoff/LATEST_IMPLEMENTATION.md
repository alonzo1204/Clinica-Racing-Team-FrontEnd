# Última implementación: FE-MP-08

Panel administrativo (CSR, noindex, diferido). Sin dependencias nuevas.

| Ruta bajo `/admin`                                  | Contenido                                |
| --------------------------------------------------- | ---------------------------------------- |
| `/`                                                 | Accesos rápidos según permisos           |
| `/configuracion`                                    | Datos del negocio                        |
| `/contenido/{secciones,banners,servicios,galeria}`  | CMS, con vista previa escritorio y móvil |
| `/multimedia`                                       | Biblioteca y carga con progreso real     |
| `/catalogo/{productos,marcas,categorias,atributos}` | Catálogo comercial                       |
| `/motocicletas/{publicaciones,modelos}`             | Unidades en venta y catálogo técnico     |
| `/promociones`                                      | Campañas                                 |

Cada lista tiene `/nuevo` y `/:id`. Diseño y componentes: [ARCHITECTURE.md](../architecture/ARCHITECTURE.md). Operaciones y permisos: [API_COMPATIBILITY.md](../contracts/API_COMPATIBILITY.md).

```text
feat(frontend): implement CRT admin content and catalog command center [FE-MP-08]
```
