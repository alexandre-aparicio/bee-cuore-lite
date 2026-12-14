# Alineación arquitectónica con Bee Cuore V2

- **Rama:** `feat/v2-architecture-alignment`.
- **Repositorio de referencia:** `alexandre-aparicio/Bee-cuore`, rama `v2`.
- **Repositorio destino:** `alexandre-aparicio/bee-cuore-lite`.
- **Estado:** primera consolidación de criterios y registro de discrepancias.
- **Alcance:** alinear la documentación de Lite con la arquitectura común V2 sin trasladar a Lite el catálogo ni los derechos comerciales Premium.
- **No implica:** implementación de código, integración de ramas, aprobación automática de ADR pendientes ni modificación del repositorio Bee Cuore.

## 1. Decisión rectora

Bee Cuore Lite y Bee Cuore comparten una única arquitectura técnica, sus contratos comunes y los mismos motores. No se desarrollan versiones independientes del core, del runtime universal de módulos ni del motor nuevo de templates.

La diferencia entre ediciones se expresa mediante perfiles de producto, distribución de módulos, capacidades disponibles y derechos de licencia. No se resuelve bifurcando los motores ni duplicando lógica funcional.

La rama `v2` de Bee Cuore es la referencia arquitectónica para esta alineación. Se utilizan sus documentos especializados como fuente de los contratos compartidos, respetando el estado de cada decisión (acordada, propuesta o pendiente).

## 2. Regla esencial: arquitectura común no significa catálogo común

Se distinguen tres planos que no deben mezclarse:

1. **Arquitectura compartida:** contratos, APIs, seguridad, runtime, manifiestos, lifecycle, persistencia, motor de templates, firma, confianza, auditoría y mecanismos comunes.
2. **Distribución por edición:** qué módulos se incluyen, se registran, se ofrecen o se administran en cada edición.
3. **Derechos de uso:** licencias, entitlements, límites, activación y permisos efectivos.

Que un módulo utilice el runtime común no significa que sea gratuito, que venga incluido en Lite ni que pueda instalarse sin autorización comercial.

### 2.1 Clasificación de módulos para Lite

La clasificación acordada para esta alineación es:

| Módulo/capacidad | Bee Cuore Premium | Bee Cuore Lite |
|---|---|---|
| Bee MCP | Premium | Instalación mediante licencia/entitlement específico |
| Bee AI / AI Providers | Premium | Premium; no habilitado por una licencia MCP |
| Bee Documents | Premium | Puede existir un módulo Bee Documents Lite, de alcance funcional reducido |
| Bee Contacts | Premium | Puede existir un módulo Bee Contacts Lite, de alcance funcional reducido |
| Bee Devices | Premium | Bee Devices Lite será un módulo independiente, instalable y utilizable únicamente con licencia/entitlement específico |

Reglas:

- Los módulos Premium de V2 no se trasladan automáticamente al catálogo gratuito ni a la instalación limpia de Lite.
- **MCP y AI son Premium.** La excepción de MCP es que su paquete podrá instalarse en Lite mediante el licenciamiento correspondiente. Esto no hace gratuito MCP ni habilita AI, AI Providers o proveedores externos.
- **Documents y Contacts siguen siendo Premium en su edición completa**, pero se permite desarrollar ediciones Lite independientes. Estas ediciones no son una rebaja automática de entitlement de las versiones Premium: tendrán alcance, capacidades, dependencias y límites definidos explícitamente para Lite.
- **Bee Devices sigue siendo Premium en su edición completa.** Bee Devices Lite se desarrollará aparte como módulo de pago para Lite y requerirá licencia/entitlement específico. Tendrá alcance funcional, capacidades, dependencias y límites propios. No será una variante gratuita ni una activación de la edición Premium.
- Documents Lite, Contacts Lite y Devices Lite utilizarán el mismo manifiesto, runtime, seguridad, APIs base y motor nuevo de templates; Devices Lite reutilizará además los servicios comunes de identidad de dispositivo y seguridad que correspondan. No tendrán motores ni mecanismos de instalación paralelos.
- Bee MCP y Bee Devices Lite requieren licencias/entitlements específicos para instalarse/usar en Lite. La licencia de uno no concede derechos sobre el otro.
- Documents Lite y Contacts Lite son ediciones funcionales separadas de sus módulos Premium. Su disponibilidad, distribución y posible precio/entitlement deben definirse en sus especificaciones comerciales; no se presume que sean gratuitas.
- La compatibilidad técnica con el runtime no concede derechos comerciales ni determina qué edición del módulo puede instalarse.
- Cualquier otro módulo o excepción de disponibilidad para Lite requiere decisión explícita de producto. No se infiere por compatibilidad técnica ni por aparecer en un catálogo V2.

