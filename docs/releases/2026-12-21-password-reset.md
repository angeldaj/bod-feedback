# Restablecer contraseña de Bodega Club

La solicitud desde `/login` acepta la respuesta `202` sin cuerpo del backend y muestra el mismo mensaje para cualquier correo. `/login?forgot=1` abre directamente la recuperación.

El enlace del correo debe apuntar a `https://labodega-ve.com/reset-password?token=TOKEN` (codificando el token como parámetro de URL). La nueva pantalla envía `{ token, password }` a `POST /loyalty/auth/password-reset/confirm`, valida entre 8 y 72 caracteres (máximo 72 bytes UTF-8) y confirmación, y permite solicitar otro enlace si está incompleto, vencido o usado. Tras el éxito limpia la sesión local, retira el token de la URL y ofrece iniciar sesión.

La página de recuperación declara `noindex` y política de referer `no-referrer`. Los tokens no se guardan en storage.

## Cambio obligatorio con clave de recuperación

Cuando `POST /loyalty/auth/login` responde `403` con `{ code: "PASSWORD_CHANGE_REQUIRED", changeToken, expiresAt }`, tanto `/login` como el diálogo de acceso en `/pan-de-jamon` (`ClubAuthSheet`) limpian cualquier sesión previa y muestran el formulario de cambio obligatorio (`MandatoryPasswordChangeForm`). Al guardar, envía `{ changeToken, password }` a `POST /loyalty/auth/password-change`, limpia el desafío y devuelve al usuario al inicio de sesión con confirmación para entrar con su nueva clave. Si el token expira (`401`/`410` o `expiresAt` vencido), bloquea el envío e indica volver a iniciar sesión o solicitar otro restablecimiento.

## Pendiente para producción

El backend local `bodega-api` conecta `MemberMailerPort` a `LogMemberMailerAdapter`, que no envía correos. Debe configurarse un adaptador de envío real con la URL anterior. El frontend no confirma entrega del correo. Las cuentas sin correo guardado requieren asistencia para recuperar el acceso.

## Validación

`npm run test:password-reset` prueba en navegador la solicitud con `202` vacío, validaciones, enlace incompleto, confirmación con `204`, token vencido, reintento tras fallo de red y el flujo de cambio obligatorio tras `403 PASSWORD_CHANGE_REQUIRED` (validación, envío a `POST /loyalty/auth/password-change` y expiración). Las llamadas de API se simulan; no prueba entrega real de correo ni modifica cuentas.
