# Paridad API, DTO, errores, MCP y Event Delivery — adopción Lite

- Autoridad arquitectónica: Bee Cuore V2, fase Paridad arquitectónica Bee Cuore / Bee Cuore Lite.
- Referencia: auditoría estática API/DTO/MCP/Event Delivery en Bee Cuore V2.
- Tipo: adopción documental; no es evidencia de implementación.
- Fuera de alcance: código funcional, tests, builds, migraciones, Actions y workflows.

## 1. Regla de paridad

Bee Cuore Lite adopta exactamente los mismos contratos API, DTO, errores, eventos, MCP, Query Runtime, Durable Job Runtime y Event Delivery Runtime que Bee Cuore. No se crean variantes Lite de esos motores.

Diferencias permitidas:
- Lite resuelve exactamente un Tenant operativo por instalación y admite varias localizaciones dentro de él.
- Lite no incorpora Control Plane multi-tenant, Super Organization ni PlatformMembership de operador SaaS.
- Bee Cuore mantiene scopes Platform y Tenant separados y múltiples Tenants aislados.
- El scope de Lite se deriva de la instalación y del contexto validado por servidor; el cliente no puede enviar un tenantId arbitrario para seleccionar contexto.
- Edición, distribución y entitlement no sustituyen membership, autorización ni ACL.

## 2. Contratos comunes adoptados

### API y DTO
- Contratos de módulo y operación versionados; no se publican schemas Mongo.
- DTOs de entrada expresan intención y usan referencias opacas; DTOs de salida allowlisted.
- Opaque Reference Codec común; decode nunca concede autorización.
- Paginación, orden, límites, nulabilidad, fechas UTC, unidades y moneda declarados.
- Idempotency key en comandos que pueden repetirse.
- Module Runtime y SDK validan versión/rango de compatibilidad de dependencias.

### Execution Context
- Principal explícito (usuario/servicio/plataforma cuando aplique).
- Scope Platform/Tenant/Service explícito.
- Tenant y Location refs opacos cuando correspondan.
- Edition Profile resuelto por servidor; no es permiso.
- Request/correlation IDs y deadline/cancellation propagados.
- Lite no simula Platform Context ni crea Tenant default para identidades de plataforma.

### Errores
Lite adopta el catálogo estable común: VALIDATION_FAILED, UNAUTHENTICATED, FORBIDDEN, NOT_FOUND, CONFLICT, IDEMPOTENCY_CONFLICT, PRECONDITION_FAILED, RATE_LIMITED, DEPENDENCY_UNAVAILABLE, DEADLINE_EXCEEDED e INTERNAL_ERROR.

Las respuestas no exponen stacks, consultas, colecciones, secretos, tokens ni IDs internos. La política anti-enumeración se mantiene.

### Eventos
- Envelope tipado y versionado con eventId, eventType, schemaVersion, producer, aggregateRef, scope, correlation/causation IDs y payload allowlisted.
- Outbox/Inbox, deduplicación, retry, dead-letter, replay y reconciliation en Event Delivery Runtime.
- Commit marker recuperable cuando no haya atomicidad transaccional demostrable.
- At-least-once con consumidores idempotentes para eventos críticos; best-effort solo declarado.
- SSE/WebSocket es transporte, nunca fuente de verdad.

### MCP
- Providers usan Tool Provider Contract; consumers usan Bee MCP Client.
- Bee MCP Runtime centraliza discovery, schema validation, principal/scope, policy, approval, límites, timeout/cancellation, idempotencia, audit y telemetry.
- Approval ligado a tool/version, principal, recurso y hash de argumentos.
- El owner del dominio reautoriza la operación.
- AI Providers mantiene adapters, conexiones y secretos fuera del MCP Runtime.

## 3. Reglas de persistencia y ownership

- Query Runtime es la única vía de persistencia para todos los módulos, handlers, workers, jobs, outbox/inbox, aggregate y bulk.
- Cada colección/agregado tiene un owner único.
- Lecturas cross-owner se hacen mediante contratos tipados o read models autorizados; nunca mediante colecciones privadas.
- Query Runtime aplica scope derivado de Execution Context y Policy Compiler.
- Un módulo conserva invariantes de su dominio, pero no implementa un motor de persistencia alternativo.
- Durable Job Runtime es único; cada módulo conserva payload, handler e invariantes de dominio.
- Event Delivery Runtime es único; cada owner conserva sus schemas y eventos de dominio.

## 4. Aplicación al perfil Lite

| Elemento | Lite | Contrato |
|---|---|---|
| Tenant scope | Uno, derivado del servidor/instalación | Query/API/MCP común |
| Location scope | Varias localizaciones dentro del Tenant único | Mismo contrato |
| Platform scope | No aplica para Control Plane SaaS | No crear scopes ficticios |
| Service principal | Permitido para procesos internos autorizados | Mismo contrato |
| Edition Profile | Lite | Resolver por servidor; no autoriza |
| IDs externos | Opaque refs | Codec común |
| Jobs/eventos | Mismos runtimes | Sin colas/buses Lite privados |
| MCP providers/consumers | Mismos contratos | Sin registry/client privado |
| Distribución | Paquetes compatibles instalables según catálogo Lite | No bifurca el motor |

## 5. Evidencia y límites

La auditoría V1 identifica brechas concretas en MCP Core, Event Bus, Audit Outbox, Tenant Context y repositories de Documents, Time Tracking y Connected Devices. Esos hallazgos son baseline de migración; no son prueba de que Lite contenga los mismos defectos.

El repositorio bee-cuore-lite inspeccionado es documental. Esta actualización registra la adopción del contrato, pero no acredita fuentes de runtime, conformidad ni paridad implementada. No se debe interpretar como ausencia de código en un repositorio de software no identificado.

## 6. Criterio de aceptación para Lite

Lite solo se considerará conforme cuando la implementación real demuestre:
1. Mismo Query Runtime y mismas Query Specifications.
2. Mismo Bee MCP Runtime y Tool Provider/Client contracts.
3. Mismos DTOs públicos, errores y reglas de versionado.
4. Mismo Event Delivery y Durable Job Runtime.
5. Scope Tenant único resuelto en servidor y múltiples Location refs válidas.
6. Opaque references en todos los DTOs y eventos externos.
7. Owners únicos y cero accesos directos a colecciones ajenas.
8. Autorización final del owner y ACL en cada operación.
9. Pruebas de contrato, aislamiento, idempotencia y recuperación planificadas para la fase de implementación.

Esta adopción es documental. No modifica ni valida implementación.
