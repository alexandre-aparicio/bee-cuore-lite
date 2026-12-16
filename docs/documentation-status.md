# Estado de documentación y desarrollo

## Propósito

Este repositorio documenta Bee Cuore Lite y coordina su construcción. Debe distinguir con precisión entre estrategia, decisiones globales, especificaciones de funcionalidades e implementación comprobada.

## Organización del trabajo

### Rama `main`

Contiene el baseline documental consolidado del producto y los contratos transversales adoptados para Lite:
- visión, posicionamiento y perfiles de edición;
- modelo Tenant/localizaciones y roles Lite;
- contratos compartidos V2 y adaptaciones de edición;
- ecosistema y runtime universal de módulos;
- índices, autoridad documental y estado de cada dominio.

Las ramas `feat/*` siguen siendo espacios de revisión y evolución especializada. Cuando una especificación se consolida en `main`, sus documentos canónicos deben residir en `main` y los enlaces de los índices deben apuntar a esa versión; no se mantendrán copias normativas divergentes.

### Ramas `feat/*`

Cada funcionalidad tiene su propia rama. En ella se mantiene:
- objetivo y alcance;
- requisitos funcionales;
- diseño y decisiones técnicas;
- dependencias con otras funcionalidades;
- auditoría de Bee Cuore;
- plan paso a paso de implementación;
- pruebas y criterios de aceptación;
- estado real del trabajo.

Una funcionalidad se integra en `main` mediante PR cuando cumple sus criterios de salida. No se mezclan funcionalidades independientes en una misma rama salvo que exista una dependencia técnica justificada.

## Estados de documentación

- **Decisión global:** definición transversal acordada para el producto.
- **Decisión de funcionalidad:** definición acordada dentro de una rama `feat/*`.
- **Principio arquitectónico:** regla que guía el diseño técnico.
- **Propuesta:** enfoque recomendado todavía revisable.
- **Pendiente:** tema que necesita análisis o decisión.
- **En construcción:** implementación en curso, aún no terminada.
- **Implementado y verificado:** existe en código y se ha comprobado con pruebas o revisión identificable.
- **Implementado en Bee Cuore:** existe en el repositorio comercial, pero no se debe asumir que existe en Lite.
- **No implementado:** se ha comprobado que todavía no está disponible.

No se utilizará «implementado» basándose únicamente en una hoja de ruta, una conversación o una intención de diseño.

## Fuentes de referencia

- Repositorio Lite: https://github.com/alexandre-aparicio/bee-cuore-lite
- Repositorio comercial: https://github.com/alexandre-aparicio/bee-cuore
- Autoridad de contratos compartidos: rama `v2`.
- Evidencia histórica de implementación V1: rama `agente-dos` (solo lectura).

La auditoría inicial de la rama `agente-dos` se realizó sobre el árbol con SHA `e98125e70de639fab2b447b01b28d4eabe0f1921`. Para la arquitectura unificada y los contratos compartidos, la referencia posterior es la rama `v2` de Bee Cuore. Los archivos principales revisados para el modelo de organización fueron:
- `src/core/tenant-context.ts`
- `src/core/role-policy.ts`
- `src/core/permission-catalog.ts`
- `src/plugins/organizations/organizations.plugin.ts`
- `src/plugins/auth/auth.plugin.ts`
- `docs/platform-superadmin.md`
- `docs/plugin-marketplace.md`

La rama `v2` de Bee Cuore es la autoridad normativa de los contratos compartidos y de los owners transversales. La rama `agente-dos` permanece como referencia histórica de auditorías de código V1. Lite `main` debe describir solo el perfil de edición y sus adaptaciones explícitas; no redefine motores, credenciales, sesiones, consultas, MCP ni seguridad.

## Alineación normativa con Bee Cuore V2

La rama `v2` de `alexandre-aparicio/bee-cuore` es la autoridad de los contratos compartidos. Lite `main` documenta el perfil de edición y las adaptaciones permitidas; no redefine los motores.