La instalación, la activación, la autorización y el entitlement son estados independientes. La UI no es una frontera de seguridad: el backend debe aplicar las comprobaciones en APIs, jobs y ejecución interna.

## 3. Modelo de edición: Lite es el hermano pequeño; Cuore, el mayor

Bee Cuore es la edición comercial completa y con mayor alcance operativo y funcional. Bee Cuore Lite es la edición autogestionada, más sencilla y limitada deliberadamente. No son dos productos con arquitecturas distintas: Lite utiliza el mismo núcleo que Bee Cuore, pero expone un perfil de producto más reducido.

La relación debe entenderse como **un hermano mayor y musculoso (Bee Cuore) y un hermano pequeño (Bee Cuore Lite)**: comparten identidad técnica, contratos y motores; el mayor incorpora capacidades de plataforma, operación multi-tenant y catálogo comercial más amplio. Lite no debe arrastrar toda esa complejidad ni recibir automáticamente todas sus funcionalidades.

| Dimensión | Bee Cuore Lite | Bee Cuore |
|---|---|---|
| Producto | Edición autogestionada y de alcance reducido | Edición comercial completa |
| Operación | Una instalación y un Tenant operativo | Plataforma multi-tenant; una empresa puede tener varios Tenants aislados |
| Localizaciones | Varias dentro del Tenant único | Varias por empresa, distribuidas entre uno o varios Tenants |
| Identidad | Mismo modelo de cuentas globales y memberships; bootstrap inicial del Owner local | Mismo modelo de cuentas globales y memberships entre Tenants |
| Administración | Owner administra su instalación; no existe Super Admin de plataforma | Control plane del proveedor y Super Admin para operaciones globales |
| Control plane SaaS | No incluido | Incluido |
| Contexto y aislamiento | tenantId obligatorio; un único Tenant no elimina los controles | tenantId obligatorio y aislamiento entre todos los Tenants |
| Core, APIs y SDK | Compartidos | Compartidos |
| Runtime universal de módulos | Compartido | Compartido |
| Motor nuevo de templates | Compartido; catálogo más reducido | Compartido; catálogo más amplio |
| Servicios comunes | Identidad, autorización, auditoría, Files, jobs, eventos y demás contratos comunes que correspondan | Los mismos servicios, más servicios de plataforma cuando proceda |
| Módulos | Módulos base Lite y ediciones/paquetes autorizados expresamente; MCP y Devices Lite bajo licencia | Catálogo comercial completo, módulos de sistema y capacidades por Tenant |
| Distribución | Paquetes oficiales instalables por el Owner/Admin, sujetos a compatibilidad y entitlement | Módulos de sistema provisionados y mantenidos por la plataforma; no desinstalables por administradores de Tenant |
| Licencias | No requiere licencia de operador SaaS; sí licencia específica para módulos de pago habilitados en Lite | Licencia/entitlement del operador y derechos comerciales por Tenant, módulo o capacidad |
| Evolución | Puede evolucionar a Bee Cuore sin sustituir el núcleo ni los motores | Incorpora capacidades de plataforma y mayor escala sobre el mismo núcleo |

### 3.1 Lo que Lite comparte y lo que no incorpora

Lite comparte los contratos y mecanismos técnicos necesarios para que el comportamiento de seguridad y los módulos sea coherente entre ediciones. No implica que todos los servicios de plataforma estén desplegados o que todas las superficies estén visibles.

Lite **no incorpora por defecto**:
- control plane del proveedor;
- Super Admin ni administración global de empresas cliente;
- gestión SaaS de contratos, planes y Tenants de terceros;
- operación multi-tenant en una misma instalación;
- catálogo completo de módulos Premium;
- funciones avanzadas de plataforma que no hayan sido aprobadas expresamente para Lite.

Lite **sí conserva**:
- el modelo de Tenant y el aislamiento server-side;
- varias localizaciones dentro de su Tenant;
- cuentas globales, memberships y autorización del modelo compartido, adaptadas al bootstrap local;
- Owner, Admin, Member y Guest como roles iniciales de producto Lite;
- runtime universal, manifiestos, lifecycle, firma, confianza y contratos de módulos compartidos;
- motor nuevo de templates y servicios comunes requeridos por los módulos incluidos.

No se debe crear un Tenant ficticio de plataforma, un Super Admin local ni un segundo sistema de identidad para simplificar Lite. La ausencia del control plane se expresa mediante el perfil de despliegue y las capacidades disponibles.

### 3.2 Consecuencia para la evolución Lite → Bee Cuore

La evolución no debe consistir en sustituir el core ni migrar a otro runtime. Debe consistir en habilitar el modelo operativo multi-tenant, incorporar el control plane y conceder las capacidades/módulos correspondientes, después de ejecutar los procesos de aprovisionamiento y migración que se definan.

