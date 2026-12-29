# Pan de jamón: hora para hoy, horas llenas y cambio a delivery

> Contraparte: `la-bodega-api/specs/209-pan-de-jamon-cupos-y-delivery` (reglas, contrato y
> decisiones del usuario del 2026-12-28).

## Qué cambia

1. **Hoy también pide hora**: «Lo antes posible» o una hora en punto.
2. Las **horas llenas** salen tachadas y no se pueden elegir.
3. Un retiro ya pagado puede **cambiar a delivery** desde la página del pedido, pagando la zona.

## Reglas de la tienda

- «Lo antes posible» sale solo si `slots` responde `asap: true`.
- La hora se elige antes que los panes: se vuelve a consultar al cambiar el carrito, el local o la
  entrega, y antes de confirmar. Si ya no cabe, se avisa, se conserva el carrito y se pide otra hora.
- Si no cabe en ninguna hora del día, ofrece otro día o escribir por WhatsApp.
- `availableForSlot`: `null` no muestra «Quedan N»; `0` sale como «Agotado por hoy».
- `HOUR_FULL`, `HOUR_UNAVAILABLE` y `PRODUCT_UNAVAILABLE_TODAY` vuelven al paso que corresponde.

## Cambio a delivery

- La página del pedido muestra **«Quiero delivery»** si `deliveryUpgrade.state` es `offer`. Con `?delivery=1`
  (link o QR) abre directo en ese paso.
- Pasos: zona con su precio, dirección y hora → monto y cuenta con cuenta regresiva de 15 minutos →
  referencia y banco → búsqueda y corrección, con los componentes del pago actual.
- Lo que el personal dejó puesto sale lleno y editable.
- Mientras no se verifique, el QR de retiro sigue visible y se dice que el pedido aún es de retiro.
- Al verificarse, muestra «Tu pedido va por delivery», dirección y hora, sin QR. Avisa **antes de
  pagar** que el cambio no se puede deshacer.
- Vencido, descartado o en revisión: el pedido original no cambia y se dice.
- Mi Club muestra lo mismo en Pedidos y quita el pase del pedido convertido.

## Archivos

- `when.ts`, `when-step.tsx`, `hour-choice.tsx` y `use-slots.ts` (nuevos): hora para hoy, `asap` y estados de cada hora.
- `pan-de-jamon-experience.tsx`, `bread-card.tsx`, `payable-order.ts`.
- `ham-bread-order-tracking.tsx`, `pickup-pass.tsx` y `delivery-upgrade.tsx` (nuevo).
- `mi-club/pickup-pass-card.tsx`, `mi-club/screens/pedidos-screen.tsx`.
- `src/lib/pan-de-jamon-api.ts`.

## Tareas

- [x] Cliente de la API (la parte del cambio a delivery, en su entrega).
- [x] Hora para hoy y horas tachadas, con pruebas de `when.ts`.
- [x] Carrito que deja de caber y errores al confirmar.
- [x] Cambio a delivery: datos, pago, corrección, vencimiento y resultado.
- [x] Mi Club: muestra lo pagado y, desde el pase, se abre el pedido para pedir el cambio.
- [x] Lint, tipos, recorrido a 390 px con `pnpm sandbox` y grep de voseo.

## Despliegue

Último, después de `la-bodega-api` 209. Con esto en producción se declara el primer cupo y la API
empieza a rechazar pedidos de hoy sin hora.