- [Alineación arquitectónica V2](01-architecture/v2-architecture-alignment.md): núcleo único, perfiles A–E, topología single-tenant/multi-tenant, distribución de módulos y fronteras de plataforma.
- [Modelo Tenant y localizaciones](01-architecture/tenant-model.md): exactamente un Tenant por instalación Lite, una organización vinculada y varias localizaciones dentro del Tenant.
- [Contrato universal Query + MCP](01-architecture/universal-query-and-mcp-runtime-contract.md): adopta Query Specifications, Repository Contract, Tool Provider Contract y Bee MCP Client; no crea runtimes locales.
- [Ecosistema universal de módulos](01-architecture/module-ecosystem.md): autoridad transversal Lite del ecosistema modular, subordinada a los contratos especializados V2 para responsabilidades compartidas.

**Regla de precedencia:** el contrato compartido de V2 prevalece en los dominios comunes. Lite solo concreta su contexto de edición, distribución, capacidades y derechos. Si aparece una discrepancia, se registra y se corrige el documento dependiente; no se resuelve creando una segunda implementación.

## Estándar tecnológico global

- `docs/00-product/technology-stack.md`: inventario de versiones, imágenes y servicios observados en Bee Cuore `agente-dos`; reglas de compatibilidad backend y Native Federation; proceso de compilación/empaquetado de módulos y riesgos de fuentes duplicadas de versión; discrepancia detectada con el ADR histórico de federación. Pendiente de auditoría del VPS y de verificar la madurez real de CI; no representa una actualización del código.

## Arquitectura transversal de módulos

- `docs/01-architecture/module-ecosystem.md`: **documento canónico del sistema universal de módulos**. Consolida la auditoría de las ramas recientes de Bee Cuore, separa diseño/código/pruebas/aceptación, unifica conceptualmente módulos nativos y paquetes, define manifiesto, capacidades, dependencias, extensiones, confianza/firma/certificación, entitlements, frontend/backend, ciclo de vida durable, migraciones, recuperación, seguridad y criterios de aceptación. Incluye hashes de los archivos de código contrastados. **Estado:** especificación consolidada para Lite; decisiones de v1 e implementación pendientes. No implica que el motor esté implementado ni que las pruebas de Bee Cuore se hayan ejecutado en esta revisión.

## Alineación de producto y arquitectura con Bee Cuore V2

La rama de referencia arquitectónica actual es `alexandre-aparicio/bee-cuore:v2`. La alineación está consolidada en `main`, en `docs/01-architecture/v2-architecture-alignment.md`; el contrato de Query/MCP se adopta en `docs/01-architecture/universal-query-and-mcp-runtime-contract.md`. Las ramas `feat/*` se conservan para revisión y evolución, no como autoridades paralelas.

La clasificación de funcionalidades sigue cinco grupos:

- **A — Core obligatorio compartido:** identidad, sesiones, seguridad, contexto de ejecución, permisos, Query Runtime, eventos, auditoría y almacenamiento.
- **B — Motores compartidos:** Module Runtime, Bee MCP Runtime, AI Providers Runtime, Template Runtime nuevo, repositorios, APIs y SDK.
- **C — Módulos compartidos con distribución diferente:** Bee Documents, Bee Contacts, Bee Devices, Bee MCP, Bee AI Providers y otros módulos V2. Implementación y contratos comunes; distribución, perfil de capacidades, entitlement, activación y administración según edición.
- **D — Capacidades exclusivas de Bee Cuore:** Control Plane, administración global de empresas/Tenants, Super Organization y Super Admin.
- **E — Restricciones propias de Lite:** un Tenant por instalación, sin alta de Tenants adicionales y administración local de módulos/capacidades disponibles o contratados.

La disponibilidad de un módulo no se deduce de su pertenencia al Grupo C. MCP y Devices requieren licencias/entitlements específicos e independientes en Lite. Documents y Contacts pueden utilizar un perfil funcional Lite reducido sin duplicar implementación ni contratos. AI Providers es Premium y su distribución opcional en Lite, indicada por V2-ADR-003, requiere entitlement propio; no queda habilitada por licencias MCP o Devices.

