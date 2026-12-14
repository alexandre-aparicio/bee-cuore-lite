# Contrato universal de consultas y Bee MCP Runtime — adopción Lite

- **Estado:** adopción documental del contrato universal V2; no implementado ni validado en Lite.
- **Rama:** `main`.
- **Ámbito:** core, servicios internos, módulos nativos, módulos oficiales instalables y extensiones de Bee Cuore Lite.
- **Autoridad normativa compartida:** [Bee Cuore V2 — contrato universal de consultas de datos e integración MCP](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/universal-module-data-query-and-mcp-integration-contract.md).
- **Principio:** Lite adapta el contexto y la distribución de capacidades; no crea una arquitectura alternativa de consultas, persistencia o MCP.

## 1. Decisión obligatoria

Todos los módulos de Lite utilizan exactamente los mismos contratos y mecanismos que Bee Cuore V2 para:

1. Consultar y modificar datos mediante el Query Runtime universal.
2. Publicar tools mediante el Tool Provider Contract.
3. Consumir tools mediante Bee MCP Client.
4. Resolver identidad, contexto, permisos, ACL, entitlement y límites.
5. Aplicar idempotencia, auditoría, redacción y observabilidad.

No se permiten query builders privados, repositorios base alternativos, conexiones directas a la base de datos ni servidores/clientes MCP particulares de cada módulo.

La condición de módulo de sistema, oficial instalable, nativo, ZIP o extensión no cambia el contrato. Tampoco lo cambia el perfil Lite.

## 2. Contexto de ejecución en Lite

Lite mantiene exactamente un Tenant por instalación y puede gestionar varias localizaciones dentro de ese Tenant.

- El backend resuelve el Tenant único a partir del contexto validado de la instalación y de la sesión/membership.
- El cliente y los módulos no eligen el Tenant ni pueden sustituirlo enviando un `tenantId`.
- Una cuenta debe tener una membership activa para acceder al Tenant.
- `locationId` puede limitar una operación a una localización, pero nunca sustituye `tenantId` ni constituye por sí solo una frontera de aislamiento.
- El contexto de usuario y el contexto de servicio son tipos distintos y explícitos.
- El bootstrap dispone de un contexto técnico limitado, no reutilizable por operaciones ordinarias.
- Lite no necesita `PlatformServiceContext`, `PlatformMembership`, Super Organization ni operaciones cross-tenant de Control Plane.

La omisión de contextos exclusivos de plataforma no crea un segundo runtime. Lite utiliza las mismas interfaces compartidas con el conjunto de contextos permitido por su edición.

## 3. Query Runtime universal

### 3.1 Pipeline obligatorio

Toda lectura o escritura de cualquier módulo recorre el mismo pipeline:

1. **Execution Context Resolver:** valida y entrega el contexto de usuario, servicio o bootstrap autorizado.
2. **Domain Repository:** interfaz tipada propiedad del módulo dueño de los datos.
3. **Query Specification:** filtro, proyección, orden, paginación, lookup, aggregate o comando tipado.
4. **Query Policy Compiler:** aplica tenant scope, location scope, ownership, clasificación, campos permitidos y límites.
5. **Query Runtime / Executor:** ejecuta mediante el adaptador de persistencia del core.
6. **Result Mapper:** produce DTO/proyección explícita, nunca documentos raw.
7. **Audit / Telemetry:** registra operaciones sensibles, duración, volumen y correlación con redacción.

El orden y las responsabilidades son los del contrato V2. No existe un camino especial para módulos Lite, jobs, tools MCP, imports o procesos programados.

### 3.2 Ownership y repositorios

- Cada módulo conserva la propiedad de sus entidades, reglas, invariantes, índices y repositorios de dominio.
- El repositorio exige un contexto validado y declara el scope de sus datos.
- Un módulo solo accede a sus datos mediante su repositorio o a los servicios/API públicos del módulo owner.
- Un módulo no consulta colecciones privadas de otro módulo.
- El core proporciona el runtime, el lenguaje de consultas, los adaptadores y las políticas transversales.

