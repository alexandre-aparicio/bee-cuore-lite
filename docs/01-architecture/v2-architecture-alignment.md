# Alineación arquitectónica con Bee Cuore V2

> **Corrección normativa (2026-12-18):** las secciones históricas que describen un core físico, motores o runtimes compartidos quedan supersedidas por la sección final «Corrección normativa — dos runtimes independientes». La decisión vigente es dos repositorios, implementaciones y runtimes independientes, con paridad contractual y funcional. Bee Cuore V2 es referencia de contratos; Lite no importa ni ejecuta su core. Las tablas históricas de esta propuesta no prueban implementación ni dependencia compartida.

- **Rama:** `main` (documentación consolidada).
- **Repositorio de referencia:** `alexandre-aparicio/Bee-cuore`, rama `v2`.
- **Repositorio destino:** `alexandre-aparicio/bee-cuore-lite`.
- **Estado:** documento de referencia actualizado; el backlog ejecutable y los estados de implementación están en [FIX Lite](fix-lite-parity.md). Las implementaciones de Lite y Cuore son independientes.
- **Alcance:** alinear la documentación de Lite con la arquitectura común V2 sin trasladar a Lite el catálogo ni los derechos comerciales Premium.
- **No implica:** implementación de código, integración de ramas, aprobación automática de ADR pendientes ni modificación del repositorio Bee Cuore.

## 1. Decisión rectora

Bee Cuore Lite y Bee Cuore mantienen contratos y criterios de aceptación comunes donde corresponde, pero son repositorios y runtimes independientes. Cada edición implementa sus propias authorities y motores equivalentes; Lite no importa ni ejecuta el core de Cuore.

La diferencia entre ediciones se expresa mediante perfiles de producto, topología, capacidades disponibles y derechos de licencia. La paridad se mantiene mediante auditorías de contrato y comportamiento, no mediante dependencia física de código.

La rama `v2` de Bee Cuore es la referencia arquitectónica para esta alineación. Se utilizan sus documentos especializados como fuente de los contratos compartidos, respetando el estado de cada decisión (acordada, propuesta o pendiente).

## 2. Clasificación de funcionalidades en cinco grupos

La alineación con V2 se organiza en cinco grupos. Esta clasificación es la regla de referencia para decidir qué se comparte, qué se distribuye de forma distinta y qué pertenece exclusivamente a cada edición. Evita duplicar responsabilidades y evita confundir arquitectura común con disponibilidad comercial.

### Grupo A — Contratos y garantías comunes

Son los dominios transversales que ambas ediciones necesitan alinear. Cada repositorio mantiene su implementación y autoridades propias:

- Cuenta de acceso, credenciales, sesiones y, cuando se implemente, federación.
- Identidad/Parties y relaciones tipadas, cuando estén implementadas, con ownership de dominio definido.
- Seguridad, contexto de ejecución y aislamiento por Tenant.
- Autorización, permisos, roles, ACL y políticas de acceso.
- Query Runtime y repositorios seguros.
- Eventos y mecanismos comunes de comunicación interna.
- Auditoría.
- Almacenamiento y servicios base de Files.
- Jobs y demás servicios transversales requeridos por el core.

Lite opera un único Tenant, pero mantiene contexto, aislamiento y autorización propios, alineados con las garantías de Cuore.

### Grupo B — Motores equivalentes por contrato

Son capacidades técnicas que deben ofrecer contratos y comportamiento compatibles, aunque su implementación y runtime sean independientes:

- Module Runtime.
- Bee MCP Runtime.
- Runtime de AI Providers.
- Template Runtime nuevo.
- Repositorios y persistencia común.
- APIs y SDK.
- Manifiestos, dependencias, lifecycle, firma, integridad, confianza y certificación, según el dominio.

Que un motor exista en Lite no significa que todas sus capacidades o módulos consumidores estén distribuidos, activados o licenciados en Lite. Los motores no deben duplicarse para representar límites comerciales.