Documentación integrada en `main` mediante los PR #1–#10 (merge squash): alineación V2, catálogo de módulos, roadmap, identidad, Tenant/organización, motor de módulos, motor de templates, instalación/operaciones, comunicaciones/realtime y API/SDK. Las ramas `feat/*` se conservan como ramas de trabajo; sus especificaciones ya están presentes en `main`.

La integración es exclusivamente documental. No implica implementación, verificación de código, ejecución de pruebas, builds ni despliegues.

## Estado actual de Lite

La documentación de funcionalidades está integrada en `main`; las ramas `feat/*` originales se conservan para continuar revisiones especializadas. La presencia de una especificación no implica que la funcionalidad esté implementada en Lite.

### Funcionalidades documentadas en `main`

- **Tenant y organización** (`docs/01-architecture/tenant-model.md`, `docs/01-architecture/users-roles-and-permissions.md` y `docs/features/tenant-organization-model/implementation-plan.md`): exactamente un Tenant por instalación, una organización vinculada y varias localizaciones dentro del Tenant; membership y roles Lite (Owner, Admin, Member y Guest). Adopta Membership Authority, Bee Access, Tenant Authorization y Resource Authorization V2; la matriz de grants Lite sigue pendiente. El bootstrap de cliente se coordina con Global Account y Session Authority; no es el bootstrap de Super Admin. Especificación documental; no implica implementación.
- **Identidad y cuentas**: `docs/01-architecture/identity-and-accounts.md` y `docs/features/identity-and-accounts/implementation-plan.md`. Lite adopta Global Account/Bee Accounts, Bee Authentication, Bee Identity, Bee Relationships, Session Authority, MFA Authority, Federated Identity Broker, TenantMembership y revocación comunes de V2. Su bootstrap crea un Tenant real de cliente, organización vinculada, Global Account Owner y TenantMembership Owner; no crea Platform Identity ni tenant `default`. `OWNER_USERNAME` está alineado con el contrato V2: Credential Authority admite `email` y `username`, con unicidad dentro del namespace de Account Authority (instalación en Lite; directorio global en Bee Cuore). Especificación documental; no implica implementación.
- **Motor de módulos**: manifiesto v1, runtime/registro universal compartido, capacidades, dependencias, permisos, lifecycle, instalación/actualización, jobs durables, migraciones, recuperación, trust/firma/certificación y entitlements. El documento canónico transversal es `docs/01-architecture/module-ecosystem.md`; las especificaciones de detalle están en `docs/features/module-engine/`. Query Runtime y Bee MCP Runtime son contratos únicos externos al módulo, obligatorios para todos los módulos. Especificación documental; faltan schemas ejecutables y pruebas de conformidad Lite. No implica implementación.
- **Motor de templates**: `docs/features/template-engine/template-engine-architecture.md`. Arquitectura alineada por contratos con V2, con implementación independiente en Lite. En main existen backend manifests built-in, registry, catálogo Core, validador de composición y rutas HTTP de catálogo/templates/validación. No existen frontend, renderer visual, loader CSS, assets, selección persistente, preview ni lifecycle enable/disable. La implementación backend es parcial; no implica paridad visual ni conformidad runtime.
- **Comunicaciones y realtime**: auditoría estática de eventos, HTTP, WebSocket, SSE, consumidores frontend, pruebas existentes y límites del runtime de paquetes. Especificación documental consolidada en `main`, subordinada a Session Authority, Revocation Coordinator, Execution Context y el runtime de módulos V2: HTTP para comandos/consultas, SSE para push unidireccional, snapshot HTTP para recuperación, WebSocket/replay genérico aplazados y adaptador compartido antes de multi-instancia. El mismatch `messages.realtime` está confirmado estáticamente, pero no reproducido en prueba; tampoco se ha probado cierre de WebSockets ni instrumentado cada bundle externo. Esas comprobaciones son criterios de aceptación si se implementa. No implica implementación en Lite.
- **API y SDK**: arquitectura y plan documental consolidados en `main` como baseline de contratos HTTP y SDK de módulos. Subordinados a Global Account, Session Authority, Execution Context, Query Runtime y Bee MCP Runtime V2. Incluye auditoría representativa de Fastify, rutas, guards, servicios host, cliente Angular y pruebas existentes; identifica divergencias de validación/schemas, errores, paginación e idempotencia. JSON Schema como fuente canónica y SDK gestionado por el host siguen siendo propuestas, no decisiones ratificadas. El inventario no se declara exhaustivo; deberá completarse sobre el alcance real de Lite antes de implementar. Las decisiones de versionado, envelope, paginación e interfaces SDK siguen abiertas. No implica implementación ni verificación en Lite.
- **Instalación y operaciones**: `docs/features/installation-operations/installation-operations-architecture.md` y `implementation-plan.md` (documentación canónica en `main`). Especificación del ciclo operativo del producto completo. Incluye despliegue, persistencia, Files/storage, estado compartido, sesiones mediante Session Authority, workers/jobs, migraciones del core y módulos, releases y backup coordinado. Aplica un Tenant por instalación y varias localizaciones; no introduce Control Plane ni un runtime alternativo. No implica implementación ni validación operativa.
- **Catálogo de módulos de sistema**: `docs/features/system-modules-catalog/system-modules-catalog.md` y `implementation-plan.md`. Auditoría estática de los 20 plugins registrados en Bee Cuore `agente-dos`, navegación y configuración del frontend. Distingue servicios internos del host, módulos de dominio core compartidos obligatorios (Bee Accounts, Bee Identity y Bee Relationships), superficies administrativas nativas Lite y los cinco módulos oficiales del Grupo C (Documents, Contacts, Devices, MCP y AI Providers), opcionales instalables en Lite y administrados como módulos de sistema en Bee Cuore según V2-ADR-003. Bee MCP Runtime sigue siendo motor compartido obligatorio; el antiguo `mcp-core` V1 no se copia como módulo único. **Estado:** propuesta documental alineada con V2; ratificación de IDs, grants y criticidad pendiente; no implica implementación.
- **Roadmap de implementación**: `docs/implementation-roadmap.md`. Mapa de dependencias entre dominios, orden propuesto de construcción, bootstrap coordinado, fases, mínimo técnico/funcional/operativo, puertas de calidad y decisiones bloqueantes. **Estado:** roadmap documental propuesto; pendiente de ratificación y no implica implementación.