### 3.3 Lenguaje de consultas

Todos los módulos usan las mismas Query Specifications tipadas para:

- get, list/find, lookup y count;
- filtros, proyecciones y ordenación;
- paginación estable por cursor;
- agregaciones y relaciones declaradas;
- create, update, delete y comandos condicionales;
- bulk operations;
- transacciones y reservas atómicas.

Los builders del SDK son fachadas de conveniencia: compilan al mismo contrato y nunca ejecutan consultas fuera del runtime.

### 3.4 Reglas de aislamiento

- El Query Runtime inyecta el Tenant scope desde el contexto validado.
- Ningún caller puede suprimir o reemplazar ese scope.
- Los filtros por localización son adicionales y deben comprobar que la localización pertenece al Tenant efectivo.
- Los lookups y agregaciones validan el scope de cada recurso/colección implicado.
- Los joins entre dominios pasan por el owner o por read models publicados con política explícita.
- Las claves de unicidad declaran si son globales o Tenant-scoped.
- La idempotencia y concurrencia se resuelven mediante índices/contratos atómicos, no con patrones find-then-insert.

### 3.5 Prohibiciones

En código ordinario de módulos queda prohibido:

- `db.collection()`, `MongoClient`, `Collection`, cursores o conexiones raw;
- pipelines arbitrarios o filtros de base de datos aportados por el cliente;
- repositorios base, helpers de tenant o query builders privados;
- pasar un `tenantId` arbitrario como autoridad;
- acceder a colecciones privadas de otro módulo;
- devolver documentos de persistencia directamente a APIs;
- ejecutar bulk, lookup, exportaciones o jobs como bypass del Query Runtime.

Las operaciones de infraestructura —bootstrap, migraciones, backup/restore y reparación— usan interfaces técnicas limitadas, auditadas y no disponibles a módulos ordinarios.

## 3.6 Referencias opacas e IDs internos

Lite utiliza el mismo OpaqueReferenceCodec del core compartido V2. No se crea un codec local ni cada módulo implementa su propio enmascarado.

- Los IDs internos de MongoDB y las claves primarias de dominio no se exponen directamente en DTOs públicos, APIs, eventos externos o resultados MCP cuando el contrato requiere una referencia opaca.
- La referencia declara/bindea el tipo de recurso y el propósito/audience permitido; el codec valida integridad, versión y expiración.
- Cuando la política lo requiera, la referencia se liga a sesión y/o contexto de Tenant. Las referencias de plataforma y Tenant son tipos distintos.
- Desenmascarar o resolver una referencia solo recupera el identificador interno; nunca concede autorización.
- El owner del dominio vuelve a comprobar TenantMembership, permisos, ACL, estado, entitlement y demás reglas antes de leer o modificar el recurso.
- No se aceptan IDs internos, tenantId ni locationId enviados por el cliente como prueba de pertenencia.
- La rotación de claves, versionado, expiración y compatibilidad de referencias pertenecen al codec/Secret Manager común, no al módulo.

## 4. Bee MCP Runtime universal

### 4.1 Un único runtime

Bee MCP Runtime es el único mecanismo para registrar, descubrir y ejecutar tools MCP en Lite y Bee Cuore. El contrato V2 es obligatorio para todos los módulos, sin excepciones por distribución.

El runtime es responsable de:

- protocolo/transporte y registro/discovery;
- validación de schemas de entrada y salida;
- resolución del principal y contexto;
- permisos, ACL, entitlements y límites;
- approvals/confirmaciones cuando proceda;
- timeout, cancellation, rate/budget limits;
- idempotencia de operaciones con efectos;
- auditoría, redacción y telemetría.