### Grupo C — Módulos compartidos con distribución diferente

Los módulos conservan implementación, contratos, APIs y runtime comunes. La diferencia entre ediciones se declara mediante distribución, perfil de capacidades, entitlement/licencia, activación y administración; no mediante bifurcaciones de código o contratos paralelos.

El catálogo de referencia incluye, entre otros:

- Bee Documents.
- Bee Contacts.
- Bee Devices.
- Bee MCP.
- Bee AI Providers.

La inclusión en este grupo significa que el módulo pertenece a la arquitectura modular compartida; **no significa que todos estén incluidos gratuitamente, preinstalados o habilitados en Lite**.

Reglas de producto vigentes para esta alineación:

| Módulo | Bee Cuore | Bee Cuore Lite |
|---|---|---|
| Bee Documents | Módulo Premium completo | Distribución Lite con perfil funcional reducido; derechos y límites propios |
| Bee Contacts | Módulo Premium completo | Distribución Lite con perfil funcional reducido; derechos y límites propios |
| Bee Devices | Módulo Premium completo | Distribución/uso de Devices Lite sujeto a licencia/entitlement específico |
| Bee MCP | Módulo Premium | Instalación/uso sujeto a licencia/entitlement específico |
| Bee AI Providers | Módulo/capacidad Premium | Módulo oficial opcional de Lite conforme a V2-ADR-003, sujeto a su propio entitlement/licencia; nunca queda habilitado por licencias MCP o Devices |

Las implementaciones de módulos y motores en Lite son propias e independientes de Cuore. Deben respetar contratos y comportamiento equivalentes donde aplique; el Edition Profile, distribución y entitlements determinan las diferencias funcionales permitidas. No se comparte runtime ni lógica ejecutable por dependencia.

Las licencias de MCP y Devices son independientes. Una no concede derechos sobre la otra ni sobre AI Providers. Documents y Contacts Lite deben respetar su perfil funcional y sus derechos comerciales; no se presume gratuidad ni acceso al catálogo Premium completo.

### Grupo D — Capacidades exclusivas de Bee Cuore

Pertenecen al plano de plataforma comercial y no forman parte del producto Lite:

- Control Plane del proveedor.
- Administración global de empresas cliente y de sus Tenants.
- Super Organization y Super Admin.
- Gestión centralizada de la plataforma, contratos, planes, suscripciones, aprovisionamiento y operaciones globales.
- Servicios de administración SaaS y operaciones cross-Tenant autorizadas.

Estas capacidades utilizan los contratos y servicios comunes cuando corresponda, pero su superficie, autoridad y operación son exclusivas de Bee Cuore. No se simulan dentro de Lite mediante un Tenant ficticio o un Super Admin local.

### Grupo E — Restricciones propias de Lite

Lite mantiene un perfil operativo deliberadamente acotado:

- Un único Tenant por instalación.
- No permite dar de alta Tenants adicionales.
- Admite varias localizaciones dentro del Tenant único, conforme al modelo común.
- No incluye Control Plane, Super Organization ni administración global de plataforma.
- Owner/Admin administra localmente los módulos y capacidades instalados o contratados, dentro de sus permisos.
- La instalación, distribución, activación y uso de módulos están sujetos a compatibilidad, confianza, entitlement/licencia y autorización.
- No incorpora automáticamente el catálogo completo ni las funciones exclusivas de Bee Cuore.

Estas restricciones se expresan mediante configuración, distribución y políticas del producto. No justifican un core, un motor de módulos, un Query Runtime, un sistema de seguridad o un contrato API alternativos.

La instalación, distribución, activación, readiness, entitlement y autorización son dimensiones independientes. El backend aplica las comprobaciones; la UI solo representa el resultado.

## 3. Modelo de edición: Lite es el hermano pequeño; Cuore, el mayor