### Estado detallado de instalación y operación

En `main`, dentro de `docs/features/installation-operations/installation-operations-architecture.md`, están documentados los siguientes contratos y auditorías:

- Instalación inicial y propuesta de perfil Compose single-host, sin fijar requisitos mínimos de hardware ni cerrar el perfil soportado.
- Evolución de despliegue hacia AWS/Azure: portabilidad, backend sin estado local obligatorio, almacenamiento desacoplado, coordinación multi-instancia y servicios gestionados. No se ha elegido proveedor ni orquestador.
- Files: auditoría del servicio de referencia y propuesta de separación entre servicio de dominio, repositorio de metadatos y adaptador binario. Faltan ports/adaptadores concretos y pruebas de contrato.
- Estado compartido: sesiones persistidas, caché no autoritativa, realtime/event bus local y workers con jobs persistidos/leases. Los requisitos de multi-instancia están documentados; el contrato específico de comunicaciones y entrega realtime está consolidado en `docs/features/communications-realtime/communications-realtime-architecture.md`.
- Migraciones globales del core: descriptor, registro persistente, checksums, lease, preflight, checkpoints, compatibilidad y estrategias de recuperación. Falta elegir e implementar la interfaz/herramienta operativa.
- Releases: manifiesto inmutable, procedencia, integridad, pipeline de publicación, promoción y actualización controlada. Faltan decisiones de política y su implementación.
- Backup coordinado: unidad de recuperación de base de datos, archivos, paquetes, configuración y secretos; barrera de escritura, manifiesto, checksums y verificación. La copia fría coordinada es un candidato provisional, no una decisión cerrada. Faltan herramienta concreta, destino, política, RPO/RTO y restore drill real.
- Diagnóstico y cierre: healthchecks, observabilidad y procedimientos están especificados parcialmente; faltan implementación y pruebas operativas.