El módulo Bee MCP puede distribuir la superficie funcional y de administración como módulo oficial instalable; eso no autoriza a crear un segundo runtime ni a que cada módulo tenga su servidor MCP.

### 4.2 Publicar tools: Tool Provider Contract

Cuando un módulo ofrece capacidades a través de MCP:

1. Declara tools tipadas, con `toolId`, owner, versión y schemas.
2. Bee MCP Runtime registra y descubre esas definiciones.
3. La lógica se ejecuta en el servicio de dominio del módulo owner.
4. El owner revalida contexto, permiso, ACL, estado, entitlement y reglas de negocio justo antes del efecto.
5. Las lecturas/escrituras se ejecutan mediante el Query Runtime universal.

El nombre de una tool o su visibilidad no concede autorización.

### 4.3 Consumir tools: Bee MCP Client

Cuando un módulo invoca una tool:

1. Usa Bee MCP Client / Invocation Contract.
2. Bee MCP resuelve tool, principal, contexto, permisos, entitlement, proveedor y ejecución.
3. El resultado vuelve tipado y redactado al módulo consumidor.

El módulo no crea su propio cliente MCP, no conecta directamente con servidores MCP remotos y no almacena credenciales de transporte/proveedor.

Un módulo puede publicar y consumir tools a la vez. Ambos caminos utilizan Bee MCP Runtime.

### 4.4 Bee AI Providers y secretos

Bee AI Providers es el owner único del catálogo de proveedores/modelos, adapters, conexiones, secretos cifrados, rotación y revocación.

- Bee MCP solicita capacidades/conexiones autorizadas al servicio server-side de AI Providers.
- Los módulos funcionales no leen colecciones ni secretos de AI Providers.
- No se permite que un módulo mantenga adapters, catálogos o almacenes de credenciales paralelos.
- Un uso de IA que no sea una invocación MCP puede consumir una API tipada del owner; no puede saltarse sus controles ni acceder directamente a secretos.

## 4.5 Medición de uso, cuotas y accounting MCP

Lite adopta la separación de owners de Bee Cuore V2. Ningún módulo consumidor implementa su propio contador, presupuesto, pricing, reserva o facturación MCP.

| Dato/decisión | Owner compartido |
|---|---|
| Ejecución técnica de tool, estado y resultado | Bee MCP Runtime Execution Ledger |
| Consumo técnico de IA/MCP (requests, tokens reportados, provider/model, outcome) | Bee MCP Usage Ledger |
| Tarifas/precios de origen por provider/model | Bee AI Providers |
| Budgets, cuotas, reservas, counters, alertas, precio aplicado y reconciliación | Bee Usage Governance & Billing |
| Permiso de la operación/recurso | Owner de dominio + authorities de autorización |

Reglas para Lite:
- El pipeline de consumo es el mismo para todos los módulos y tools.
- Los módulos no escriben directamente en ledgers, counters ni tablas de billing.
- Las reservas y accounting usan requestId/idempotency key y operaciones atómicas/idempotentes.
- Un counter es una proyección reconstruible, no la fuente técnica de consumo.
- Cost estimate, billed amount y reconciled amount son magnitudes distintas.
- La ausencia de una tarifa o métrica se registra como unknown/unpriced/coverage gap; nunca se interpreta como coste cero.
- Lite aplica los scopes de uso admitidos por su perfil (instalación/Tenant/servicio); no incorpora operator SaaS ni agregación cross-Tenant de CustomerCompany.
- La licencia/entitlement, el presupuesto, la autorización y la disponibilidad del módulo son controles independientes.

Autoridad: [V2 — Bee Usage Governance & Billing acceptance](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/02-modules/bee-usage-governance-billing-acceptance.md), junto con Bee MCP Runtime y Bee AI Providers.

## 5. Distribución Lite y derechos comerciales

La distribución no cambia la arquitectura:

| Elemento | Tratamiento en Lite |
|---|---|
| Query Runtime | Core obligatorio y compartido |
| Bee MCP Runtime | Contrato/runtime único compartido; capacidades funcionales sujetas a instalación y derechos |
| Bee MCP | Módulo oficial instalable; entitlement/licencia propio |
| Bee AI Providers | Módulo oficial opcional instalable; entitlement/licencia propio |
| Bee Devices | Módulo oficial instalable; entitlement/licencia independiente |
| Bee Documents / Bee Contacts | Módulos oficiales instalables; perfil Lite y derechos propios |

Los derechos de Bee MCP, Bee Devices y Bee AI Providers son independientes. Una licencia no concede las capacidades de otro módulo. La ausencia de instalación o entitlement limita la disponibilidad, pero nunca justifica un cliente, servidor, registry o motor alternativo.

La instalación, activación, readiness, entitlement y autorización son controles distintos. La autorización del recurso siempre se vuelve a comprobar en el owner.

## 6. Reglas de conformidad para cada módulo

Un módulo Lite no es conforme si:

- accede directamente a persistencia fuera del Query Runtime;
- implementa consultas, filtros, agregaciones o repositorios transversales por su cuenta;
- publica tools sin Tool Provider Contract;
- consume tools sin Bee MCP Client;
- accede directamente a servidores MCP, proveedores o secretos;
- omite tenant/location scope, ACL, permisos o reautorización al ejecutar;
- implementa rate limits, approvals, idempotencia o auditoría MCP paralelos;
- expone IDs internos o datos raw donde corresponde una referencia/DTO opaco;
- implementa un codec de referencias propio o interpreta el desenmascarado como autorización.

Estos criterios se aplican por igual a módulos de sistema, instalables y extensiones.

## 7. Referencias y autoridad

- **Contrato normativo compartido:** [V2 — Universal Query + MCP Integration Contract](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/universal-module-data-query-and-mcp-integration-contract.md).
- [V2 — Bee MCP Runtime acceptance](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/02-modules/bee-mcp-runtime-acceptance.md).
- [V2 — Bee AI Providers acceptance](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/02-modules/bee-ai-providers-acceptance.md).
- [V2 — Query Specifications catalog](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/universal-query-specification-catalog-and-migration-sequence.md).
- [Lite — Tenant y organización](tenant-model.md).
- [Lite — Ecosistema universal de módulos](module-ecosystem.md).
- [Lite — Alineación arquitectónica V2](v2-architecture-alignment.md).

Si este documento y el contrato V2 discrepan, prevalece el contrato V2; la adaptación Lite debe corregirse. Las reglas de edición aquí descritas solo concretan contexto y distribución, no redefinen el motor.

## 8. Estado

**Estado documental:** contrato V2 adoptado para Lite y adaptación de edición documentada.

**Estado de implementación:** no acreditado. La presencia de este documento no demuestra que exista un Query Runtime, Bee MCP Runtime, Tool Provider, Bee MCP Client o AI Providers funcional en Lite. Antes de declarar conformidad se necesita inventario de código, revisión estática por módulo y pruebas de contrato/aislamiento en ambas ediciones.


## Auditoría documental cruzada — corte 14-12-2026

Bee Cuore Lite `main` (`ac67029c9f9c85ef7cd4f24322888a98d9072338`) adopta el contrato Query/MCP compartido cuya autoridad normativa reside en Bee Cuore V2. La inspección recursiva del árbol de este repositorio devuelve 39 entradas documentales y no identifica fuentes de runtime. Por tanto:

- **Adopción del contrato:** verificada documentalmente.
- **Implementación Lite de Query Runtime/Bee MCP Runtime:** no acreditada en este repositorio/corte.
- **Ausencia definitiva de implementación:** no afirmada; debe localizarse e inspeccionarse el repositorio de software correspondiente.
- **Paridad de implementación con Bee Cuore:** no demostrada.

