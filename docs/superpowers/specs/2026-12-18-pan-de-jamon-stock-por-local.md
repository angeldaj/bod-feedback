# Pan de jamón: disponible según retiro o delivery

> Contraparte: `la-bodega-api/specs/199-pan-de-jamon-stock-por-local` (reglas,
> contrato y decisiones del usuario del 2026-12-18).

## Qué cambia

El stock ahora se lleva por local. El primer paso ya pide retiro o delivery y el
local de retiro (196), así que el flujo no cambia. Lo que cambia es **qué
disponibilidad se muestra**:

- **Retiro**: lo que queda en **ese local**. Al cambiar de local se vuelve a pedir el
  catálogo y los panes pueden pasar de verde a rojo.
- **Delivery**: lo que queda en **todo** (Producción y locales).

## Cambios

1. `fetchHamBreadProducts(storeId, mode)` manda `mode=pickup|delivery` a
   `/storefront/ham-bread/stores/:id/catalog`.
2. La caché de catálogo de `pan-de-jamon-experience.tsx` (`loaded[storeId]`) pasa a
   guardarse por `storeId + mode`. Si no, el retiro y el delivery del mismo local se
   pisarían.
3. Al cambiar de modo o de local con productos en el carrito, lo que no alcance se
   marca en el carrito, como ya pasa al cambiar de «Otro día» a «Hoy». No se quita
   solo.
4. `STOCK_INSUFFICIENT` al apartar: el mensaje dice «En <local> ya no quedan…» en
   retiro, o el de siempre en delivery, y ofrece cambiar a delivery si ahí sí hay.

## Contrato

El `plan.md` de `la-bodega-api` 199.

## Tareas

- [ ] `mode` en el cliente y caché por local y modo.
- [ ] Marcar en el carrito lo que no alcanza al cambiar de modo o de local.
- [ ] Mensaje de `STOCK_INSUFFICIENT` por modo, con la sugerencia de delivery.
- [ ] Lint, tipos, pruebas y grep de voseo.

## Despliegue

Último: después de la API 199, de los paneles y del conteo por ubicación.
