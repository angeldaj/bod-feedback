# Bodega Club: rediseño editorial

## Dirección aprobada

Rediseñar `/bodega-club` con fotografía protagonista, composición cálida y editorial,
menos contenedores y un acceso visible al inicio de sesión. El usuario aprobó esta
dirección y pidió aplicar design-taste-frontend, impeccable y abundante animación
con Motion.

Variación 8/10, movimiento 9/10 y densidad 3/10. La identidad existente prevalece:
Barlow Condensed, logo de La Bodega, crema, coral y modo nocturno. Fotografías con
radio de 16px, selección de 12px y botones de forma redondeada completa.

## Auditoría y decisiones

La página anterior repetía tarjetas, etiquetas y composiciones de texto junto a
imagen, además de una gráfica de puntos. Se conserva la información del programa,
sus ejemplos de premios, preguntas frecuentes, navegación y metadatos. Se sustituye
la gráfica por un selector de recompensas accesible con detalle anunciado.

- Cabecera persistente con `Iniciar sesión`, también en pantallas de 320px.
- Enlace a `/login?returnTo=%2Fmi-club`, usando el flujo de autenticación existente.
- Apertura fotográfica a todo el ancho con fondo de desayuno en parallax y llamada
  al registro dentro del primer viewport.
- Promesas de membresía sin tarjetas y recompensas que se pueden explorar.
- Secuencia de registro, compra y canje con un trazo que acompaña la lectura y una
  segunda escena fotográfica en el fondo.
- Beneficios en una lista con introducción fija en escritorio.
- Comunidad con fotografía panorámica a todo el ancho, preguntas frecuentes y
  cierre de registro sobre una tercera escena fotográfica con parallax.
- Colores coherentes en toda la página, tanto de día como de noche.

Se conservan `/bodega-club`, `/bodega-club/qr`, `/login`, `/mi-club`, las anclas
`#beneficios`, `#experiencias` y `#club-main`, los enlaces legales y el formulario
existente. Los referidos de doce caracteres hexadecimales siguen abriendo el
registro automáticamente. No se modifican API, campos, consentimientos ni sesiones.

## Coreografía

Motion se importa desde `motion/react`, ya instalado. La apertura presenta el
titular por líneas y ordena fotografía, texto y acción. Los tres fondos fotográficos
se desplazan a una velocidad distinta del contenido, con ampliación progresiva y
amortiguación mediante Motion Values. Los botones
principales acompañan el cursor y responden a la pulsación. El selector mueve un
fondo compartido, cambia el detalle y reenfoca la fotografía. La secuencia de pasos
revela su trazo; las listas entran por grupos y la foto de comunidad cambia de escala
con el desplazamiento. Los títulos de sección permanecen quietos.

No hay bucles decorativos, cursores personalizados ni control manual del scroll.
Los valores continuos viven en Motion Values. El contenido de servidor permanece
visible. La preferencia de movimiento reducido se aplica después de una hidratación
consistente y desactiva desplazamientos y animación de selección. Los fondos usan
velos del color del tema y se funden con las secciones vecinas; el recorte vertical
de móvil usa imágenes WebP verticales independientes, seleccionadas con `picture`,
para conservar nitidez sin descargar el encuadre completo de escritorio. Las tres
versiones pesan aproximadamente 62, 66 y 79KB y derivan de las fotografías existentes.

## Fotografía nueva

Archivo: `public/bodega-club/desayuno-editorial.webp`, 1500 × 1000, WebP.
Generado con la herramienta integrada de imágenes, sin API externa ni claves.
Se conserva también la fotografía existente de recompensas y comunidad.

Prompt: fotografía editorial realista de un desayuno de panadería venezolana en
Puerto Ordaz; café en taza de cerámica, golfeados con queso blanco, croissant,
jugo de naranja al fondo y una mano tomando pan. Luz solar lateral, migas y
texturas naturales, mantel claro y servilleta coral. Encuadre horizontal 3:2,
sin texto, marcas, gráficos ni collage. La imagen ilustra el programa; no representa
una nueva promesa de menú.

## Validación

Revisar 320, 375, 768, 1024, 1280, 1440 y 1920px, ambos temas y movimiento reducido.
Comprobar navegación real al login, selección de recompensas, acordeón, registro,
persistencia del tema y referidos. Ejecutar TypeScript, ESLint del componente,
la prueba existente de onboarding, compilación de producción y Lighthouse.

Los beneficios y cantidades proceden del catálogo existente y se identifican como
ejemplos. La disponibilidad real se consulta en la cuenta del miembro.

### Resultado de la verificación local

- Compilación de producción, TypeScript, ESLint y `git diff --check`: correctos.
- Prueba existente `tests/club-onboarding.test.mjs`: correcta, incluida la validación
  de contraseña y el envío del código de referido.
- Siete anchos comprobados sin desbordamientos de página, cabecera o títulos; acción
  principal visible en el primer viewport.
- Selección de recompensas, acordeón, apertura y cierre del registro, persistencia
  de tema y navegación al login comprobados en navegador.
- Sin errores de consola en producción con movimiento normal o reducido. Los
  fondos cambian de transformación al desplazarse únicamente con movimiento
  habilitado. Se verificaron las tres escenas en ambos temas y la apertura del
  registro desde el cierre fotográfico.
- Lighthouse móvil final con los fondos en parallax y las imágenes verticales:
  rendimiento 97, accesibilidad 100, buenas prácticas 100 y SEO 100. LCP simulado
  2,6s y CLS 0. Son resultados locales con variación entre ejecuciones, no métricas
  de usuarios reales. La imagen principal tiene carga inmediata y prioridad alta.
