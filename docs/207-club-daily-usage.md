# Club 207: Aperturas y navegación de la clientela

Estado: aprobado, implementado y verificado el 28-12-2026. Sin despliegue.
El usuario confirmó abrir/navegar Mi Club y retiró rentabilidad.
Spec: bodega-soft-nx/apps/club-web/specs/207-club-daily-business-dashboard/spec.md.
Plan API: bodega-api/specs/207-club-daily-business-dashboard/plan.md.

## Alcance y archivos

Instrumentar shell real autenticado; tracker sin UI ni bloqueo de acciones.
Sin clics, duración, anónimos, mock ni datos de formularios.
- src/components/mi-club/club-usage-tracker.tsx, dentro de essential-shell.
- src/lib/club-usage.ts: mapa ruta/sección y deduplicación/emisor testeables.
- src/lib/loyalty-api.ts: ingesta Bearer con authedRequest del proveedor.
- tests/club-usage.test.mjs y verificación de navegador según patrón del repo.

## Semántica

Apertura por documento/socio, vista inicial separada. A/B/A son tres vistas.
Query/hash/token refresh/rerender no. Prefetch/render servidor/documento
oculto no cuentan. Al volver visible, medir solo la sección pendiente si
difiere de la última mostrada. Reload/otra pestaña es otra apertura; backend
deduplica personas por socio. Cubrir StrictMode/remount.

Mismo UUID en retry acotado, sin persistencia offline. Logout/cambio de socio
descarta pendientes, sin enviar eventos antiguos bajo otra identidad.
Sin toast de fallo ni token/query/nombre/memberId en el evento. Hora servidor,
sin replay offline de hechos antiguos.

## Tareas

- [x] Aprobar plan coordinado y disponer de contrato de ingesta.
- [x] Leer guía local relevante de Next instalada antes de escribir código.
- [x] Mapear rutas reales y excluir /club-mock.
- [x] Implementar helper, emisor y tracker dentro de shell real.
- [x] Probar StrictMode/remount, A/B/A, token refresh y cambio de socio.
- [x] Probar documento oculto, visibilidad inicial y rutas desconocidas.
- [x] Probar retry/fallo de red sin bloquear UI.
- [x] Lint, tipos, tests relevantes, build y QA navegador.
- [x] Verificar contra backend aislado sin inflar producción.
- [x] Documentar activación coordinada de cobertura, sin desplegar.
## Ajustes y verificación

Volver visible/foco en otro día Caracas registra una vista de presencia, sin
inventar otra apertura. Tipos/lint y build aprobados; 6 pruebas del tracker
y 1 prueba de navegador sobre shell real con HTTP sintético. Esta última
cubre apertura/vista, navegación A/B/A, query/hash sin evento, recarga y retry
con mismo UUID. El build conserva una advertencia CSS ajena a esta feature
en mi-club.css:309. Ver contraparte verification.md para activación coordinada.