No se presupone que una instalación Lite pueda convertirse automáticamente en una plataforma SaaS multi-tenant con un simple cambio de licencia. La ruta de evolución, migración de datos, identidad, organización y operación requiere un procedimiento específico.

## 4. Contratos comunes que deben reutilizarse

| Dominio | Referencia V2 | Tratamiento en Lite |
|---|---|---|
| Dirección de producto | `docs/00-product/v2-product-direction.md` | Adoptar la separación de ediciones y el núcleo único. |
| Core compartido | `docs/01-architecture/shared-core-lite-premium.md` (V2-ADR-001) | Adoptar como dirección arquitectónica acordada. |
| Identidad y seguridad | `execution-context-and-universal-security-enforcement.md` y contratos de identidad relacionados | Compartir principios y enforcement; concretar bootstrap Lite y perfil de cuenta sin crear una segunda autoridad de seguridad. |
| Tenant y datos | `company-tenant-location-control-plane.md`, `tenant-execution-context-and-safe-repository-contract.md`, registro de ownership | Compartir frontera `tenantId`; Lite opera un Tenant y no implementa control plane. |
| Módulos | `module-ecosystem.md` | Reutilizar runtime, manifiesto, compatibilidad, dependencias, lifecycle y seguridad. |
| Licencias | `capabilities-entitlements-and-licensing.md` (V2-ADR-002) | Reutilizar el modelo conceptual de gates independientes; aplicar solo scopes y derechos que correspondan a Lite. |
| Distribución | `module-distribution-and-system-modules.md` (V2-ADR-003) | Reutilizar distinciones técnicas, pero aplicar la clasificación de producto de la sección 2 de este documento. |
| MCP | `docs/02-modules/bee-mcp-runtime-acceptance.md` | Reutilizar runtime y contrato MCP; instalación Lite requiere licencia válida. |
| Templates | Documentación V2 del motor nuevo | Reutilizar el motor nuevo; el catálogo disponible puede diferir por edición. |
| APIs y SDK | Contratos comunes V2 | Evitar contratos HTTP/SDK paralelos por edición. |
| Files, jobs, eventos y auditoría | Contratos transversales V2 | Reutilizar ownership y mecanismos comunes; adaptar despliegue y servicios opcionales al perfil Lite. |

Los enlaces de esta tabla identifican documentos de referencia. No convierten una propuesta pendiente de V2 en una decisión aprobada ni certifican que el contrato esté implementado.

## 5. Licencias de módulos Premium disponibles en Lite

MCP debe utilizar el único Bee MCP Runtime y los contratos de provider/client de V2. Lite no tendrá un servidor, registry, dispatcher, cliente o política MCP paralelos. La misma regla de runtime compartido se aplica a Devices Lite: su licencia habilita únicamente el paquete/capacidades declarados para esa edición.

Flujo conceptual de instalación y uso:

1. El usuario con permiso de administración solicita instalar `bee.mcp` o `bee.devices-lite`.
2. El host comprueba que el paquete y su release son auténticos, íntegros y compatibles con Lite.
3. El resolver verifica una licencia/entitlement válido para el módulo, edición Lite, instalación y scope declarado.
4. El lifecycle instala el paquete mediante el runtime universal y registra su procedencia y estado.
5. La activación vuelve a comprobar dependencias, entitlement y readiness.
6. Discovery e invocation comprueban en backend entitlement vigente, permisos, contexto, grants de conexión, políticas de riesgo, límites y autorización del owner del recurso.
7. Si la licencia expira o se revoca, se bloquean nuevas operaciones protegidas conforme a la política; no se borran automáticamente datos ni configuración.

La licencia de MCP no habilita Devices Lite, y la licencia de Devices Lite no habilita MCP, AI Providers ni otras capacidades Premium. Cada paquete/capacidad declara sus propias claves de entitlement, scope, vigencia y límites. Los detalles específicos de Devices Lite (emparejamiento, identidad, sesiones, revocación y límites de dispositivos) se definirán en su propia especificación, sin duplicar los servicios comunes de seguridad.

Reglas adicionales:

- Una licencia de MCP no concede por sí misma una licencia de Bee AI Providers ni credenciales de proveedores.
- Una licencia no concede permisos al usuario ni amplía su Tenant.
- Una tool publicada por otro módulo solo se ejecuta a través del registry y pipeline de Bee MCP Runtime.
- El módulo no puede suministrar su propio `tenantId`, actor, permisos o capabilities como contexto de confianza.
- Los límites comerciales de MCP (por ejemplo, integraciones activas o consumo) deben proceder de entitlements tipados y scopes explícitos; sus valores y precios siguen pendientes de definición comercial.
- El modo offline, duración de leases y política de gracia ante indisponibilidad del servicio de licencias no se presuponen: requieren contrato específico.

