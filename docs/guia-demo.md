# Guía de demostración y evidencias

## Inicio local

1. Configura PostgreSQL, copia `backend\.env.example` como `backend\.env` y
   completa las credenciales privadas siguiendo el [README](../README.md).
2. Ejecuta `npm run start:api` y, en otra terminal, `npm start`.
3. Abre `http://localhost:4200/catalogo` para el catálogo público o
   `http://localhost:4200/back-office` para iniciar sesión como administrador
   o agente.
4. La documentación interactiva del API está en `http://localhost:3000/docs`.

No uses las credenciales de ejemplo en despliegues. Las claves reales viven en
el archivo local ignorado `backend\.env`.

## Recorrido funcional

- **Catálogo:** filtra inmuebles por ubicación, tipo, modalidad, disponibilidad,
  precio y características; abre el detalle y revisa la galería.
- **Back Office:** el panel resume ocupación, contratos, ingresos, pagos y
  garantías. Inmuebles y arrendatarios permiten gestionar los datos propios;
  la galería permite cargar, cambiar portada y quitar fotografías.
- **Contratos:** registra contratos pendientes, edítalos antes de activarlos,
  aplica transiciones de estado y renueva contratos activos con nuevas fechas
  y canon.
- **Pagos y garantías:** registra obligaciones, abonos parciales o completos,
  comprobantes y observaciones; consulta el historial de movimientos de cada
  garantía.
- **Reportes:** selecciona las consultas disponibles, aplica filtros y exporta
  a CSV. Para PDF usa **Guardar como PDF** en el diálogo de impresión del
  navegador.

## Capturas

| Evidencia | Archivo |
| --- | --- |
| Catálogo público cargado desde el API | [catalogo.png](./evidencias/catalogo.png) |
| Detalle de inmueble | [catalogo-detalle.png](./evidencias/catalogo-detalle.png) |
| Acceso al Back Office | [acceso-back-office.png](./evidencias/acceso-back-office.png) |
| Dashboard administrativo | [back-office-panel.png](./evidencias/back-office-panel.png) |
| Gestión de contratos | [contratos-back-office.png](./evidencias/contratos-back-office.png) |
| Obligaciones y abonos | [pagos-back-office.png](./evidencias/pagos-back-office.png) |
| Reportes y exportación | [reportes-back-office.png](./evidencias/reportes-back-office.png) |
| Ocupación por período | [ocupacion-periodo.png](./evidencias/ocupacion-periodo.png) |
| Agenda e historial de visitas | [visitas.png](./evidencias/visitas.png) |

Las capturas se guardan en `docs/evidencias/`. No incluyen credenciales.

## Verificación automatizada realizada

- `npm run build`: compilación Angular correcta; el bundle inicial es de
  473.46 kB, bajo el límite de 500 kB.
- `npm test -- --watch=false`: 15 pruebas pasaron en 5 archivos.
- `backend: npm run build`: compilación NestJS correcta.
- Smoke test local: catálogo público HTTP 200; acceso administrativo autenticado;
  reporte de ocupación válido con tasas entre 0 y 100; fecha inválida HTTP 400;
  reporte de ingresos HTTP 200.
- El reporte de ocupación también se ejecutó desde el Back Office y mostró 15
  inmuebles para el período consultado.

## Modelo y API

- [Modelo de dominio y cardinalidades](./modelo-dominio.md)
- [Colección Postman](./InmoGestion360.postman_collection.json)
- API REST documentada con Swagger en `/docs`.
