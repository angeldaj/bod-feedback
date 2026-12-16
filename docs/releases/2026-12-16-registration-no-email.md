# Registro de Club sin correo — 2026-12-16

El alta solicita nombre y apellido, cédula V/E, usuario, contraseña y confirmación. Se retiran campo, validación y envío de correo. La API devuelve email null para socios sin correo; el cliente lo normaliza a texto vacío para el perfil. El registro de la tienda de pan de jamón usa el mismo contrato y agrega confirmación de contraseña.

Quejas incorpora Volver al inicio, que permite la ruta del QR de quejas a la principal y al Club sin enviar una queja.

Verificación: lint y build completos; tres pruebas de navegador de registro, confirmación, referido y acceso móvil desde quejas. API: 19 pruebas de registro/DTO, build y lint. La migración de API permite NULL en members.email conservando el índice único.

Publicación coordinada: API PR 331 primero; landing después. Los archivos de video se mantienen en video/bodega-club-capacitacion en el checkout de trabajo.

Verificación adicional: el perfil omite email cuando está vacío, para que un socio sin correo pueda guardar sus otros datos. Las cuatro pruebas de onboarding pasan, incluida la del perfil sin correo. El fixture se actualiza con el estado real de campaña de lanzamiento y nivel de tarjeta.