La auditoría V2 clasifica como superficies legacy V1 el MCP Core central (registry/orchestrator y adapters IA acoplados), el proveedor de tool Google Maps y los accesos Mongo directos detectados en módulos. La migración debe converger en un solo Query Runtime y un solo Bee MCP Runtime para ambas ediciones. Lite no puede introducir clientes, registries, query builders, repositorios ni políticas paralelas.

La matriz V1 inicial identifica como prioridades P0 las authorities/ownership base (Auth, Accounts, Identity, Access, Organizations/Membership), los repositorios transversales (Teams, Documents, Files, Messages, Notifications) y la resolución de duplicidad entre Organizations legacy y Bee Organizations. Las oleadas P1 cubren integraciones/credenciales, procesos bulk y módulos conectados. La clasificación detallada y sus criterios de aceptación están en [la auditoría de paridad de Bee Cuore V2](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/query-mcp-module-audit.md).

### Regla de aceptación común

Un módulo Lite o Cuore solo cumple cuando declara ownership único, utiliza Query Specifications + Repository Contract, deriva scope del Execution Context, preserva índices/TTL/transacciones/idempotencia/outbox, aplica policy enforcement central, utiliza OpaqueReferenceCodec y consume/publica MCP exclusivamente mediante Bee MCP Client / Tool Provider Contract. El owner del dominio mantiene la autorización final. AI Providers conserva adapters, conexiones y secretos; Bee MCP no accede directamente a credenciales.

Este apartado registra una auditoría documental, no una certificación runtime. No se modificó código ni se ejecutaron tests, builds, migraciones, GitHub Actions o workflows.

 
### Segunda ampliación de evidencia V1 — authorities y módulos consumidores

La auditoría estática V1 `agente-dos` (commit `ec66e76eab3edb2ad9830150134f5247894a618b`) confirma riesgos de ownership que afectan al contrato común: Auth conserva un fallback legacy de Tenant `default`; Bee Accounts consulta y modifica parties/memberships; Bee Organizations consulta parties/relationships; Teams lee users/identity links/parties/policies; Notifications consulta sesiones/users/memberships/tenants durante realtime; Bulk Operations consulta business organizations; Files combina TenantCollection y Mongo raw; MCP Core mantiene conexiones y secretos de IA junto al runtime MCP; Google Maps MCP Connected consulta authorities directamente desde el callback.

Estas superficies son deuda de V1 a migrar. No son excepciones permitidas para Lite. El detalle de archivos, blob SHAs, límites y destino por owner se mantiene en la auditoría V2 enlazada arriba.

La regla de producto/arquitectura no cambia: un solo Query Runtime y un solo Bee MCP Runtime en ambas ediciones. La Super Organization y Super Admin son ámbito de plataforma; el Tenant `default` no es una solución válida para V2. Esta evidencia no certifica el estado de implementación Lite.


### Evidencia adicional — repositories y módulos transversales V1

La auditoría V1 también ha inspeccionado Documents, Connected Devices, Time Tracking, Marketplace, Messages y Files. Se confirman lecturas cross-owner en Documents (Access/Teams/Membership/Users), Time Tracking (Users/Membership) y Messages (Membership/Teams/Users). Marketplace mezcla catálogo/paquetes platform con subscriptions, compras, instalaciones tenant y jobs. Files usa TenantCollection solo en parte y mantiene operaciones raw de aggregate/distinct/checksum/lookup. Connected Devices mantiene ownership propio de devices/challenges, pero exige preservar índices de unicidad, TTL, replay y recovery al migrar.

Estas observaciones se detallan con blob SHAs en la auditoría V2 enlazada. La arquitectura Lite no admite wrappers ni repositorios alternativos: todos estos módulos convergen en Query Runtime común, con contratos de los owners y contextos Platform/Tenant separados.


### Quinta ampliación de evidencia V1 — handlers, servicios y procesos asíncronos

