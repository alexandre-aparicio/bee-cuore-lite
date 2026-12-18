> **Precedencia (2026-12-18):** este documento es una adopción histórica de trazabilidad. Para Fase 2 prevalecen el TODO maestro y la matriz de paridad: no se migran datos V1; Location física está bloqueada; Cuore y Lite implementan runtimes independientes. Los requisitos de migración, multi-Location y parity runtime citados aquí son futuros y no autorizan implementación en Fase 2.

# Registro de adopción de requisitos — Bee Cuore Lite

- Rama: main.
- Fuente normativa única: Bee Cuore V2, rama v2.
- Estado: adopción documental; ninguna fila declara implementación.
- Regla: Lite aporta evidencia propia. No hereda como implementado, auditado o desplegado lo que exista en Cuore.

## 1. Matriz normativa

La política de versiones compartida se rige por la sección «Baseline de versiones heredada y política inicial» de la [Fase 0 normativa](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/phase-0-infrastructure-and-docker.md). Lite no mantiene versiones paralelas de Node, Angular, MongoDB, drivers ni runtimes; cualquier diferencia debe aprobarse como excepción de Edition Profile y no como fork técnico.

La [matriz maestra de requisitos](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/master-requirements-traceability-matrix.md) es la fuente de verdad de IDs, owners, fases, aceptación, ADRs y diferencias aprobadas. Este registro no duplica su contenido ni crea contratos alternativos.

Estados iniciales de adopción Lite para todos los IDs de la matriz maestra:

- Documentación adoptada: sí, como referencia normativa.
- Implementación Lite: pendiente de evidencia.
- Auditoría Lite: pendiente.
- Despliegue/operación Lite: pendiente.

## 2. Restricciones propias del perfil Lite

| ID maestro | Regla Lite | Criterio específico de aceptación |
|---|---|---|
| INV-003 / DIFF-001 | Exactamente un Tenant operativo por instalación. | No existe operación de alta, selección o cambio a segundo Tenant, incluso por API, job, evento, MCP o importación. |
| INV-004 / DIFF-002 | Varias localizaciones dentro del Tenant único. | Crear y administrar múltiples localizaciones sin convertirlas en tenants. |
| INV-005 / DIFF-003/004 | No hay Control Plane SaaS multi-tenant ni Super Organization simulada. | Bootstrap no crea Super Organization, PlatformMembership, PlatformUserContext ni tenant técnico huérfano. |
| IDN-006 | Bootstrap single-tenant. | Owner inicial, organización vinculada, Tenant único, memberships y readiness se crean idempotentemente. |
| CTX-008 | Contextos de Tenant y Platform no intercambiables. | La instalación Lite no puede emitir contexto de plataforma global por un campo o rol local. |
| PLT-002 | Administración local en el ámbito de su Tenant. | No se filtran rutas ni acciones de consola global multi-tenant. |
| PLT-006 / MIG-001 | Evolución a Cuore preservando datos. | Existe plan verificable de expansión de perfil sin sustituir el Core ni duplicar datos. |
| INF-010 | Perfil de despliegue Lite sobre artefactos compartidos. | Mismos digests/contratos cuando corresponda; configuración y secretos aislados por instalación. |

## 3. Requisitos compartidos que Lite no puede simplificar

Lite debe cumplir exactamente los mismos contratos de:
- identidad global, credenciales, sesiones, MFA, revocación y memberships;
- ExecutionContext, tenant isolation, autorización owner y ACL;
- Query Runtime, Query Specifications, repositorios seguros y masking;
- Event Delivery, Outbox/Inbox, Durable Jobs, idempotencia y recovery;
- Module Runtime, manifests, trust, SDK y lifecycle;
- Bee MCP Runtime, Tool Provider Contract y consumer SDK;
- AI Providers y usage governance cuando se instalen/habiliten;
- Template Runtime y contrato de componentes/páginas;
- Files/Documents, Notifications, Messages, Teams, Devices, Time Tracking y demás módulos aplicables;
- APIs/DTOs/errors versionados, auditoría, observabilidad, backup y recuperación.

La ausencia comercial de una capacidad no permite crear un runtime alternativo ni saltarse las autoridades compartidas.

## 4. Registro de evidencia por release

Por cada release Lite, registrar cada Requirement ID con:
1. commit y paths de implementación;
2. versión de contrato/runtime y manifest;
3. evidencia de comportamiento y pruebas autorizadas;
4. resultado de auditoría de seguridad/ownership;
5. diferencias aprobadas;
6. digest de artefacto y configuración no secreta;
7. despliegue, health/readiness, persistencia y recuperación;
8. bloqueo, excepción o cierre.

No se acepta una referencia a un commit de Cuore como evidencia de implementación Lite.

