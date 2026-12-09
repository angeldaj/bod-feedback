# Mi Club: lanzamiento del pan de jamón

## Dirección aprobada

El usuario aprueba una portada de lanzamiento con su foto 1 como hero, compra y
activación de raspadito como acciones principales, y su foto 2 para presentar la
promoción y la colección real. Tarjeta, Wallet, nivel y otros accesos permanecen
más abajo. Pide mejorar los textos con la habilidad de copywriting.

Trabajar sobre el inicio Esencial publicado, incorporado a develop antes del
cambio. Registro, perfil, juegos y reglas de premios conservan sus funciones.
Variación 7, movimiento 7, densidad 4. Hanken y oro de la interfaz existente;
la madera oscura y los detalles navideños proceden de las fotografías del usuario.
Las superficies de campaña usan 16px de radio y los controles siguen el sistema
del club. La foto del hero conserva la zona oscura a la izquierda para el texto;
en móvil, texto y fotografía se apilan para mostrar el producto y la marca.

## Activos

- Foto 1: `Downloads/La Bodega pan de jamón-1.png`.
- Foto 2: `Downloads/Pan de jamón on LA BODEGA board-2.png`.
- Coincidencia SHA256 comprobada con las dos imágenes adjuntas.
- Versiones WebP en `public/club/pan-de-jamon/`, sin cambiar el contenido de las fotos.
- Carga anticipada del hero únicamente en el inicio, con versión móvil específica.

## Compra y datos

La consulta de los catálogos públicos de las tres sucursales no devuelve un pan de
jamón comprable. La acción de compra abre WhatsApp con una consulta de pedido
preparada; no envía mensajes automáticamente. El teléfono se obtiene de las
sucursales configuradas y tiene como respaldo el contacto verificado del
storefront, 584120948310. No se inventan precio, existencias ni descuentos.

La promoción usa `ticketPromo` y `ticketPromoLoaded` del provider actual. Sus
cantidades y fecha provienen del servicio, y la acción abre `href('raspadito')`.
No se crean tickets ni se determinan premios desde Inicio. Se diferencian la carga,
la promoción activa, la falta de disponibilidad y la promoción terminada.

## Textos seleccionados

- Titular: **Diciembre sabe a pan de jamón.**
- Apoyo: **Para compartir en la mesa, llevar de visita o darte un gusto. Pídelo por WhatsApp.**
- Compra: **Pedir por WhatsApp**.
- Raspadito: **¿Y si tu pan trae premio?**
- Explicación: **Raspa el código de tu ticket y actívalo aquí. Si ganas, tu premio queda en la Wallet.**
- Acción: **Activar raspadito**.
- Colección: **Con {required} tickets activados, un pan de jamón de regalo.**

La redacción conecta con usos concretos del producto y explica la activación.
El condicional evita prometer que todos los tickets ganan. La llamada de compra
identifica el canal real para que el usuario sepa adónde irá.

Alternativas de titular consideradas: «Ya llegó el pan de jamón» (más informativo)
y «El pan de jamón ya salió del horno» (más centrado en el lanzamiento).
La opción elegida introduce la temporada manteniendo el producto en primer plano.

## Implementación y verificación

1. Crear componentes de campaña y estilos acotados al inicio Esencial.
2. Sustituir la bienvenida fotográfica genérica por saludo compacto y hero de
   campaña. Mantener acceso inmediato a Mostrar en caja y los controles de tarjeta.
3. Mostrar la segunda fotografía junto a la promoción y el progreso de colección.
4. Conservar Wallet, nivel, minijuegos, campañas e Instagram en el inicio.
5. Usar Motion Values para profundidad de imagen y movimiento reducido como
   alternativa estática; ninguna animación bloquea el acceso a los controles.
6. Verificar ambos temas, 320-1440px, enlaces de compra y raspadito, estados de
   promoción, funcionamiento de la tarjeta, lint y compilación de producción.

### Resultado de verificación

- TypeScript, ESLint de archivos modificados y `next build`: correctos.
- Pruebas de navegador de campaña, Esencial y producción: correctas contra la
  compilación de producción. Incluyen seis anchos, ambos temas, movimiento
  reducido, tarjeta, navegación y los cuatro estados de promoción.
- Revisión visual en 390px y 1440px: fotografías visibles y sin desbordamiento.
- Lighthouse móvil sobre `/club-mock`: rendimiento 72, accesibilidad 100,
  buenas prácticas 100. Los principales ahorros de imágenes corresponden a
  recursos existentes de tarjeta e Instagram; quedan fuera de esta campaña.
- Vista local de revisión: `http://127.0.0.1:3202/club-mock`.

### Iteraciones visuales solicitadas

- Fotografías con acabado mate, saturación reducida, viñeta y grano estático.
- Hero móvil con fotografía a sangre y degradado vertical detrás de los textos.
- Fondo compartido por todas las secciones de Mi Club, según aprobación posterior:
  vino en modo día, cacao en modo noche, espigas
  vectoriales a gran escala, cinta dorada y tipografía grabada. Parallax con Motion
  y alternativa estática al pausar el ambiente o solicitar movimiento reducido.
- Revisión en móvil y escritorio; pruebas de campaña, pausa, movimiento reducido
  y navegación correctas. TypeScript y ESLint correctos.
- Barra de navegación oscura con acentos dorados coherente en todas las secciones.
- Vista actualizada de producción local: `http://127.0.0.1:3205/club-mock`.