La quinta pasada de la auditoría estática V1 amplía la inspección más allá de los repositories:

- **Documents:** handlers consultan directamente Teams, Membership, Users y Resource Policies, además de consumir Files Storage y Resource Access. La migración debe cubrir handlers y services, no solo el repository.
- **Connected Devices:** services y routes mantienen acceso directo a devices, pairing challenges, tenant settings y audit outbox. Hay que preservar hash-only credentials, constant-time comparison, one-time pairing, expiración, replay protection, rotación/revocación y cifrado de respuestas idempotentes. Se detecta además un helper de capability que accede a Mongo fuera del repository.
- **Time Tracking:** handlers consultan Users directamente y dependen de Membership; el adaptador Time Tracking Connected, en cambio, consume contratos públicos de Core, Connected Devices y Time Tracking sin acceso Mongo directo en el plugin inspeccionado.
- **Marketplace:** combina catálogo/distribución de plataforma, instalaciones tenant, subscriptions, purchases, entitlement y workers de instalación con leases, timers, audit/outbox y rollback.
- **Bulk Operations:** mantiene staging/imports, revisiones, checkpoints, índices compuestos e idempotencia; realiza bulk writes por lotes y consulta directamente Bee Organizations y Files.
- **Messages:** mantiene conversaciones/mensajes, pero resuelve directorio, equipos, memberships, usuarios y destinatarios consultando colecciones de otros owners; emite eventos realtime y notification.

**Decisiones de destino:** un Query Runtime para todas las operaciones; un Bee MCP Runtime para todos los providers/consumers MCP; y un Durable Job Runtime común para jobs de Marketplace y Bulk Operations. Los módulos conservan payloads, estados e invariantes propios, no schedulers/queues paralelos. Audit/Event Delivery debe formalizar ownership, outbox, retry y deduplicación. Los owners de dominio mantienen autorización final.

Esta evidencia procede exclusivamente de la referencia V1 y se registra como deuda/migración. No demuestra presencia ni ausencia de estas implementaciones en Lite. El árbol de bee-cuore-lite main del corte 519319e98859596d56fa318f7b4b5af66602562f contiene documentación y no aporta fuentes de runtime verificables. La paridad de implementación continúa sin acreditarse.

La auditoría completa y sus blob SHAs se mantienen en [Bee Cuore V2 — Query/MCP module audit](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/query-mcp-module-audit.md).

### Sexta ampliación — jobs durables y entrega de eventos

La revisión de primitivas Core de V1 confirma que existen dos subsistemas de jobs especializados, no un motor durable universal:

- Plugin Install Jobs: lifecycle de instalación, enqueue idempotente, claim/lease, renovación, retry y límite de intentos.
- Bulk Operation Jobs: jobs/rows/checkpoints/events, claves de idempotencia, leases, heartbeat, recovery de claims expirados, uncertain writes, retries y agregaciones.

La arquitectura común debe formalizar un Durable Job Runtime con Job Handler Contract, Execution Context firmado, enqueue idempotente, claim/lease, fencing token monotónico, heartbeat, cancellation, retry/dead-letter, checkpoints, recovery/reconciliation, audit/telemetry y capacity limits. Los módulos mantienen sus payloads, estados y reglas de negocio. La lease por sí sola no equivale a fencing.

También se ha comprobado que el Audit Outbox V1 es un patrón durable parcial, pero su dispatcher consulta directamente colecciones de Connected Devices y Marketplace. Debe sustituirse ese acoplamiento por contratos de confirmación/commit marker de los owners. El BeeEventBus V1 es un bus local en memoria basado en listeners Promise.all; no ofrece persistencia, replay, ack/nack ni retry durable. Los eventos críticos requieren Event Delivery Runtime con outbox/inbox, idempotencia, retry/replay y observabilidad; los eventos best-effort deben declararse como tales.

