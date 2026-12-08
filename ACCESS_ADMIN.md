# Directorio y bitácora del portal Guatemala

La cuenta `data@maxikash.mx` abre **Administración de accesos** en la barra superior.
Puede agregar, editar o retirar un correo y seleccionar Principal, Distribuidores,
Cartera y Descarga Cartera. La administración no se delega ni se puede borrar.

La matriz inicial permanece en `MXK_ACCESS_POLICY`, con las excepciones existentes
de Alejandro, Cipriano y la cuenta administradora. Los cambios se superponen a esa
matriz en el Blob privado existente, dentro de `portal-access/production/`.
Preview usa un prefijo independiente y nunca modifica permisos de Production.

Cada petición revisa el directorio sin caché. Al retirar un correo, su cookie deja
de autorizar nuevas peticiones. Los datos ya descargados en un navegador no se
pueden retirar a distancia. Las modificaciones usan ETag para evitar sobrescribir
cambios hechos desde otra ventana. Si falla el almacenamiento no se amplía el
acceso; el administrador conserva la posibilidad de volver a intentar.

Los módulos aceptan permisos firmados por el portal para nuevos usuarios. Se
mantienen los ámbitos por distribuidor o sucursal que ya existían. Las descargas
de Cartera se autorizan de nuevo en el servidor. No se aceptan tokens Google
directos en Distribuidores Production: el acceso pasa por la sesión central.

La bitácora registra ingresos aceptados y rechazos de cuentas verificadas por
Google a partir de su activación. No reconstruye eventos anteriores. Cada evento
es un archivo privado independiente, con conservación de 180 días y lectura
paginada de 20 registros, exclusiva del administrador. No guarda credenciales.
El directorio conserva además los últimos 200 cambios de permisos con fecha,
administrador, correo afectado y permisos resultantes.

Pruebas relevantes:
`node --import ./tests/blob-setup.mjs --test tests/access-admin*.test.mjs tests/auth.test.mjs tests/inactivity.test.mjs tests/fresh-entry.test.mjs tests/production-session.test.mjs tests/module-session.test.mjs`

Las pruebas usan almacenamiento y usuarios ficticios aislados; nunca escriben
en el directorio real ni usan credenciales de Google.
