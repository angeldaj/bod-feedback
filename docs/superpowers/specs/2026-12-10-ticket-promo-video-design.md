# Video promocional del ticket de Navidad

Video vertical 1080 × 1920, 30 fps, narrado en español venezolano, con música
instrumental original y efectos breves. La duración se ajusta al audio para que
las reglas y las condiciones se puedan leer. Duración final de la primera versión:
86,47 segundos. Primera entrega: Remotion Studio.

## Fuentes y mecánica

Frente: `Downloads/lotery/ticket.jpeg`. Reverso y condiciones:
`Downloads/lotery/ticket-2.jpeg`. El usuario confirmó la segunda oportunidad:
6 de cada 10 tickets sin premio ganan un ticket virtual BC; cada ticket sin
premio activado participa en el sorteo final del 6 de enero.

Pan Especial: 3 figuras de $500; 3 premios de $500. Pan Tradicional: 5 figuras
iguales; $500 a repartir en premios de $5, $10, $20, $50 y $100. Pan Pequeño:
3 figuras iguales; 50 panes de jamón, 100 postres variados, 30 almuerzos,
100 bolsas de pan francés de 10 unidades y 100 refrescos de 2 L.

## Guion y dirección visual

1. Presentación del ticket físico junto al pan de jamón.
2. Pan Especial: revelado ilustrativo de tres figuras y premio de $500.
3. Pan Tradicional: cinco coincidencias y denominaciones disponibles.
4. Pan Pequeño y lista completa de cantidades de premios.
5. Activación en Bodega Club: web, sesión/registro, código, premio en Wallet.
6. Segunda oportunidad: ruleta ilustrativa, 6 de 10, ticket virtual y puntos/productos.
7. Sorteo final el 6 de enero, en vivo por Instagram, por cada ticket sin premio activado.
8. Condiciones de canje: original sin alteraciones, membresía, post o reel,
   seguir y etiquetar a La Bodega, mínimo 20 comentarios y 20 reenviados,
   cédula para dinero, canje hasta el 7 de enero, productos no canjeables por dinero.
9. Cierre con la dirección `labodega-ve.com/bodega-club`.

Paleta crema, vino, verde oliva y dorado. Tipografía sans de la marca junto a
serif editorial. Ticket original visible; ejemplos de juego y pantalla
identificados como ilustrativos. Grandes números, revelados de raspado,
transiciones cortas y movimiento de cámara determinado por el fotograma.

## Implementación y verificación

Proyecto Remotion independiente en `videos/pan-de-jamon`; dependencias propias,
sin modificar la aplicación Next.js. Escenas independientes en la línea de
tiempo, registradas también para revisión individual. Activos locales y narración
por escena. Verificar TypeScript, ESLint y fotogramas de las nueve escenas;
revisar legibilidad, desbordamientos y duración de voz frente a cada escena.
