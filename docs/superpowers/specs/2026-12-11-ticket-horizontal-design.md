# Ticket de Navidad · versión horizontal

Revisión solicitada sobre el video existente. El usuario aprobó el tono
**emocionante y elegante** y precisó que debe mantenerse durante todo el video.

## Resultado

- Composición `Bodega-Navidad-Horizontal`, 1920 × 1080, 30 fps, 3441 fotogramas
  (114,7 segundos). La versión vertical se conserva por separado.
- Guion y narración nuevos en cada una de las nueve escenas, desde el lanzamiento
  «La Bodega sigue innovando» hasta el cierre «Tu próximo premio podría estar aquí».
- La fotografía original del ticket se restauró con ImageGen: perspectiva,
  iluminación, contraste y nitidez. El archivo local es
  `videos/pan-de-jamon/public/assets/ticket-profesional.png`.
- El raspado actúa sobre la zona de juego del ticket fotografiado: una moneda
  recorre trazos irregulares, elimina la capa y muestra una combinación de ejemplo.
  Tiene sonido de raspado sincronizado. Las reglas y cantidades siguen siendo
  las del reverso y las confirmadas por el usuario.
- Pan Pequeño muestra su título y zona raspable arriba; debajo figuran los
  cinco tipos de premios con sus cantidades: 50 / 100 / 30 / 100 / 100.
- Se mantienen las capturas reales de Bodega Club con datos de demostración.
- La última escena muestra el ticket completo retocado, el cierre emocional
  y la dirección de Bodega Club.

## Organización y revisión

Código en `videos/pan-de-jamon/src/horizontal/`. Guion completo y duraciones
en `narration.json`. Audio independiente por escena en `public/audio/horizontal/`,
normalizado a -16 LUFS. Música instrumental original ampliada y efectos locales.

Verificar tipos y lint, las nueve escenas y los estados inicial/intermedio/final
del raspado con `scripts/review-horizontal.mjs`. Exportar un MP4 nuevo al Escritorio
sin reemplazar la versión vertical, y comprobar dimensiones, duración, pista de
audio y decodificación completa.