**Regla de paridad:** Lite y Bee Cuore comparten los contratos de Durable Job Runtime y Event Delivery Runtime. No se permite que cada edición ni cada módulo mantenga una cola, scheduler o bus durable alternativo. Estas conclusiones son evidencia de deuda V1 y requisitos normativos; no acreditan implementación en Lite.


## Auditoría documental cruzada — séptima pasada: invariantes de persistencia y concurrencia

La referencia V1 inspeccionada demuestra que la conformidad del Query Runtime y de los runtimes asíncronos debe preservar más que el acceso centralizado a Mongo. Bee Cuore Lite adopta las mismas reglas normativas:

- **Index Manifest único:** cada módulo declara índices, claves únicas globales/Tenant-scoped, índices parciales, TTL, finalidad y owner. El manifiesto no autoriza a módulos ordinarios a crear queries Mongo privadas.
- **Idempotencia común:** claves tipadas, con owner, scope, retención y semántica de replay. Jobs, comandos, tools MCP, importaciones y eventos no inventan mecanismos incompatibles.
- **Durable Job Runtime:** claim y lease condicionales más fencing token monotónico; las escrituras de resultado/checkpoint validan la concesión vigente. Worker ID y fecha de lease no bastan como fencing.
- **Uncertain writes:** reconciliación mediante receipt/idempotency key o consulta al owner antes de reintentar; no se repite a ciegas un efecto externo.
- **Event Delivery:** outbox/inbox con commit marker recuperable, deduplicación de consumidores, retry y dead-letter persistidos. El bus local en memoria solo sirve para eventos declarados best-effort.
- **TTL y retención:** el owner declara propósito, duración y datos afectados. TTL no sustituye autorización, revocación ni política de retención de auditoría.
- **Atomicidad:** cada comando declara si requiere atomicidad de documento, transacción multi-documento, saga o compensación. No se promete exactly-once; la garantía se construye con persistencia recuperable e idempotencia.
- **Ownership:** constraints y referencias almacenadas localmente no transfieren la propiedad de Users, Memberships, Identity, Files ni otros dominios. Los consumidores usan contratos del owner y scope derivado del Execution Context.

### Invariantes de dominio detectados que deben conservarse

- Connected Devices: unicidad de credenciales, pairing challenge efímero, replay detection, rotación/revocación y recuperación idempotente.
- Time Tracking: una sesión activa por usuario/Tenant y una corrección pendiente por evento.
- Bulk Operations: unicidad de filas y checkpoints, idempotencia por fila/job, recuperación de claims y escrituras inciertas.
- Marketplace/Plugin lifecycle: una operación activa por Tenant/plugin y recuperación segura de workers.

Estas son reglas de aceptación compartidas, no implementaciones Lite separadas. Los módulos mantienen el ownership y las reglas de dominio; Query Runtime y Durable Job/Event Delivery Runtimes proporcionan ejecución uniforme.

**Estado:** adopción documental del contrato de invariantes; implementación Lite no acreditada en el repositorio documental inspeccionado. No se modificó código ni se ejecutaron tests, builds, migraciones, Actions o workflows.


## Aclaración normativa — atomicidad del Audit Outbox

La aceptación del Event Delivery Runtime incluye un protocolo de commit-marker/reconciliación para owners que no usan una transacción multi-documento:

1. Persistir intención idempotente en estado prepared.
2. Confirmar la mutación del recurso y su commit marker en una única escritura atómica del owner.
3. Promover el evento solo tras verificar el marker/receipt mediante contrato del owner.
4. Persistir el evento con deduplicación y completar delivered de forma idempotente.
5. Limpiar markers y reconciliar fallos mediante operaciones recuperables.

Cada owner declara si usa marker, transacción local, saga/compensación o confirmación de job. El dispatcher común no consulta colecciones privadas ni conoce estados internos de módulos. Esta semántica no se describe como exactly-once: se basa en persistencia recuperable, entrega reintentable y consumidores idempotentes.