Bee Cuore es la edición comercial completa y con mayor alcance operativo y funcional. Bee Cuore Lite es la edición autogestionada, más sencilla y limitada deliberadamente. Comparten la arquitectura, los contratos y los motores; Bee Cuore añade el plano de plataforma, operación multi-tenant y un alcance de distribución y capacidades más amplio.

La relación debe entenderse como **un hermano mayor y musculoso (Bee Cuore) y un hermano pequeño (Bee Cuore Lite)**. El hermano pequeño comparte el ADN técnico, pero no necesita cargar con toda la complejidad operativa ni ofrecer automáticamente todas las capacidades del mayor.

| Dimensión | Bee Cuore Lite | Bee Cuore |
|---|---|---|
| Producto | Edición autogestionada y de alcance delimitado | Edición comercial completa |
| Operación | Una instalación y un Tenant operativo | Plataforma multi-tenant; una empresa puede tener varios Tenants aislados |
| Localizaciones | Varias dentro del Tenant único | Varias por empresa, distribuidas entre uno o varios Tenants |
| Identidad y seguridad | Core, cuentas, sesiones, contexto y enforcement comunes; bootstrap local del Owner | Los mismos contratos, con memberships y operación multi-Tenant |
| Administración | Owner/Admin administra la instalación y sus capacidades | Control Plane y Super Admin administran la plataforma |
| Control Plane / Super Organization | No incluidos | Exclusivos de Bee Cuore |
| Core, Query Runtime, APIs y SDK | Compartidos | Compartidos |
| Motores | Implementaciones propias de Cuore | Implementaciones propias de Lite con contratos equivalentes donde aplique |
| Módulos | Implementaciones y contratos comunes; distribución, perfil, entitlement y administración según política Lite | Catálogo comercial completo, módulos de sistema y derechos por Tenant |
| Distribución | Paquetes/capacidades disponibles para Lite; instalación local autorizada | Provisionamiento y lifecycle centralizado de módulos de sistema |
| Licencias | No requiere licencia de operador SaaS; módulos/capacidades de pago sujetos a licencia propia | Licencia de operador y derechos comerciales por Tenant, módulo o capacidad |
| Escala | Un Tenant por instalación; Location física bloqueada | Varios Tenants aislados por empresa; Location física bloqueada |
| Evolución | Runtime independiente; una conversión futura requiere migración explícita entre implementaciones | Runtime independiente; no comparte ni sustituye el runtime de Cuore |

### 3.1 Lo que Lite comparte y lo que no incorpora

Lite comparte el core obligatorio del Grupo A y los motores del Grupo B. También comparte las implementaciones y contratos de los módulos del Grupo C cuando esos módulos se distribuyen para Lite. No se crean versiones alternativas de identidad, seguridad, Query Runtime, Module Runtime, MCP Runtime, AI Providers Runtime, Template Runtime, repositorios, APIs o SDK para reducir el alcance comercial.

Lite no incorpora:
- Control Plane del proveedor;
- administración global de empresas cliente y Tenants;
- Super Organization ni Super Admin;
- alta de Tenants adicionales;
- operación multi-tenant dentro de una instalación Lite.

Lite conserva:
- un Tenant operativo y aislamiento server-side;
- Location física solo tras aprobación explícita del modelo;
- administración local por Owner/Admin, sujeta a permisos;
- distribución e instalación de los módulos/capacidades autorizados para Lite;
- verificación de firma, confianza, compatibilidad, entitlement y autorización;
- el mismo runtime y lifecycle modular que Bee Cuore.

La disponibilidad de un motor no activa automáticamente todos los módulos que lo utilizan. Tampoco la pertenencia de un módulo al Grupo C implica que sea gratuito o venga preinstalado.

### 3.2 Evolución Lite → Bee Cuore

La evolución de una instalación Lite a Cuore no comparte ni sustituye el runtime: requiere migración explícita de datos y configuración entre implementaciones independientes, además de habilitar el plano de plataforma, el modelo multi-Tenant y los derechos comerciales correspondientes.

