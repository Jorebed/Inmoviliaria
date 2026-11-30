# InmoGestión 360

Aplicación full-stack para la gestión inmobiliaria. El frontend usa Angular 22,
standalone y Angular Material; el backend es una API REST NestJS con PostgreSQL,
TypeORM, validación, Swagger y autenticación JWT con roles.

## Requisitos

- Node.js 20+ y npm.
- PostgreSQL 15+ ejecutándose localmente.
- Una base vacía `Inmoviliaria` (o ajusta `DATABASE_URL`).

## Configuración y ejecución (PowerShell)

```powershell
npm install
Copy-Item backend\.env.example backend\.env
```

Edita `backend\.env` con los datos de tu PostgreSQL, una clave JWT aleatoria y
una contraseña de administrador de al menos 12 caracteres. No guardes ese
archivo ni compartas credenciales. Para desarrollo, TypeORM crea el esquema y
el primer arranque carga datos ficticios (25 inmuebles, 10 propietarios, 5
oficinas, 15 arrendatarios, 20 contratos, 60 pagos y 20 visitas). El usuario
administrador se crea cuando `INITIAL_ADMIN_EMAIL` y `INITIAL_ADMIN_PASSWORD`
están configurados.

En producción, `synchronize` y la carga de datos ficticios se desactivan.
Aplica primero las migraciones revisadas con `npm run db:migrate`; el primer
arranque puede crear el usuario administrador configurado mediante variables
de entorno.

Para aprovisionar las seis cuentas iniciales solicitadas, define
`INITIAL_USERS_JSON` en `backend\.env` como un arreglo JSON de al menos seis
cuentas, cada una con un correo único, contraseña de 12 caracteres o más y rol
`administrador`, `agente` o `arrendatario`. Para cuentas de arrendatario agrega
`tenantNumber` entre 1 y 15 para vincularlas con los datos de demostración. Por
ejemplo, el valor puede ser una sola línea:

```text
INITIAL_USERS_JSON=[{"email":"admin@inmo360.local","password":"CAMBIAR-CLAVE-ADMIN-123","role":"administrador"},{"email":"agente1@inmo360.local","password":"CAMBIAR-CLAVE-AGENTE-123","role":"agente"},{"email":"agente2@inmo360.local","password":"CAMBIAR-CLAVE-AGENTE-456","role":"agente"},{"email":"agente3@inmo360.local","password":"CAMBIAR-CLAVE-AGENTE-789","role":"agente"},{"email":"inquilino1@inmo360.local","password":"CAMBIAR-CLAVE-INQUILINO-123","role":"arrendatario","tenantNumber":1},{"email":"inquilino2@inmo360.local","password":"CAMBIAR-CLAVE-INQUILINO-456","role":"arrendatario","tenantNumber":2}]
```

Reemplaza todos los valores de ejemplo por credenciales privadas antes de
iniciar el backend. Cuando `INITIAL_USERS_JSON` está definido, estas cuentas
reemplazan la creación individual mediante `INITIAL_ADMIN_EMAIL` y
`INITIAL_ADMIN_PASSWORD`; las contraseñas se guardan únicamente como hashes.

```powershell
npm run start:api
```

En otra terminal, desde la raíz:

```powershell
npm start
```

Abre `http://localhost:4200/back-office`. Inicia sesión con el correo y la
contraseña que configuraste en el entorno. La documentación interactiva de la
API queda en `http://localhost:3000/docs`. Si cambias el origen de Angular,
configura `FRONTEND_ORIGIN`.

## Desarrollo y comprobaciones

```powershell
npm run build
npm test -- --watch=false
npm run build:api
```

`NODE_ENV=production` desactiva `synchronize` y las semillas demo; en despliegues
se deben aplicar migraciones revisadas antes de iniciar la API. El esquema
automático está habilitado solo para desarrollo.

## Funcionalidades de primera fase conservadas

- Catálogo en tarjetas/tabla, búsqueda, filtros combinables, detalle y galería
  con imagen alternativa.
- Administración inicial de inmuebles, propietarios y oficinas.
- Gestión de visitas con historial, filtros y prevención de doble reserva.
- Dashboard de inmuebles y visitas, reportes imprimibles y rutas inexistentes.

Estas pantallas consultan y actualizan la API y PostgreSQL. El catálogo usa un
endpoint público que solo devuelve información del inmueble, sin datos de
propietarios o clientes. Dashboard, administración, visitas e informes
requieren una sesión de administrador o agente; los cambios y errores del
servidor se muestran en la interfaz. Las características específicas de villas
y locales se convierten al formato JSON de la API.

## Back Office de segunda fase

- Ingreso con JWT y roles `administrador`, `agente` y `arrendatario`. El
  servidor aplica permisos y el usuario arrendatario solo consulta contratos y
  pagos vinculados a su cuenta.
- Alta de arrendatarios y contratos; activación, finalización y cancelación de
  contratos, edición de contratos pendientes y renovación; validación
  transaccional de disponibilidad y fechas superpuestas.
- Referencias y estado del arrendatario; registro de pagos con fecha,
  comprobante y observaciones; historial de movimientos de garantías.
- Gestión de inmuebles desde el panel conectado a PostgreSQL, incluida la
  validación de precios según modalidad y protección de disponibilidad cuando
  existe un contrato activo.
- Obligaciones únicas por período, abonos parciales/completos y saldos.
- Movimientos justificados de garantías y cálculo de saldo por devolver.
- Reportes de inmuebles, ingresos por período, pagos vencidos, cuenta de
  arrendatarios, historial contractual por inmueble, contratos activos por
  oficina, contratos por vencer, garantías pendientes y ocupación por período.
- Indicadores y gráficos del panel consultados desde PostgreSQL.
- Carga y administración de fotografías de inmuebles; archivos JPEG, PNG y
  WebP limitados a 5 MB; selección de portada y eliminación de imágenes.
- Exportación de cualquier reporte a CSV e impresión del reporte como PDF
  desde el diálogo de impresión del navegador.

La ocupación por período se calcula usando los días de los contratos activos o
finalizados que se solapan con el intervalo seleccionado (límites inclusivos);
el servicio combina intervalos superpuestos por inmueble para evitar duplicar
días y limita la consulta a diez años.

## Estructura

- `src/app/features/back-office/`: panel Material integrado con HttpClient.
- `src/app/core/services/admin-api.service.ts`: cliente HTTP tipado.
- `src/app/core/services/legacy-api.service.ts`: integración de las pantallas
  iniciales con la API.
- `src/app/core/services/auth.guard.ts`: protección de las rutas de gestión.
- `backend/src/domain.entity.ts`: entidades y relaciones TypeORM.
- `backend/src/domain.service.ts`: validaciones, operaciones y reglas de negocio.
- `backend/src/domain.controller.ts`: API REST con autorización por rol.
- `backend/src/auth.controller.ts`: inicio de sesión JWT.
- `docs/modelo-dominio.md`: clases, cardinalidades y decisiones de persistencia.
- `docs/guia-demo.md`: recorrido de funcionalidades, capturas y comprobaciones.
- `docs/InmoGestion360.postman_collection.json`: solicitudes de ejemplo.