## 5. Gates de fase

Lite no puede avanzar por separado de la fase conjunta. Si Cuore termina primero, Lite permanece en la fase actual; si Lite termina primero, espera a Cuore. El gate requiere ambos despliegues operativos y acta conjunta.

Tests, builds, GitHub Actions, workflows, migraciones y despliegues destructivos requieren autorización expresa. Esta adopción documental no autoriza su ejecución.


## 6. Bloqueo explícito de auditoría de implementación

La inspección de los árboles Git de bee-cuore-lite/main y de las ramas documentales Lite disponibles no ha identificado fuentes de runtime ejecutables. Esta conclusión se limita a esas referencias y no afirma que no exista un repositorio de software separado.

- Estado de adopción documental: vigente.
- Estado de implementación Lite: BLOQUEADO hasta identificar el repositorio de runtime correcto.
- Estado de auditoría de paridad: BLOQUEADO hasta disponer de repositorio, rama, commit y árbol de fuentes verificables.
- No se debe crear ni asumir un segundo runtime para Lite por la falta de este dato.
- El runtime de Lite debe compartir Core, Query, MCP, Module, Template, Event y Job contracts; las diferencias son exclusivamente de Edition Profile, capabilities, entitlements, distribución y topología.

Cuando se identifique el repositorio, primero se fijará el baseline y se compararán los contratos; no se ejecutarán tests/builds/Actions/workflows ni despliegues sin autorización expresa.


## 7. Requisitos maestros añadidos en reconciliación V1

Lite adopta documentalmente los nuevos IDs de la matriz maestra, sin declarar implementación:
- IDN-010..012: reconciliación del tenant default, separación CustomerCompany/Tenant/Location e historial de reasignación.
- SEC-008..011: expiración absoluta uniforme, suspensión/revocación multi-canal, unlink federado seguro y separación criptográfica de claves.
- QRY-011..013 / DATA-011..013: repositorios context-bound, operaciones avanzadas tenant-safe, ausencia de raw collection access, Index Manifest y migraciones reconciliables.
- JOB-005..006 / EVT-007: workers coordinados y reautorizados; auditoría crítica durable.
- DOM-014..017: separación AI Providers/Usage/Billing, SecretManager común, External Reference Registry sin autoridad y decisión explícita Contacts.

La restricción vigente de Lite es exactamente un Tenant operativo por instalación. No se permiten ni implementan múltiples Locations: el modelo físico de Location permanece BLOQUEADO hasta aprobación explícita. Las filas heredadas de inventario V1 son referencias históricas, no decisiones de cardinalidad ni autorización de implementación. Platform Context global tampoco forma parte de Lite.


## 8. Requisitos maestros añadidos — APIs y ejecución asíncrona

Lite adopta documentalmente los nuevos IDs SEC-012..014, API-006..009, QRY-014, DATA-014..016, JOB-007, EVT-008 y DOM-018..020. Se aplican los mismos contratos de autorización, credential lifecycle, revocación, tickets realtime, principals MCP, ACL compuesta, idempotencia y workers que en Cuore. Ninguna excepción de Lite puede reducir estas garantías; la diferencia de tenancy vigente es un único Tenant operativo por instalación. Location física permanece bloqueada y no se habilita por esta adopción documental. Implementación, auditoría y despliegue Lite deben acreditarse en su runtime independiente.


## 9. Rendimiento de resolución y páginas públicas

Lite adopta PERF-001..011 de la matriz maestra. Su resolución pública utiliza el único Tenant provisionado en la instalación y un Public Site Registry acotado; no realiza discovery multi-tenant ni crea otro Tenant. Sus páginas públicas usan la misma proyección, caché, invalidación, seguridad de Host y SLO que Cuore. El sitio público de plataforma/Super Empresa es un scope independiente y no se simula dentro del Tenant Lite. Implementación y mediciones siguen pendientes de identificar y auditar el runtime Lite correcto.


## 10. Adopción detallada de Fase 2 — bootstrap, identidad y tenancy

La adopción histórica de INV-001..005, IDN-001..012, SEC-002 y PERF-001..011 queda consolidada en [Fase 2 — adopción de bootstrap, identidad y tenancy](./phase-2-bootstrap-identity-tenancy-adoption.md). El documento desglosa cardinalidad single-tenant, separación Platform/Tenant/Location, bootstrap seguro, exclusión de migración V1 en Fase 2, resolución pública y los gates por requisito.

Estado por defecto: DOC / implementación BLOQUEADA / auditoría pendiente / despliegue pendiente. La única evidencia de código que se hereda es la especificación/implementación de referencia compartida en Cuore cuando está explícitamente citada; no constituye evidencia de ejecución Lite. El bloqueo de runtime identificado en este repositorio continúa vigente.
