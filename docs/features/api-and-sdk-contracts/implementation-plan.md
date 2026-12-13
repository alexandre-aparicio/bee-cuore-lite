# Feature: contratos de API y SDK de Bee Cuore Lite

## Estado

- **Rama:** `feat/api-and-sdk-contracts`.
- **Referencia:** Bee Cuore `agente-dos`.
- **Tipo:** contrato transversal HTTP y fachada de servicios para módulos.
- **Estado:** auditoría inicial y propuesta de estructura; pendiente ampliar inventario y ratificar decisiones.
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
- [ ] Completar el inventario de todas las rutas y handlers de plugins de primera parte y sus schemas.
- [x] Inspeccionar el cliente HTTP de Documents como muestra; falta ampliar el inventario a los demás clientes frontend y generación de tipos.
- [ ] Revisar flujos de credenciales de dispositivo e integraciones externas sin redefinir identidad.

**Criterio de salida:** inventario completo de contratos HTTP, autenticación y servicios host con evidencia de código y pruebas. El inventario inicial y la muestra de tests ya están documentados; falta cobertura exhaustiva.

## Fase 2. Cerrar contrato HTTP

1. Ratificar prefijo y versionado.
2. Definir schemas de params/query/body/response.
3. Definir envelope de error y catálogo de códigos.
4. Definir paginación, ordenación y filtros.
5. Definir idempotencia y control de concurrencia donde aplique.
6. Definir seguridad, límites, CORS/CSRF y rate limits.
7. Definir generación de OpenAPI y tipos desde una fuente común.

**Criterio de salida:** contrato HTTP consistente, versionado y verificable, sin duplicar identidad o permisos.

## Fase 3. Cerrar SDK

1. Definir API backend de capacidades inyectadas por host.
2. Definir cliente frontend sin exponer tokens brutos.
3. Definir errores tipados, timeouts, reintentos y cancelación.
4. Asegurar que el cliente frontend no recibe ni expone refresh tokens y que la sesión queda gestionada por el host.
5. Definir compatibilidad/deprecación de capacidades.
6. Crear ejemplos de módulos y fixtures de contrato.

**Criterio de salida:** un módulo puede consumir servicios host sin acceso a internals ni acoplamiento a la infraestructura.

## Fase 4. Diseño de implementación y verificación (requiere autorización)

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
