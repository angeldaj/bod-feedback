# Pan de jamón: tienda en línea

> Contrapartes: `la-bodega-api/specs/184-pan-de-jamon` (reglas y contrato) ·
> `gestor-facturas/apps/ventas-web/specs/185-pan-de-jamon` (panel).

## Qué es

Una página `/pan-de-jamon` que vende solo pan de jamón, con el flujo de
`/pedidos`: lista → carrito → datos → pago → enviado.

## Diferencias con `/pedidos`

- Lista única, sin categorías.
- En los datos se elige la **fecha de entrega** entre las que devuelve la API.
- En el pago son obligatorios la **referencia** (mínimo 6 dígitos) y el **banco
  emisor**; el teléfono del pagador es opcional.
- El mensaje de WhatsApp incluye la fecha y el código `PJ-000123`.
- Con la temporada apagada se muestra que no se están recibiendo pedidos.
- El carrito se guarda aparte del de `/pedidos`.

## Contrato

- `GET /storefront/ham-bread`
- `GET /storefront/ham-bread/stores/:id/catalog`
- `POST /storefront/ham-bread/orders`
- Zonas y datos de pago: `/storefront/stores/:id/delivery-zones` y
  `/payment-info`.

## Tareas

- [x] Cliente en `src/lib/pan-de-jamon-api.ts`.
- [x] Ruta `src/app/pan-de-jamon/page.tsx` reutilizando
      `src/components/pedidos/`.
- [x] Selector de fecha y campos de pago.
- [ ] Prueba en móvil del flujo completo.

Se despliega al final, después de la API y el panel.