La auditoría de referencia se realizó sobre Bee Cuore, rama `agente-dos` (V1, solo lectura). La autoridad normativa actual para contratos compartidos es Bee Cuore `v2`. Los archivos y SHA inspeccionados están registrados en los documentos de cada feature. No se ejecutaron scripts, builds, backups, restores, pruebas ni CI durante estas auditorías.

## Revisión global de coherencia arquitectónica

Se ha realizado una revisión documental cruzada de las áreas de producto, tecnología, Tenant/roles, identidad, motor de módulos, templates, comunicaciones, instalación/operación y API/SDK. La revisión es estática: contrasta los documentos y sus límites, no verifica una implementación de Lite.

### Autoridad de los contratos

| Dominio | Documento de referencia | Límite |
|---|---|---|
| Tecnología y compatibilidad | `docs/00-product/technology-stack.md` | Baseline observada; no implica que Lite ya use esas versiones ni que se haya auditado el VPS. |
| Tenant y organización | `docs/01-architecture/tenant-model.md` | Define Tenant único por instalación, organización vinculada, varias localizaciones y aislamiento por `tenantId`. |
| Roles y permisos | `docs/01-architecture/users-roles-and-permissions.md` | Adopta Bee Access/Tenant Authorization, Membership Authority y Resource Authorization V2; Lite limita su catálogo visible a Owner, Admin, Member y Guest. |
| Identidad y cuentas | `docs/01-architecture/identity-and-accounts.md` | Adopta Global Account/Bee Accounts, Bee Authentication, Bee Identity, Bee Relationships, Session Authority, MFA, federación, TenantMembership y revocación V2; documenta el perfil de bootstrap Lite. |
| Ecosistema de módulos | `docs/01-architecture/module-ecosystem.md` | Autoridad transversal; remite a contratos especializados de manifiesto/runtime. |
| Consultas y MCP | `docs/01-architecture/universal-query-and-mcp-runtime-contract.md` | Adopta el contrato normativo V2; no acredita runtime implementado en Lite. |
| Referencias opacas | OpaqueReferenceCodec compartido V2 | Tipadas por recurso/propósito; resolver nunca concede autorización; conformidad por módulo pendiente. |
| Manifiesto de módulos | `docs/features/module-engine/module-manifest-v1.md` | Identidad, paquete, compatibilidad, permisos declarados y firma. |
| Runtime de módulos | `docs/features/module-engine/module-runtime-contract.md` | Registro, capacidades, permisos, carga y jobs consumidos por módulos. |
| Templates | `docs/features/template-engine/template-engine-architecture.md` | Motor nuevo de Bee Cuore; no redefine permisos ni runtime de módulos. |
| Files y operación | `docs/features/installation-operations/installation-operations-architecture.md` | Files Service, adaptador binario, migraciones del core, releases, backup y operación multi-instancia. |
| Comunicaciones | `docs/features/communications-realtime/communications-realtime-architecture.md` | Eventos, transporte push, tickets, recuperación y distribución realtime. |
| API/SDK | `docs/features/api-and-sdk-contracts/api-and-sdk-architecture.md` | Contratos HTTP y fachadas de consumo; no redefine identidad, capacidades ni eventos. |

### Hallazgos y resolución