No se presupone que una instalación Lite se convierta automáticamente en una plataforma SaaS multi-Tenant mediante un cambio de licencia. La ruta de evolución requiere un procedimiento específico.

## 4. Contratos comunes que deben reutilizarse

| Dominio | Referencia V2 | Tratamiento en Lite |
|---|---|---|
| Dirección de producto | `docs/00-product/v2-product-direction.md` | Adoptar separación de ediciones y contratos comunes con runtimes independientes. |
| Decisión histórica de core compartido | `docs/01-architecture/shared-core-lite-premium.md` (V2-ADR-001; addendum 2026-12-17) | La propuesta de core físico común está supersedida; solo permanecen los contratos comunes. |
| Identidad y seguridad | `execution-context-and-universal-security-enforcement.md` y contratos relacionados | Replicar garantías con authorities Lite independientes y bootstrap monoinquilino. |
| Tenant y datos | `company-tenant-location-control-plane.md`, `tenant-execution-context-and-safe-repository-contract.md`, registro de ownership | Compartir frontera `tenantId`; Lite opera un Tenant y no implementa control plane. |
| Módulos | `module-ecosystem.md` | Mantener manifiestos, compatibilidad, dependencias, lifecycle y seguridad equivalentes en runtimes independientes. |
| Licencias | `capabilities-entitlements-and-licensing.md` (V2-ADR-002) | Reutilizar el modelo conceptual de gates independientes; aplicar solo scopes y derechos que correspondan a Lite. |
| Distribución | `module-distribution-and-system-modules.md` (V2-ADR-003) | Reutilizar distinciones técnicas, pero aplicar la clasificación de producto de la sección 2 de este documento. |
| MCP | `docs/02-modules/bee-mcp-runtime-acceptance.md` | Alinear el contrato MCP; implementar runtime autónomo Lite y aplicar licencia donde corresponda. |
| Templates | Documentación V2 del motor nuevo | Mantener Template Runtime independiente con manifests, renderer y comportamiento compatibles; catálogo por edición. |
| APIs y SDK | Contratos comunes V2 | Evitar contratos HTTP/SDK paralelos por edición. |
| Files, jobs, eventos y auditoría | Contratos transversales V2 | Reutilizar ownership y mecanismos comunes; adaptar despliegue y servicios opcionales al perfil Lite. |

Los enlaces de esta tabla identifican documentos de referencia. No convierten una propuesta pendiente de V2 en una decisión aprobada ni certifican que el contrato esté implementado.

## 5. Distribución, licencias y habilitación de módulos

Los módulos del Grupo C mantienen contratos y criterios comunes cuando corresponda, pero cada edición ejecuta su propia implementación. Cada edición declara qué paquetes/capacidades distribuye y qué derechos exige. El entitlement no reemplaza permisos, confianza, compatibilidad o readiness.

En Lite:
- Bee MCP requiere licencia/entitlement específico para instalación y uso.
- Bee Devices requiere licencia/entitlement específico para la distribución/uso de Devices Lite.
- Bee Documents y Bee Contacts pueden ofrecer un perfil funcional Lite reducido, sobre la implementación y contratos comunes; el perfil y sus límites se resuelven como capacidades de edición, no como un motor paralelo.
- Bee AI Providers sigue siendo Premium y figura en V2-ADR-003 como módulo oficial opcional instalable en Lite. Su instalación/uso requiere su propio entitlement/licencia y las capacidades correspondientes; una licencia MCP o Devices no concede acceso a AI Providers.
- Las licencias de MCP y Devices son independientes. Ninguna concede derechos sobre el otro módulo ni sobre AI Providers.

Flujo conceptual de instalación y uso de un módulo sujeto a licencia:

1. Owner/Admin autorizado solicita instalar o activar el paquete/capacidad disponible para Lite.
2. El host verifica autenticidad, integridad, confianza, compatibilidad y dependencias del release.
3. El resolver comprueba el entitlement aplicable al módulo, edición, instalación y scope declarado.
4. El lifecycle común registra e instala el paquete, sin bifurcar el runtime.
5. La activación comprueba dependencias, entitlement vigente y readiness.
6. Las APIs, jobs y procesos internos vuelven a comprobar permisos, contexto, entitlement, límites y autorización del recurso.
7. Si la licencia expira o se revoca, se bloquean las operaciones protegidas conforme a la política; no se borran automáticamente datos ni configuración.

Las claves de entitlement, scopes, límites, vigencias y políticas de expiración se definen por módulo/capacidad. La licencia no concede permisos al usuario, no amplía su Tenant y no convierte una release no confiable o incompatible en ejecutable.

## 6. Reconciliación de la documentación Lite existente

La documentación de las ramas anteriores se conserva como evidencia y trabajo especializado. No se sobrescribe en bloque ni se considera automáticamente vigente cuando contradiga V2 o las decisiones específicas de producto.

| Área Lite | Tratamiento de alineación |
|---|---|
| `module-engine` | La documentación histórica asumía runtime compartido; la decisión vigente exige runtimes independientes. Query Runtime y Bee MCP Runtime siguen pendientes de implementación Lite. |
| `template-engine` | Template Runtime autónomo Lite ya implementado parcialmente; faltan Dashboard/Public funcionales y cierre de paridad. |
| `identity-and-accounts` | Cuenta local con `OWNER_EMAIL`, Credential Authority, Session Authority, membership Owner y bootstrap implementados parcialmente; MFA/recuperación pendientes. |
| `tenant-organization-model` | Lite tiene un Tenant único que es su única organización conceptual; no existe Organization separada. Location física pendiente de aprobación. |
| `system-modules-catalog` | Consolidado según Grupos A–E; ratificación del catálogo, IDs, permisos y criticidad pendiente. |
| `api-and-sdk-contracts` | APIs privadas actuales usan ExecutionContext/session; Query Runtime, Bee MCP Runtime y OpaqueReferenceCodec universales siguen pendientes donde no existan. |
| `communications-realtime` | No declarar paridad por documento: comunicaciones/realtime y revocation coordinator universal siguen pendientes de implementación Lite. |
| `installation-operations` | Bootstrap local y authorities iniciales presentes; Locations físicas y varias autoridades operativas siguen pendientes. |
| `implementation-roadmap` | Debe actualizar su orden y dependencias con la matriz de paridad actualizada antes de implementar. |

## 7. Lectura coordinada de V2-ADR-001, V2-ADR-002 y V2-ADR-003

La clasificación en los Grupos A–E de la sección 2 es la forma de organizar el producto Lite a partir de la dirección V2:

- V2-ADR-001 fue supersedido en cuanto al core físico: se conservan contratos y controles comunes, no una implementación única.
- V2-ADR-002 separa capacidades, entitlement, instalación, activación, readiness y autorización. Se aplica el mismo modelo conceptual, usando únicamente los scopes y servicios comerciales necesarios en Lite.
- V2-ADR-003 distingue distribución de sistema, instalación/provisionamiento y derechos comerciales. Sus módulos del catálogo se tratan como módulos de arquitectura compartida (Grupo C); esto no significa que Lite los incluya gratuitamente ni que se habiliten todos con una única licencia.

Por tanto, se elimina la interpretación anterior de que los módulos Lite no debían ser implementaciones independientes. Las diferencias de edición se expresan mediante implementaciones propias, distribución, perfil de capacidades, entitlement, activación y administración sobre contratos comunes.

La disponibilidad comercial concreta en Lite queda sujeta a la clasificación de la sección 2 y a las decisiones explícitas del producto. Este documento no modifica el repositorio Bee Cuore ni su rama `v2`.

## 8. Método de unificación

