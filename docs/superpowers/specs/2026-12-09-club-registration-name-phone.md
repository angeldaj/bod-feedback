# Nombre de cliente en el registro y teléfono venezolano

## Petición y decisión

El usuario pide nombre durante el alta y apellido solamente si se guarda por
separado. La API conserva ambos juntos en `name`: el formulario exige un único
campo «Nombre y apellido», con autocompletado `name`, validación local y un máximo
de 120 caracteres. Los demás datos personales siguen en Completar perfil.

El DTO HTTP de registro había dejado de transportar `name`, aunque el caso de uso
y la base de datos ya lo admitían. El ajuste de API lo acepta y transmite en la
creación existente, sin un segundo PATCH ni migración. Es opcional en el contrato
para conservar clientes anteriores y obligatorio en este formulario. Contrato y
pruebas incluidos en bodega-api PR 308.

## Teléfono

El prefijo fijo de Venezuela se muestra como un segmento separado `+58` antes del
input. El usuario escribe solamente el número nacional: `424 123 4567`.

Se extraen los helpers existentes a `src/lib/phone-ve.ts`. Se aceptan números
pegados con cero inicial, `+58`, `58` o `0058`, sin duplicar el prefijo. El formato
de envío es E.164: `+584241234567`. Perfil y pedidos conservan también teléfonos
fijos de contacto. Reclamos conserva su criterio existente de operadoras móviles.
Un teléfono opcional puede seguir vacío; si se escribe, debe tener 10 dígitos.

- Perfil: prefijo fijo, etiqueta accesible independiente, ayuda persistente,
  validación antes de guardar y envío E.164.
- Pedidos: el campo compartido ya admite prefijo; se activa `+58`, se aplica la
  misma normalización y se envía el número completo en el pedido y su resumen.
- Reclamos: ya muestra `+58` fuera del input. Conserva ese diseño y consume la
  normalización compartida mediante la exportación existente.

## Validación y publicación

Las pruebas de onboarding verifican el nombre requerido, su transmisión junto al
referido, validación de contraseña y ausencia de teléfono/cumpleaños en el alta.
Una prueba de navegador entra al perfil con API simulada, verifica el número
precargado, bloquea un móvil incompleto y comprueba el PATCH con E.164 en móvil.
Las pruebas unitarias cubren prefijos pegados, formato parcial y operadores.

Publicar primero la API y comprobar el contrato; después publicar la landing con
el rediseño aprobado y estos cambios. La rama de publicación parte del `main`
vigente para conservar las funciones que ya existen en producción.