- **Bootstrap:** Identidad define la Global Account inicial y credenciales; Tenant define el Tenant único, organización y TenantMembership Owner; Instalación coordina la secuencia. Este bootstrap de cliente crea un Tenant real y no debe confundirse con el bootstrap de Super Admin V2, que no crea Tenant ni tenant `default`. Ningún documento debe crear por su cuenta una segunda cuenta Owner ni un segundo Tenant.
- **Contexto de seguridad:** `tenantId` es la frontera de aislamiento. `organizationId` identifica la organización vinculada y `locationId` es un scope adicional cuando el dominio lo requiere. El contexto lo derivan Session Authority, Membership Authority y Execution Context Resolver; no lo elige el cliente ni el módulo.
- **Módulos y trabajos:** el runtime publica `jobs.schedule.v1` para consumidores de módulos. Instalación/Operación define la ejecución durable, leases, scheduler del core y coordinación multi-instancia. Los trabajos conservan propietarios y namespaces separados; no se introduce una cola paralela.
- **Migraciones:** las migraciones globales del core pertenecen al coordinador de instalación/actualización; las migraciones propias de módulos pertenecen al lifecycle del runtime. Un rollback de contenedor no revierte automáticamente datos.
- **Files:** Files Service es propietario de metadatos, ACL, cuotas y ciclo de vida. El adaptador binario es un detalle interno. `files.storage.v1` es la fachada del runtime para módulos; no se exponen rutas o credenciales de almacenamiento.
- **Eventos y API:** el runtime define las capacidades `events.publish.v1`/`events.subscribe.v1`; Comunicaciones define envelope y entrega. API/SDK no mantiene un catálogo de eventos alternativo.
- **Realtime:** la referencia Bee Cuore contiene WebSocket y SSE; la propuesta Lite v1 recomienda SSE para push unidireccional y snapshot HTTP para recuperar estado. WebSocket queda aplazado, no es una contradicción de implementación Lite.
- **Templates:** la especificación se limita al motor nuevo de Bee Cuore y lo trata como superficie de presentación; no sustituye el runtime universal de módulos.
- **Tecnología y cloud:** la baseline observada no equivale a una selección tecnológica definitiva de Lite. El despliegue puede evolucionar de Compose a AWS/Azure sin elegir ahora un proveedor ni imponer Kubernetes.

### Correcciones realizadas en esta revisión

- Se corrigieron los enlaces relativos del plan Tenant hacia los dos documentos canónicos de arquitectura.
- Se aclaró la semántica Tenant/organización en el catálogo de capacidades del runtime.
- Se alineó el ámbito de los eventos realtime con `tenantId`.
- Se explicitó la separación entre la fachada Files de módulos y el adaptador binario interno.
- Se añadió un mapa de autoridad documental al contrato transversal de módulos y límites de propiedad de jobs/operación.

### Riesgos y pendientes antes de implementar

1. Ratificar conjuntamente el contrato de bootstrap coordinado y sus garantías transaccionales/idempotentes.
2. Ratificar el catálogo mínimo de capacidades y sus schemas ejecutables.
3. Completar en Lite el inventario real de endpoints, clientes y flujos de credenciales; convertir los contratos de login identifiers email/username en schemas, índices y aceptación ejecutables.
4. Definir los contratos concretos de almacenamiento, eventos, jobs y migraciones sobre la tecnología finalmente elegida.
5. Demostrar con pruebas de integración el aislamiento Tenant, revocación de sesiones, concurrencia de jobs, recuperación y despliegue multi-instancia.
6. Cerrar los perfiles de backup/restore, RPO/RTO y restore drill real.
7. Ratificar las decisiones abiertas enumeradas en cada feature antes de convertir propuestas en contratos públicos.
8. Ratificar el catálogo de módulos de sistema de Lite y distinguir los módulos incluidos de los servicios internos no desinstalables.

**Resultado:** la alineación documental de los contratos prioritarios está aplicada. V2 admite `email` y `username` como login identifiers y Lite utiliza `OWNER_USERNAME` dentro del namespace de su instalación. Quedan pendientes decisiones operativas de bootstrap, schemas/índices ejecutables, inventario exhaustivo de API y aceptación. Esta conclusión se limita a la documentación inspeccionada y no certifica el código ni la implementación de Lite.

## Siguientes bloques de trabajo

No se volverán a crear documentos para materias ya cubiertas. Antes de abrir una feature nueva se comprobará su cobertura en las especificaciones existentes.

1. **Revisión global de coherencia — documentación realizada:** se contrastaron los contratos transversales y se corrigieron los límites de autoridad y propiedad identificados. La revisión fue estática y no certifica implementación.
2. **Catálogo de módulos de sistema — integrado en `main`, pendiente de ratificación:** audita los plugins registrados en Bee Cuore `agente-dos`, separa host/módulos/superficies y propone el catálogo inicial de Lite. Falta ratificar el alcance, IDs, permisos y criticidad.
3. **Orden de construcción de Lite — integrado en `main`, propuesta pendiente de ratificación:** contiene el mapa de dependencias, fases, mínimos y decisiones bloqueantes. Falta ratificar catálogo y decisiones de Fase 0 antes de iniciar implementación.

