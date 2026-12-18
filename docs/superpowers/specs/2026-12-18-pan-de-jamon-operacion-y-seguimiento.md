# Pan de jamón: tienda más clara y pasos del pedido

> Contraparte: `la-bodega-api/specs/198-pan-de-jamon-operacion-y-seguimiento`
> (reglas, contrato y decisiones del usuario del 2026-12-18). Se suma a
> [`2026-12-16-pan-de-jamon-stock-y-plazos.md`](./2026-12-16-pan-de-jamon-stock-y-plazos.md).

## Cambios en la tienda (`/pan-de-jamon`)

1. **Sin poema.** Se quita el letrero «Ver poema» de la villa y el cuadro que abre
   (`PoemSign` en `villa/christmas-village.tsx`). Se borra
   `christmas-poem.tsx` y sus estilos `poema-*` / `villa-poem*` de `navidad.css`. Se
   revisa que la villa no quede con un hueco: el letrero ocupaba un sitio en
   `villa/layout.ts`.
2. **Botón por color** en `bread-card.tsx`:
   - **Disponible**: «Agregar» en **verde**, con buen contraste sobre las texturas de
     la tarjeta (AA, 4.5:1 para el texto).
   - **Agotado**: «Agotado por hoy» / «Agotado» en **rojo**, sin `+` y deshabilitado,
     como ahora. El color no es la única señal: el texto también lo dice.
   - Los colores salen de variables nuevas en `navidad.css` (`--pill-ok`,
     `--pill-out`), no sueltos en el componente.
3. **Bodega Club con premios.** En la hoja «Continúa con Bodega Club»
   (`club-auth-sheet.tsx`) y en la opción de `club-choice.tsx`, el texto destaca qué
   gana el socio. Propuesta:
   - Título: «Continúa con Bodega Club».
   - Texto: «Gana **premios y otras sorpresas** con cada pedido. Además, tus datos se llenan
     solos y tu pase de retiro queda en tu Wallet.»
   - En `club-choice.tsx`: «Con Bodega Club ganas **premios y otras sorpresas**. Además, tus
     datos se llenan solos y sigues tu pedido desde el Club.»

   Texto aprobado por el usuario el 2026-12-18.

## Pasos del pedido

Componente nuevo `ham-bread-order-steps.tsx`, con el diseño de la tienda (no el del
panel). Lee `timeline` de la API:

- cada paso con ícono, nombre, y día y hora si está hecho;
- el paso en curso resaltado; los pendientes atenuados;
- un cierre en rojo si el pedido se canceló o venció;
- en teléfono va en vertical, con la línea que une los puntos; desde `md`, en
  horizontal;
- los pasos de retiro terminan en «Listo para retirar → Retirado» y los de delivery
  en «En camino → Entregado».

Va en:

- **Mi Club → Pedidos** (`mi-club/screens/pedidos-screen.tsx`): al abrir un pedido.
  En la lista solo se ve el paso actual.
- **Enlace del pedido** (`/pan-de-jamon/pedido/[token]`,
  `ham-bread-order-tracking.tsx`): debajo del estado y del QR (en caja, lo primero es
  el QR), en todos los estados menos
  «se puede pagar», que sigue mostrando el paso de pago de la 196.

Sin `timeline` (API vieja), las pantallas se ven como hoy.

## Reglas

- Las horas se muestran en hora de Caracas con el formato que ya usa la tienda.
- El componente no muestra datos del cliente: solo pasos y horas.
- Accesible: lista ordenada (`<ol>`), y el paso en curso con `aria-current="step"`.

## Contrato

El `plan.md` de `la-bodega-api` 198 (`OrderTimelineDto`).

## Tareas

- [x] Quitar el poema y revisar la villa a 390 px y en escritorio.
- [x] Botón verde y rojo con variables y contraste comprobado.
- [x] Texto de Bodega Club (aprobado por el usuario el 2026-12-18).
- [x] Tipos de `timeline` en `src/lib/pan-de-jamon-api.ts`.
- [x] `ham-bread-order-steps.tsx` (el repo no tiene pruebas de componentes: se revisó en el navegador con `pnpm sandbox`; las reglas se prueban en la API).
- [x] Pasos en Mi Club y en el enlace del pedido.
- [x] Lint, tipos, pruebas y grep de voseo.

## Despliegue

Después de `la-bodega-api` 198. El poema, el botón y el texto no dependen de la API
y pueden salir antes.
