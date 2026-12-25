# Reversión

El frontend no tiene estado propio: volver atrás es desplegar la versión anterior.

1. Identificar el último commit sano (CI en verde y verificado en el hosting).
2. Redesplegar esa imagen desde el hosting. En Git, `git revert` del commit defectuoso; **nunca** force push.
3. Comprobar `/healthz`, portada, un detalle, ingreso y la consola.
4. Anotar causa y versión.

## Compatibilidad

- Antes de revertir, confirmar que la versión antigua entiende al backend actual. Anteriores a FE-MP-16 no ofrecen anular movimientos ni liberar casos, sin más efecto.
- Anteriores a FE-MP-17 no tienen proxy, cabeceras ni `/healthz`: con `API_PROXY=true` **la API quedaría sin reenvío**. No retroceder por debajo de `FE-MP-17` una vez desplegado así.
- Las variables nuevas las ignoran las versiones anteriores.
- Revertir el frontend **no deshace** compras, aprobaciones, boletos, sorteos ni notificaciones. Los incidentes financieros se resuelven en el backend.