## 6. Reconciliación de la documentación Lite existente

La documentación de las ramas anteriores se conserva como evidencia y trabajo especializado. No se sobrescribe en bloque ni se considera automáticamente vigente cuando contradiga V2 o las decisiones específicas de producto.

| Área Lite | Tratamiento de alineación |
|---|---|
| `feat/module-engine` | Mantener como detalle local solo lo que complemente V2. Comparar manifiesto/runtime campo por campo y retirar duplicaciones o divergencias. |
| `feat/template-engine` | Mantener como adaptación del motor nuevo. Sustituir referencias de autoridad V1 por V2 y no crear un motor alternativo. |
| `feat/identity-and-accounts` | Revisar el supuesto de cuentas exclusivamente locales frente al modelo de cuentas globales V2. Conservar el bootstrap `OWNER_USERNAME` / `OWNER_PASSWORD` como requisito de instalación Lite, definiendo cómo se materializa en el modelo compartido. |
| `feat/tenant-organization-model` | Conservar Tenant único en Lite; reconciliar organización, company y location con el modelo V2 sin introducir control plane. |
| `feat/system-modules-catalog` | Reclasificar sus propuestas: servicios internos del host, superficies administrativas Lite y módulos funcionales Premium. No convertir módulos Premium en módulos incluidos de Lite. |
| `feat/api-and-sdk-contracts` | Reutilizar contratos comunes V2; conservar únicamente decisiones específicas no cubiertas y todavía válidas. |
| `feat/communications-realtime` | Reutilizar los contratos comunes V2; mantener decisiones de transporte Lite solo si no contradicen el runtime compartido. |
| `feat/installation-operations` | Conservar requisitos operativos propios de Lite (instalación autogestionada, backup/restore, despliegue y configuración); sustituir contratos de core duplicados por los comunes V2. |
| `feat/implementation-roadmap` | Reordenar después de cerrar la matriz de contratos compartidos y las discrepancias de producto. |

## 7. Discrepancia explícita con V2-ADR-003

La versión consultada de `docs/01-architecture/module-distribution-and-system-modules.md` clasifica cinco módulos —Bee Documents, Bee Contacts, Bee Devices, Bee MCP y Bee AI Providers— como módulos Premium en Bee Cuore y, a la vez, como módulos oficiales opcionales instalables en Lite.

Esa regla de disponibilidad para Lite **no se adopta automáticamente** en este repositorio. Para la alineación actual prevalece la clasificación de producto indicada en la sección 2:

- Los módulos que V2 reserva para Premium no forman parte del catálogo gratuito de Lite.
- Bee MCP y Bee Devices Lite se autorizan en Lite mediante licencias/entitlements específicos.
- Bee Documents Lite y Bee Contacts Lite serán ediciones funcionales independientes; su entitlement/distribución se definirá en sus especificaciones.
- Bee AI / AI Providers no queda habilitado por licencias MCP o Devices Lite.

La discrepancia debe resolverse también en la documentación de producto/distribución de V2 para que no existan dos fuentes normativas contradictorias. Este trabajo no modifica el repositorio Bee Cuore ni su rama `v2`.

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
- Alcance funcional, distribución y modelo comercial de Documents Lite y Contacts Lite.
- Si otros módulos Premium tendrán en el futuro una modalidad licenciada para Lite. No se presume.
- Estrategia de repositorios/paquetes para compartir implementación real, más allá de compartir contratos documentales.
- Qué documentos V2 están ratificados y cuáles siguen siendo propuestas pendientes.

## 10. Criterios de aceptación documental

- [ ] Lite y Bee Cuore se describen como ediciones de un núcleo técnico compartido.
- [ ] Lite conserva un único Tenant operativo y sus controles de aislamiento.
- [ ] No se copian módulos Premium al catálogo gratuito de Lite.
- [ ] Bee MCP y Bee Devices Lite requieren licencia/entitlement específico en Lite.
- [ ] Las licencias MCP y Devices Lite son independientes y no habilitan otros módulos.
- [ ] Documents Lite y Contacts Lite se distinguen de sus ediciones Premium y tienen distribución/entitlement definidos.
- [ ] Licencia, instalación, activación, readiness y permisos permanecen separados.
- [ ] Los contratos comunes tienen una única autoridad y los documentos Lite enlazan a ella o describen solo adaptaciones.
- [ ] Las diferencias de edición se expresan mediante distribución/política, no mediante motores paralelos.
- [ ] Los documentos previos se reconcilian sin perder decisiones Lite que sigan siendo válidas.
- [ ] La documentación distingue diseño, implementación y verificación real.