### Límites de alcance y no duplicación

- Identidad, cuentas y autenticación no se volverán a especificar como una feature nueva; solo se cerrarán decisiones y dependencias pendientes.
- El motor de módulos ya cubre manifiesto, lifecycle, instalación/actualización, jobs durables, migraciones de módulos, recuperación, entitlements y trust/firma/certificación.
- El motor de templates se documenta usando exclusivamente el motor nuevo de Bee Cuore.
- Instalación y operación no redefinirá bootstrap de Owner, Tenant ni lifecycle de módulos.
- La sección de estado compartido ya existe en instalación y operación. El trabajo de comunicaciones deberá completarla sin repetir sesiones, caché o jobs.
- Marketplace, distribución y licenciamiento solo tendrán especificación propia si aparecen requisitos de producto no cubiertos por el contrato de módulos.

El orden puede ajustarse tras la auditoría técnica y el análisis de dependencias.

## Criterio de calidad

No se copiará documentación de Bee Cuore automáticamente. Cada rama debe auditar la rama `agente-dos`, reutilizar los contratos comunes, documentar simplificaciones Lite y excluir solo las capacidades de plataforma que no correspondan.

Toda afirmación técnica relevante debe vincularse a código, pruebas o documentación de referencia. Cuando falte evidencia, se marcará como pendiente.

### Alineación adicional aplicada — identidad, instalación y motores compartidos

En esta continuación se actualizaron en Lite `main`:

- `docs/01-architecture/identity-and-accounts.md`: adopta Global Account y separa Bee Accounts, Bee Authentication, Bee Identity, TenantMembership y Session Authority. Distingue bootstrap Owner cliente de bootstrap Super Admin. Adopta `OWNER_USERNAME` conforme al contrato V2 de login identifiers email/username.
- `docs/01-architecture/users-roles-and-permissions.md`: adopta Bee Access, Membership Authority, Tenant Authorization y Resource Authorization V2; conserva el perfil de cuatro roles Lite sin crear un motor de permisos propio.
- `docs/features/installation-operations/installation-operations-architecture.md`: establece Tenant como frontera de datos, localizaciones como scope adicional, sesiones bajo Session Authority y coordinación de bootstrap. Corrige referencias de almacenamiento y backup que utilizaban organización como si fuera frontera de aislamiento.
- `docs/features/module-engine/module-runtime-contract.md`: establece runtime compartido y obligatoriedad de Query Runtime/Bee MCP Runtime; elimina la idea de un runtime Lite alternativo.
- `docs/features/api-and-sdk-contracts/api-and-sdk-architecture.md`: subordina API/SDK a las authorities y runtimes comunes; prohíbe accesos alternativos a datos y MCP.
- `docs/features/communications-realtime/communications-realtime-architecture.md`: alinea autorización, revocación, eventos y suscripciones con TenantContext y authorities V2.
- `docs/features/template-engine/template-engine-architecture.md`: alinea el motor nuevo y aclara que localización, presentación y visibilidad nunca sustituyen autorización.
- `docs/01-architecture/users-roles-and-permissions.md`: adopta Bee Access, Membership Authority, Tenant Authorization y Resource Authorization; mantiene el perfil Lite de cuatro roles sin duplicar el motor.
- `docs/01-architecture/universal-query-and-mcp-runtime-contract.md` y API/SDK: incorporan OpaqueReferenceCodec común; resolver una referencia no autoriza.

**Cerrado documentalmente en esta fase:** V2 ratifica `email` y `username` como login identifiers iniciales. Lite utiliza `OWNER_USERNAME` dentro del namespace local de la instalación. Siguen pendientes la definición ejecutable de schemas/índices y la implementación de Credential Authority.

Esta actualización es exclusivamente documental. No se ha modificado código ni se han ejecutado tests, builds, migraciones, Actions o workflows.


### Reconciliación adicional — bootstrap coordinado y lifecycle de identidad (14-12-2026)

