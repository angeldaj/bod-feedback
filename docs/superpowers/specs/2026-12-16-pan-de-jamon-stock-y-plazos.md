# Pan de jamón: cuándo, existencias y plazo para pagar

> Contraparte: `la-bodega-api/specs/196-pan-de-jamon-stock-y-plazos` (reglas,
> contrato y decisiones). Cambia el flujo de
> [`2026-12-08-pan-de-jamon.md`](./2026-12-08-pan-de-jamon.md).

## Flujo nuevo

**Cuándo** → panes → carrito → datos → **pagar con tiempo** → buscando el pago →
listo.

1. **¿Para cuándo lo quieres?** Es lo primero al abrir: **Hoy** u **Otro día**.
   - Otro día: fecha y hora en punto.
   - Después, retiro o delivery y, si es retiro, el local.
   - En día pico el retiro muestra «Bodega 2» fijo: «Estos días el retiro es solo en
     Bodega 2». No hay selector. El delivery sigue.
   - «Hoy» sale desactivado, con el motivo, si pasó la hora límite, es un día sin
     entrega o no queda pan.
   - Se puede cambiar desde cualquier paso antes de confirmar.
2. **Panes.** Para hoy, cada pan dice cuántos quedan y la cantidad llega hasta ahí.
   Para otro día no hay tope. Al cambiar de «Otro día» a «Hoy», lo que no alcance
   se marca en el carrito; no se quita solo.
3. **Datos.** Igual que ahora, sin fecha ni local. La cédula ya exige 6 dígitos.
   El botón pasa a «Apartar y pagar».
4. **Pagar.** El pedido **ya existe**. Se ve la cuenta, el monto exacto y la cuenta
   regresiva: 15 min para hoy, 2 h para otro día. Referencia y banco como hoy.
   - Con menos de 1 minuto cambia de color y se anuncia a lectores de pantalla una
     sola vez, no cada segundo.
   - «Cambiar mi pedido» descarta lo apartado y vuelve al carrito.
5. **Se venció.** «Se acabó el tiempo y tu pedido se eliminó. No transfieras.» Botón
   «Hacer otro pedido», con el carrito intacto. «Si ya pagaste, escríbenos» abre
   WhatsApp con el código del pedido.
6. **Enlace del pedido** (`/pan-de-jamon/pedido/[token]`): si aún se puede pagar,
   muestra este mismo paso. Permite cerrar la página y volver dentro de las 2 horas.

## Reglas

- El tiempo sale de `paymentExpiresAt` y `serverTime`, no del reloj del teléfono. Al
  volver a la pestaña se consulta al servidor.
- El pedido sin pagar se recuerda en el dispositivo: recargar no crea otro.
- El carrito se vacía al registrar el pago, no al apartar.
- Los mensajes salen del `code` del error, no de su texto.
- Mi Club → Pedidos muestra «Por pagar» con enlace para terminar.
- El mensaje de WhatsApp incluye la hora.
- `/pedidos` y Encargos no cambian: comparten `CheckoutForm`, `PaymentView` y
  `useCart`, así que lo nuevo entra por propiedades opcionales.

## Contrato

El `plan.md` de `la-bodega-api` 196 tiene las rutas, los campos y los errores.

## Tareas

- [x] Cliente en `src/lib/pan-de-jamon-api.ts`.
- [x] Paso «¿Para cuándo?» con día pico.
- [x] Existencias en catálogo, diálogo y carrito.
- [x] Separar apartar y pagar; quitar fecha y local de los datos.
- [x] `payment-countdown.tsx` y pantalla de vencido.
- [x] Pagar desde el enlace del pedido.
- [x] Mi Club y mensaje de WhatsApp.

### Pruebas (delegadas a un subagente)

Por decisión del usuario, las escribe un subagente y no quien implementa.

- [x] Lógica: tiempo con el reloj del teléfono adelantado y atrasado, horas
      ofrecidas, local en día pico, cantidad máxima.
- [x] Revisar `pan-de-jamon-scene.test.mjs` y `club-pan-de-jamon.browser.mjs`, que
      recorren el flujo actual.
- [x] Navegador a 390 px: hoy, otro día, día pico, recargar mientras paga, vencer y
      volver por el enlace.

## Despliegue

De último, cuando la API esté arriba y Producción haya declarado el conteo inicial.
