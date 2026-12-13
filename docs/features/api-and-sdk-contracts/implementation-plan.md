# Feature: contratos de API y SDK de Bee Cuore Lite

## Estado

- **Rama:** `feat/api-and-sdk-contracts`.
- **Referencia:** Bee Cuore `agente-dos`.
- **Tipo:** contrato transversal HTTP y fachada de servicios para módulos.
- **Estado:** documentación de arquitectura y plan cerrada como baseline de diseño. Las decisiones de contrato siguen pendientes de ratificación antes de implementar.
- **Dependencias:** identidad y cuentas, Tenant, motor universal de módulos, comunicaciones realtime, Files e instalación/operación.

## Especificación

- [Arquitectura de contratos de API y SDK](api-and-sdk-architecture.md)

## Límites para evitar duplicaciones

Esta feature no vuelve a definir:
- autenticación, sesiones, MFA, bootstrap de Owner ni recuperación;
- modelo Tenant, membership, roles o permisos de negocio;
- manifiesto, catálogo de capacidades, permisos declarados, lifecycle y eventos del runtime;
- transporte realtime y distribución de eventos;
- contratos internos de Files y almacenamiento;
- instalación, migraciones y operación de la plataforma.

El runtime de módulos es la autoridad para las capacidades y permisos. Esta feature definirá cómo se publican y consumen sus APIs, y cómo se normalizan los contratos HTTP de producto y módulos.

## Fase 1. Auditoría de referencia

- [x] Inspeccionar servidor Fastify, scopes de plugins y runtime de rutas dinámicas.
- [x] Inspeccionar guards de autenticación y autorización.
- [x] Inspeccionar contratos de servicios host y su scope por módulo.
- [x] Inspeccionar rutas de Time Tracking y Connected Devices.
- [x] Identificar contratos existentes de manifiesto, capacidades y permisos para evitar duplicarlos.
- [x] Crear inventario inicial de rutas de Access, Accounts, Identity, Organizations, Teams, Files, Documents, Time Tracking, Connected Devices, Notifications, Messages, Marketplace, Mail, Bulk Operations y Platform Admin.
- [x] Revisar una muestra representativa de suites de rutas, validación, autorización, errores, idempotencia y aislamiento.
- [x] Inspeccionar baseline tecnológico del servidor y el cliente HTTP Angular de Documents.
- [x] Documentar divergencias observadas de schemas, errores, paginación, idempotencia y token handling.
- [~] Inventario de rutas y handlers: se conserva como muestra representativa; no se declara exhaustivo. Completarlo sobre el alcance real de Lite antes de implementar.
- [~] Clientes frontend: inspeccionado Documents como muestra. Revisar los clientes que entren en el alcance de Lite y decidir la generación de tipos durante el diseño de implementación.
- [~] Credenciales de dispositivo e integraciones externas: se han separado conceptualmente de la sesión de usuario; completar la auditoría de flujos concretos antes de exponerlos como API estable.

**Criterio documental:** baseline de arquitectura, límites y propuestas documentados. **Criterio previo a implementación:** inventario concreto de Lite, flujos de credenciales y contratos de cada endpoint dentro del alcance, con evidencia de código y pruebas.

## Fase 2. Baseline documental del contrato HTTP — cerrada

La arquitectura deja documentadas las convenciones propuestas para rutas, schemas, errores, paginación, idempotencia, concurrencia, seguridad y versionado. No se han fijado todavía los valores ni formatos definitivos: las decisiones del apartado 6 de la arquitectura se ratificarán antes de implementar el primer contrato público.

## Fase 3. Baseline documental del SDK — cerrada

La arquitectura deja establecidos la separación frontend/backend, el principio de capacidades del host, el mínimo privilegio y las reglas de compatibilidad. Quedan pendientes de diseño de implementación el mecanismo de inyección, el transporte concreto del cliente, los errores/timeouts/reintentos/cancelación y los ejemplos/fixtures ejecutables.

**Criterio de salida documental:** responsabilidades, límites, riesgos y propuestas documentados sin duplicar identidad, Tenant, runtime ni comunicaciones. **No equivale a contrato implementado ni a decisiones técnicas ratificadas.**

## Fase 4. Diseño de implementación y verificación (requiere autorización explícita)

- Implementar schemas y validación compartida.
- Implementar envelope de error y correlación.
- Implementar paginación e idempotencia donde se haya aprobado.
- Implementar SDK backend/frontend y adaptadores.
- Añadir tests unitarios, integración, compatibilidad y seguridad.
- Verificar contratos con dos módulos de ejemplo.
- Ejecutar CI y registrar SHA/resultados.

**Criterio de salida:** contrato implementado y compatible, con pruebas reproducibles. La implementación requiere autorización explícita.

## Regla de trabajo

Esta rama contiene documentación. No modifica código funcional de Bee Cuore ni de Lite, no sincroniza otras ramas y no ejecuta despliegues. No se eligen librerías ni límites arbitrarios sin revisar el baseline de tecnología y pruebas de referencia.


## Cierre de la etapa documental

La feature queda cerrada en su alcance documental. No se abrirán más documentos para repetir contratos ya definidos. El siguiente trabajo relacionado será la revisión global de coherencia arquitectónica y, cuando se autorice la implementación, la ratificación de las decisiones abiertas sobre el alcance real de Lite.

El inventario exhaustivo de Bee Cuore y la inspección de todos sus clientes no son condiciones para mantener abierta indefinidamente esta especificación: son tareas de contraste que deberán realizarse sobre los componentes y endpoints que Lite vaya a implementar. No se afirma que esa auditoría exhaustiva esté hecha.
