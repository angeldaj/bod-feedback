# Pan de jamón: pago en 30 segundos con una corrección

> Contraparte: `la-bodega-api/specs/206-pan-de-jamon-stands-y-reservas` (reglas, contrato y
> decisiones del usuario del 2026-12-22).

## Qué cambia

1. La búsqueda del pago dura **30 segundos** (antes, 2 minutos).
2. Si no se valida, sale **«¿Tus datos son correctos?»** con referencia, banco y teléfono ya
   llenos y editables.
3. **Si cambia algo**: «Corregir y buscar de nuevo» hace otra búsqueda de 30 segundos. Si
   tampoco se valida, va a la pantalla actual de pago en revisión.
4. **Si no cambia nada**: «Sí, son correctos» va directo a esa pantalla, que le dice que se
   le avisará.

## Reglas

- Solo hay una corrección. La pantalla sale únicamente si el pedido trae
  `canCorrectPayment`; si no, va directo a revisión.
- Mientras el cliente revisa, se sigue consultando el pedido: si el pago se valida, pasa
  solo a «validado».
- Si la corrección responde `PAYMENT_NOT_CORRECTABLE`, se consulta el pedido y se sigue con
  lo que diga.
- Un fallo de red no borra lo escrito.
- El texto no sugiere volver a transferir.

Los locales de retiro no necesitan cambios: llegan en `pickupEnabled`.

## Archivos

- `payment-search.tsx`: 30 segundos y textos.
- `payment-correction.tsx` (nuevo), con `ReferenceField` y `PayerFields`.
- `pan-de-jamon-experience.tsx`: paso nuevo; guarda banco y teléfono, no solo la referencia.
- `src/lib/pan-de-jamon-api.ts`: `correctHamBreadPayment` y `canCorrectPayment`.

## Tareas

- [x] Cliente de la API.
- [x] Búsqueda de 30 segundos.
- [x] Pantalla de corrección y sus dos salidas.
- [x] Pruebas: valida al corregir (en la API), falla dos veces, sin cambios y se valida mientras revisa.
- [x] Lint, tipos, recorrido a 390 px y grep de voseo.

## Despliegue

Último: después de la API 206.