La unificación se realizará por dominios, no mediante copia masiva:

1. Identificar el contrato V2 y su estado de decisión.
2. Compararlo con el documento Lite y las decisiones explícitas de producto.
3. Clasificar cada elemento como compartido, específico de Lite, específico de Premium, excepción licenciada, obsoleto o pendiente.
4. Mantener una sola autoridad normativa para cada contrato.
5. Actualizar los documentos Lite dependientes y sus índices sin borrar la trazabilidad.
6. Revisar coherencia transversal antes de modificar el roadmap.

No se modificará código funcional, no se ejecutarán workflows/Actions y no se fusionarán ramas durante esta fase documental.

## 9. Decisiones todavía abiertas

- Modelo de identidad global V2 aplicado al bootstrap autogestionado Lite.
- Representación de la instalación Lite y del Tenant único en el modelo company/tenant/location.
- Catálogo definitivo de superficies administrativas que Lite necesita de forma nativa.
- Contrato común de licencias de módulos en Lite: emisión, vinculación a instalación, validación, renovación, revocación, funcionamiento offline/grace y recuperación.
- Claves de entitlement, scopes, límites y política de expiración para MCP y Devices Lite.
- Matriz detallada de capacidades/perfiles por edición para Documents y Contacts, sin duplicar implementación ni contratos.
- Claves, scopes, límites y política comercial de entitlement para Bee AI Providers en Lite, conforme a su distribución opcional prevista en V2-ADR-003.
- Si otros módulos Premium tendrán en el futuro una modalidad licenciada para Lite. No se presume.
- Estrategia de repositorios/paquetes para compartir implementación real, más allá de compartir contratos documentales.
- Qué documentos V2 están ratificados y cuáles siguen siendo propuestas pendientes.

## 10. Criterios de aceptación documental

- [ ] Lite y Bee Cuore se describen como ediciones de un núcleo técnico compartido.
- [ ] Lite conserva un único Tenant operativo y sus controles de aislamiento.
- [ ] Las funcionalidades están clasificadas en los Grupos A–E.
- [ ] Los módulos del Grupo C mantienen implementación y contratos comunes; la diferencia se expresa por distribución, capacidades, entitlement, activación y administración.
- [ ] Bee MCP y Bee Devices requieren licencias/entitlements específicos e independientes en Lite.
- [ ] AI Providers, cuando se distribuya en Lite, exige su propio entitlement y no queda habilitado por licencias MCP o Devices.
- [ ] Documents y Contacts aplican un perfil Lite de alcance reducido sin crear runtimes ni contratos paralelos.
- [ ] Licencia, instalación, activación, readiness y permisos permanecen separados.
- [ ] Los contratos comunes tienen una única autoridad y los documentos Lite enlazan a ella o describen solo adaptaciones.
- [ ] Las diferencias de edición se expresan mediante distribución/política, no mediante motores paralelos.
- [ ] Los documentos previos se reconcilian sin perder decisiones Lite que sigan siendo válidas.
- [ ] La documentación distingue diseño, implementación y verificación real.

## 6. Alineación de identidad, bootstrap y ejecución

Lite toma Cuore V2 como referencia de contratos de identidad y seguridad, pero implementa sus autoridades de forma autónoma.

| Dominio | Contrato compartido V2 | Adaptación Lite |
|---|---|---|
| Cuenta | Cuenta de acceso / Bee Accounts como referencia | Cuenta local en `AccountAuthority`; no hay directorio global compartido. |
| Credenciales y autenticación | Bee Authentication como referencia | `CredentialAuthority` local, login por `OWNER_EMAIL`; MFA/federación pendientes. |
| Sesiones y MFA | Session Authority / MFA Authority como referencia | `SessionAuthority` local con tokens opacos; MFA/refresh rotation pendientes. |
| Identidad de negocio | Bee Identity parties | Parties tenant-scoped, separadas de cuentas de acceso. |
| Membership | Membership Authority / Bee Access | Una TenantMembership activa para acceder al Tenant único. |
| Contexto y autorización | Execution Context Resolver + authorities | TenantUserContext derivado por servidor; location scope adicional cuando aplique. |
| Plataforma | Platform Identity / PlatformMembership | No existe en Lite; Super Organization y Control Plane están excluidos. |

