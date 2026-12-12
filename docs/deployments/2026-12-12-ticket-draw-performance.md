# Raspadito: cinco activaciones y rendimiento móvil

Solicitud autorizada: cambiar el beneficio de colección por participación en el
sorteo y publicar en producción; mejorar el rendimiento en dispositivos lentos.

## Cambio

- Cada cinco tickets activados suman una participación por cinco increíbles premios.
  Cuentan los tickets con premio y sin premio. No se anuncia ni se entrega un pan
  por completar la colección. El backend coordinado está en bodega-api PR #323.
- Se actualizan Inicio, la promoción del pan de jamón, el raspadito, el progreso,
  el resultado y las explicaciones de segunda oportunidad. Los premios propios
  de cada ticket y los vouchers históricos se conservan.
- La demo sigue la misma regla y no emite vouchers de colección.
- En dispositivos táctiles, con movimiento reducido y con la pestaña oculta,
  se detienen las luces ambientales y se desactiva el paralaje de las fotos.
  La rama estática de las fotos no monta suscripciones de scroll/spring.
- En táctiles se elimina el filtro blur de las luces y las líneas decorativas.
- El formulario de registro se carga al solicitarlo; no se monta al entrar.

## Validación local

Backend: 10 pruebas unitarias de activación y caja; fronteras 4/5/6/10,
resultados mixtos, aislamiento por socio e idempotencia; build y lint completo.

Frontend: build de producción, TypeScript y lint; cuatro pruebas de registro,
lanzamiento y perfil; recorrido de promoción en 320/375/390/768/1024/1440 px,
estados cargando/no disponible/vencido; activación de códigos ficticios hasta
confirmar una participación sin regalo; móvil sin blur/paralaje, escritorio con
animación y pausa en pestaña oculta; registro diferido funcional.

El build local usa webpack porque las dependencias se comparten con el workspace
mediante una unión de Windows y Turbopack no admite esa unión fuera de su raíz.
El pipeline y Docker conservan el build habitual con dependencias instaladas.

## Despliegue

Orden: backend primero, luego landing, mediante los workflows oficiales de main.
La comprobación pública usa `/bodega-club` y `/club-mock`; no consume tickets reales.