El último corte de Lite `main` (`0a060ee8e11a95835601a9351029c745f2ccde4a`) adopta el contrato compartido de instalación/bootstrap de Bee Cuore V2. Existe un único Bootstrap Coordinator con perfiles Lite y Bee Cuore; no se mantiene una secuencia local alternativa. Lite crea un Tenant real único y su Owner mediante Global Account + TenantMembership; Bee Cuore crea la identidad de plataforma mediante PlatformMembership, sin Tenant ficticio.

Lite adopta además el lifecycle de Account Identity Link: la suspensión conserva cuenta/link/party; la retirada archiva el vínculo sin borrar la party ni su historial; la reactivación exige verificación de los owners y no usa coincidencia de email; la purga física queda sujeta a política explícita.

**Estado:** ambas brechas están cerradas documentalmente. Permanecen pendientes el diseño ejecutable, schemas/índices, API, receipts/leases/outbox/compensaciones, política concreta de retención/purga y verificación de implementación. La siguiente auditoría debe recorrer los módulos que consumen o publican Query Runtime/Bee MCP Runtime y registrar evidencia por módulo. Esta actualización es documental; no se ejecutaron tests, builds, migraciones, Actions ni workflows.

### Auditoría inicial de Query Runtime y Bee MCP Runtime — 14-12-2026

La auditoría estática inicial se registra en [Query/MCP module audit de Bee Cuore V2](https://github.com/alexandre-aparicio/Bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/query-mcp-module-audit.md). La referencia V1 `agente-dos` contiene un MCP Core legacy con registry/orchestrator propio y repositorios de módulos con acceso Mongo directo (algunos usan `TenantCollection`); deben migrarse a los contratos universales V2, no convertirse en variantes por edición.

El árbol inspeccionado de Lite `main` no contiene fuentes de runtime identificables en ese corte documental. Por tanto, la adopción documental de Query/MCP está confirmada, pero la implementación Lite queda pendiente de evidencia. No se afirma ausencia definitiva de código ni paridad runtime. Próximo paso: inventario exhaustivo de módulos V1 como providers/consumers MCP y repositorios/callsites Query, y contraste con un árbol fuente Lite verificable.

Esta revisión es estática y documental. No se modificó código ni se ejecutaron tests, builds, migraciones, Actions o workflows.


### Auditoría de paridad Query Runtime / Bee MCP Runtime — ampliación 14-12-2026

La documentación de Lite `main` se ha actualizado con la evidencia estática V1 publicada en Bee Cuore V2. Se han contrastado authorities y módulos transversales (Auth, Accounts, Identity, Organizations, Teams, Notifications, Bulk Operations, Documents, Devices, Time Tracking, Marketplace, Messages y Files), además del runtime MCP y Google Maps MCP Connected.

**Resultado documental:** Lite adopta el contrato común; su repositorio inspeccionado sigue siendo documental y no acredita implementación. La referencia V1 conserva superficies legacy y accesos raw/cross-owner que deberán migrarse. No se declara paridad runtime ni inventario exhaustivo.

**Siguiente trabajo:** cerrar inspección estática de handlers, services, workers y scripts de los módulos priorizados; inventariar invariantes de índices/TTL/transacciones/outbox; mantener Query Runtime y Bee MCP Runtime como autoridades únicas en ambas ediciones. No se han ejecutado tests, builds, Actions ni workflows.

### Auditoría de implementación del Template Runtime Lite — 16-12-2026

Se inspeccionó el HEAD de main (277fab74c73820c477439b09ff264be79c90a9e3) y el árbol completo de archivos. Se confirma código ejecutable backend bajo src/template-runtime/: manifests built-in, registry, catálogo de componentes Core, contratos, validador recursivo de composición y endpoints HTTP de catálogo, listado y validación (bodyLimit de 256 KiB). La validación acota profundidad/nodos/props y comprueba slots declarados; no instancia ni renderiza componentes.

No se encontraron apps/web, frontend, renderer, loader CSS, CSS de paquetes ni assets visuales. El registry registra templates en estado installed; no acredita enable/disable, selección persistente, preferencias ni lifecycle completo. Por ello el motor Lite está parcialmente implementado en backend, pero la fase visual/CSS y la paridad con V2 permanecen pendientes. Esta inspección fue estática; no se ejecutaron tests, builds, typechecks, Actions, workflows ni despliegues.