### Bootstrap: dos casos distintos

- **Bootstrap de cliente Lite:** crea el Tenant único llamado inicialmente `tenant`, cuenta local Owner, credencial, membership Owner y estado durable. No crea Organization separada ni Location física.
- **Bootstrap de Super Admin Bee Cuore:** crea Platform Identity y PlatformMembership. No crea Tenant, TenantMembership ni un tenant técnico `default`. La Super Organization no es Tenant.

Ambos flujos comparten infraestructura segura, idempotente y auditable, pero no comparten el mismo tipo de principal ni el mismo contexto de autorización.

### Discrepancia pendiente de resolver en V2

Lite utiliza `OWNER_EMAIL` como identificador inicial. `OWNER_USERNAME` está obsoleto. La normalización de email y unicidad se aplican localmente; recuperación de cuenta y MFA siguen pendientes.

### Estado

La documentación y el código Lite contienen implementación propia parcial de bootstrap, identidad local, sesiones y Template Runtime. Query/MCP/Module Runtime, comunicaciones y varias capacidades de dominio siguen pendientes según [FIX Lite](fix-lite-parity.md).


## 7. Reconciliación de contratos compartidos — 14 de diciembre de 2026

Lite mantiene un Bootstrap Coordinator propio, alineado por invariantes con la especificación de Cuore. No comparte coordinador ni authorities en runtime. Lite crea un Tenant real único llamado inicialmente `tenant`, cuenta local Owner, credencial y membership Owner; no crea Organization separada, Location física ni Platform Identity. Cuore mantiene su bootstrap de plataforma y lifecycle CustomerCompany/Tenant independiente.

La coordinación cross-owner es una saga durable cuando no exista transacción común demostrable: operation/idempotency keys, receipts/checkpoints, lease/fencing, consulta tras timeout, reconciliación y readiness. El coordinador no escribe almacenes de otros owners.

El lifecycle Account-to-Party no está implementado en Lite. Las memberships actuales controlan acceso a la instalación; no crean Account Identity Links ni Parties. Cualquier implementación futura deberá replicar el contrato de Cuore con authorities Lite independientes.

**Brechas restantes:** Query Runtime, Bee MCP Runtime, Module Runtime, Location (bloqueado por aprobación), Identity/Parties/Relationships, Jobs/Outbox, autorización universal, publicación pública y conformidad de ejecución. El backlog vigente es [FIX Lite](fix-lite-parity.md).

## Corrección normativa — dos runtimes independientes (2026-12-17)

Las expresiones anteriores «core compartido», «una única implementación» y «mismos motores» describen contratos y comportamiento objetivo, no una dependencia física ni una única base de código. La decisión vigente es:

1. Bee Cuore V2 y Bee Cuore Lite son repositorios y runtimes independientes.
2. Lite no importa, instala ni ejecuta el core de Cuore.
3. Los contratos comunes y motores equivalentes deben mantenerse alineados mediante implementaciones independientes y auditorías de paridad.
4. Cuore conserva su modelo multitenant, CustomerCompany, Platform Identity, Super Organization y Control Plane.
5. Lite conserva un único Tenant por instalación, que es su única organización conceptual, y un único Owner. No tiene entidad Organization/CustomerCompany separada ni Platform Identity.
6. Locations permanecen subordinadas al Tenant y no se implementan hasta aprobar su modelo.

El backlog operativo y los criterios de aceptación están en [FIX Lite — cierre de paridad](fix-lite-parity.md). Esta corrección prevalece sobre las formulaciones históricas contradictorias de este documento.
