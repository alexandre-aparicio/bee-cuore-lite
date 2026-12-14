# Catálogo de módulos de sistema de Bee Cuore Lite

- **Rama:** `main` (documentación consolidada).
- **Referencia histórica:** Bee Cuore `agente-dos` (V1, solo lectura).
- **Autoridad compartida:** Bee Cuore V2, especialmente V2-ADR-001/002/003 y los contratos de Module Runtime, Query/MCP y seguridad.
- **Estado:** propuesta de catálogo Lite; pendiente ratificar IDs, grants y criticidad. No implica implementación.
- **Alcance:** definir qué funcionalidades nativas debe traer Lite, distinguirlas de los servicios internos del host y de los módulos de negocio opcionales.
- **No implica:** implementación en Lite, ejecución de pruebas, integración de ramas ni adopción automática de todos los plugins de Bee Cuore.

## 1. Objetivo y criterio

El motor universal de módulos ya define manifiesto, registro, capacidades, dependencias, permisos, lifecycle, instalación y recuperación. Este documento no vuelve a especificar ese motor. Define el catálogo funcional que debe registrar y exponer Bee Cuore Lite.

La pregunta que resuelve es: **¿qué tiene que estar disponible en una instalación Lite limpia para que exista una aplicación administrable, segura y extensible, antes de instalar módulos de negocio?**

Criterios:

1. Una instalación limpia debe ser útil sin Marketplace ni paquetes de terceros.
2. Las funciones imprescindibles para arrancar, autenticar, autorizar, mantener y recuperar el sistema no pueden depender de un módulo desinstalable.
3. Las superficies nativas deben registrarse mediante la lista explícita de bootstrap del host, usando el descriptor normalizado del motor universal.
4. Un módulo de sistema se distribuye con el producto y no se desinstala como un ZIP de tercero. Su disponibilidad y activación se rigen por política del host.
5. No se crea un módulo por cada pantalla, pestaña o ajuste. Las pantallas relacionadas pertenecen a un módulo funcional coherente.
6. Lite opera exactamente un Tenant por instalación y admite varias localizaciones dentro de él; no incorpora Control Plane ni administración multi-tenant de Bee Cuore.
7. Las capacidades consumidas por módulos se exponen mediante los contratos del host; no se entregan conexiones, secretos ni acceso genérico a infraestructura.

## 2. Distinciones normativas

### 2.1 Servicios internos del host (no son módulos desinstalables)

Son autoridades y mecanismos de la plataforma. Pueden tener APIs/capacidades, pero no se convierten en módulos independientes por el mero hecho de ser servicios.

| Servicio interno | Responsabilidad | Documento canónico |
|---|---|---|
| Bootstrap e instalación | Validar entorno, conectar almacenamiento y coordinar Tenant real, organización, Global Account Owner, TenantMembership Owner y readiness una sola vez. | `identity-and-accounts.md` + `installation-operations-architecture.md` |
| Global Account / Bee Authentication | Cuenta, credenciales, login identifiers, sesiones, MFA, federación y revocación mediante authorities V2. | `identity-and-accounts.md` + Bee Accounts/Bee Authentication V2 |
| Tenant / Membership / Execution Context | Tenant único, organización vinculada, localizaciones, TenantMembership y TenantUserContext derivado por servidor. | `tenant-model.md`, `users-roles-and-permissions.md` + Execution Context V2 |
| Authorization authorities | Membership Authority, Bee Access/Tenant Authorization, Resource Authorization y evaluación de permisos/ACL efectiva. | `users-roles-and-permissions.md` + Bee Access V2 |
| Security Audit / Durable Outbox | Escritura protegida, durable y redactada de eventos críticos; transporte desacoplado de la fuente de auditoría. | Contratos de auditoría/operación V2 + installation-operations-architecture.md |
| Universal Module Runtime | Registro, resolución de dependencias, carga, capacidades, permisos y lifecycle compartidos. | `module-ecosystem.md` + `module-runtime-contract.md` |
| Settings/configuration service | Persistencia tipada de configuración; secretos mediante almacén seguro separado. | `installation-operations-architecture.md` + `module-runtime-contract.md` |
| Files service y binary adapter | Infraestructura común para metadatos/bytes; Bee Documents es owner de documentos/carpetas/ACL documental y consume Files por contrato. | `installation-operations-architecture.md` + V2 ownership contracts |
| Event/realtime service | Publicación/suscripción autorizada, durable outbox cuando corresponde y transporte push compartido. | `communications-realtime-architecture.md` + `module-runtime-contract.md` |
| Jobs y scheduler | Ejecución durable, leases, workers, reautorización al ejecutar y coordinación multi-instancia. | `installation-operations-architecture.md` + `module-runtime-contract.md` |
| Core migration/release coordinator | Migraciones globales, compatibilidad, actualización y recuperación del core. | `installation-operations-architecture.md` |
| Template engine | Resolución de templates, composición, configuración declarativa y apariencia mediante el motor nuevo compartido. | `template-engine-architecture.md` |
| Localization runtime | Resolución de locale, traducciones, formatos y fallback. | `installation-operations-architecture.md` (contrato detallado por cerrar) |

Un servicio puede ser utilizado por varios módulos a través de una capability versionada. Eso no convierte la capability en un módulo ni permite al consumidor acceder a la implementación interna.

### 2.1.1 Módulos de dominio core compartidos (obligatorios)

Además de los servicios internos del host, V2 define módulos de dominio que forman parte del core compartido y no son módulos comerciales opcionales del Grupo C. Lite debe disponer de ellos con el mismo contrato que Bee Cuore; su presencia no implica que todas sus pantallas o capacidades de administración deban exponerse en la instalación limpia.

| Módulo core compartido | Ownership | Perfil Lite |
|---|---|---|
| Bee Accounts | Global Account profile, login identifier associations y Account Identity Link | Obligatorio para el modelo Global Account y su vínculo con identidad de persona; no posee credenciales ni memberships. |
| Bee Identity | Parties tenant-scoped de persona/empresa y sus atributos de identidad | Obligatorio como owner de parties; no crea una identidad de Super Admin ni Party ficticia. |
| Bee Relationships | Relaciones tipadas y temporales entre parties | Mismo módulo/contrato disponible; no sustituye membership, roles, permisos ni ACL. |

Estos módulos no deben clasificarse como los cinco módulos opcionales del Grupo C de V2-ADR-003 ni como pantallas de administración independientes. Su lifecycle y disponibilidad pertenecen al core compartido. Bee Contacts y otros módulos opcionales pueden depender de ellos mediante contratos de owner, sin acceder a sus colecciones.

### 2.2 Módulos/superficies de administración nativos de Lite

Son unidades funcionales de administración incluidas con Lite, con descriptor, permisos, navegación/API y estado de disponibilidad. Se registran desde una allowlist explícita del host. No son los módulos de negocio del Grupo C ni sustituyen su distribución. Su gobierno/lifecycle se define en el host y no pueden ser sustituidos por un ZIP de tercero ni desinstalados por un administrador de la instalación.

Se propone este catálogo inicial:

| ID lógico propuesto | Nombre funcional | Responsabilidad y superficie | Prioridad |
|---|---|---|---|
| `system-organization` | Organización | Datos básicos de la única organización Lite, preferencias organizativas y vista de organización. No crea tenants adicionales ni estructuras empresariales complejas. | V1 esencial |
| `system-users` | Usuarios | Listado, invitaciones/altas, activación, suspensión y memberships de la organización. La autenticación y las sesiones siguen siendo propiedad de Identity/Auth. | V1 esencial |
| `system-access` | Roles y permisos | Asignación de Owner/Admin/Member/Guest, visualización de permisos efectivos y protección de acciones administrativas. No introduce roles personalizados en v1. | V1 esencial |
| `system-modules` | Gestión de módulos | Módulos disponibles/instalados, estado, dependencias, compatibilidad, instalación ZIP, actualización, activación, desactivación, confianza y diagnóstico. No es Marketplace. | V1 esencial |
| `system-settings` | Configuración | Agrupador de ajustes generales de la instalación y organización; valida cambios y delega en los módulos propietarios de cada dominio. | V1 esencial |
| `system-security` | Seguridad | Configuración de MFA, sesiones, recuperación, credenciales de acceso y proveedores de identidad admitidos. No almacena ni gestiona secretos directamente en la UI. | V1 esencial |
| `system-profile` | Perfil | Perfil propio, datos visibles, preferencias personales y avatar si se habilita. No crea una segunda identidad ni una entidad Party obligatoria. | V1 esencial |
| `system-localization` | Idioma y localización | Idioma de usuario y valor predeterminado de la organización; zona horaria y formatos cuando estén soportados. | V1 esencial |
| `system-appearance` | Apariencia | Selección de template/modo, preview, confirmación y preferencias visuales. Consume el motor nuevo de templates; no implementa otro motor. | V1 esencial |
| `system-notifications` | Notificaciones | Centro de notificaciones, leído/no leído, preferencias y entrega realtime según el contrato común. | V1 incluido |
| `system-activity` | Actividad y auditoría | Consulta de eventos permitidos para Owner/Admin, filtros y detalle redactado. El módulo solo lee; la escritura pertenece al Audit service. | V1 incluido |

Los IDs son propuestas de identidad lógica, no IDs ya implementados ni manifiestos aprobados. Antes de fijarlos en el schema del motor se comprobará que no colisionan con los IDs reservados de módulos oficiales y se decidirá si se conserva un namespace `system.` o el formato de IDs con guion.

### 2.3 Superficies del host que no deben convertirse en módulos

| Superficie | Tratamiento |
|---|---|
| Shell, navegación global y layout de dashboard | Host frontend. Construye navegación desde el catálogo del runtime y los permisos efectivos. |
| Dashboard/Home | Página inicial del host en v1. Puede ofrecer widgets extensibles, pero no necesita ser un módulo independiente. |
| Login, recuperación y MFA | Superficie pública del host conectada al servicio Identity/Auth. |
| Instalador y asistente de primer arranque | Flujo del host, coordinado con Bootstrap. |
| Template engine y renderer | Servicio del host; el módulo Appearance ofrece su configuración. |
| Health/readiness y diagnóstico operativo | Endpoints y servicios del host; las vistas de diagnóstico pueden vivir en Settings/Activity. |

### 2.4 Clasificación de producto según Bee Cuore V2

Este catálogo debe leerse conforme a la clasificación de cinco grupos definida en [alineación V2](../../01-architecture/v2-architecture-alignment.md) y V2-ADR-003 de Bee Cuore:

- **Grupo A — Core obligatorio compartido:** servicios internos del host descritos en 2.1 y módulos de dominio core compartidos descritos en 2.1.1 (Bee Accounts, Bee Identity y Bee Relationships). Son owners comunes y no son módulos comerciales opcionales.
- **Grupo B — Motores compartidos:** Module Runtime, Bee MCP Runtime, AI Providers Runtime, Template Runtime nuevo, repositorios, APIs y SDK. No se crean motores alternativos para Lite.
- **Grupo C — Módulos compartidos con distribución diferente:** Bee Documents, Bee Contacts, Bee Devices, Bee MCP, Bee AI Providers y otros módulos definidos por V2. Implementación y contratos comunes; distribución, perfil de capacidades, entitlement, activación y administración pueden variar por edición.
- **Grupo D — Capacidades exclusivas de Bee Cuore:** Control Plane, administración global de empresas/Tenants, Super Organization y Super Admin. No se incluyen en el catálogo Lite.
- **Grupo E — Restricciones propias de Lite:** un Tenant por instalación, sin alta de Tenants adicionales y administración local por Owner/Admin de los módulos/capacidades disponibles o contratados.

La pertenencia al Grupo C no implica inclusión gratuita ni instalación por defecto. Según V2-ADR-003, estos cinco módulos son oficiales opcionales instalables en Lite y módulos de sistema administrados por plataforma en Bee Cuore. La política de disponibilidad debe respetar la dirección V2 y las decisiones comerciales explícitas:

| Módulo | Tratamiento en Lite |
|---|---|
| Bee Documents | Módulo oficial opcional instalable en Lite; perfil funcional y entitlement propios. |
| Bee Contacts | Módulo oficial opcional instalable en Lite; perfil funcional y entitlement propios. |
| Bee Devices | Módulo oficial opcional instalable en Lite; licencia/entitlement independiente. |
| Bee MCP | Módulo oficial opcional instalable en Lite; licencia/entitlement independiente. |
| Bee AI Providers | Módulo oficial opcional instalable en Lite conforme a V2-ADR-003; entitlement propio, no concedido por MCP ni Devices. |

Las ediciones/perfiles Lite no deben convertirse en módulos con lógica de dominio duplicada. El manifiesto y el resolver de capacidades/entitlements deben expresar qué distribución y perfil están autorizados en cada edición.

Este documento define las superficies nativas de administración de Lite; no vuelve a especificar ni sustituye los módulos de negocio del Grupo C. Que un módulo no aparezca en la instalación limpia no significa que el runtime no pueda soportarlo como paquete opcional.

## 3. Auditoría de Bee Cuore `agente-dos`

### 3.1 Registro real del host

En `src/index.ts` se registran explícitamente 20 plugins:

| Plugin observado | Responsabilidad observada | Clasificación propuesta para Lite |
|---|---|---|
| `auth` | Cuentas, autenticación, sesiones, MFA e identidades externas. | Reutilizar responsabilidades; núcleo no desinstalable. |
| `organizations` | Tenant/organización, memberships, invitaciones, roles y contexto. | Reutilizar simplificando a un Tenant/organización. |
| `teams` | Equipos, miembros, asignación de aplicaciones y políticas por recurso. | Opcional; no requerido por los cuatro roles Lite. |
| `files` | Archivos privados aislados por Tenant, metadatos y almacenamiento binario. | Servicio interno del host; Bee Documents es el módulo oficial opcional que ofrece la experiencia documental y consume Files por contrato. |
| `marketplace` | Catálogo comercial, planes, compras, entitlements y provisioning. | Excluir del núcleo v1. La gestión local de módulos es distinta. |
| `platform-admin` | Administración global, Super Organization y rol Super Admin. | Excluir: Lite no tiene Super Admin ni plano multi-tenant comercial. |
| `notifications` | Notificaciones persistentes y entrega WebSocket. | Incluir en Lite con el transporte definido por Communications v1. |
| `messages` | Conversaciones directas y de equipo, historial y realtime. | Módulo funcional opcional; no es requisito de sistema. |
| `mail` | Cuentas IMAP/POP3, SMTP, sincronización y envío. | Integración opcional, no parte del arranque limpio. |
| `localization` | Preferencia de idioma y valor predeterminado de organización/equipo. | Incluir la funcionalidad básica; puede ser módulo nativo o servicio UI del host. |
| `bee-identity` | Identidades de persona/empresa (Party), separadas de cuenta y Tenant. | Módulo core compartido obligatorio según V2; Bee Contacts y Bee Accounts consumen su contrato. No requiere exponer una consola de administración de parties en la instalación limpia. |
| `bee-relationships` | Relaciones temporales entre personas y empresas. | Módulo core compartido obligatorio según V2; no equivale a membership ni autorización y no requiere una superficie de administración inicial. |
| `native-modules` | Registro y activación de módulos nativos de Bee Cuore. | No replicar como motor separado: Lite utiliza el runtime universal ya especificado. |
| `bee-organizations` | Organizaciones empresariales reales, unidades, departamentos y asignaciones. | No confundir con el Tenant de Lite; opcional para un módulo de gestión empresarial. |
| `bee-accounts` | Enlace cuenta-persona y perfil/avatar. | Módulo core compartido obligatorio según V2; utiliza Global Account y Account Identity Link, sin poseer credenciales ni parties. |
| `bee-access` | Políticas de acceso por recurso/ámbito y roles personalizados. | Reutilizar principios de evaluación; Lite v1 conserva roles fijos y permisos del núcleo/módulos. |
| `bee-personal-area` | Portal personal de una persona y sus relaciones empresariales. | Excluir del sistema base; es una superficie de producto separada. |
| `bulk-operations` | Importaciones, operaciones masivas, revisiones y jobs durables. | Capacidad opcional; el servicio durable de jobs sí pertenece al host. |
| `mcp-core` | Plugin V1 que agrupaba protocolo/tools MCP, proveedores IA, consumo y presupuestos. | No copiar como unidad V2: Bee MCP Runtime es motor compartido obligatorio; Bee MCP y Bee AI Providers son módulos oficiales opcionales instalables en Lite con entitlements independientes; Usage Governance/Billing conserva su owner común. |
| `hello` | Plugin de ejemplo del lifecycle y event bus. | Excluir de producción; mantener solo como fixture/demo de desarrollo. |

**Importante:** 20 es el número de llamadas `plugins.register(...)` observadas en ese archivo; no significa que todos sean módulos funcionales visibles ni que todos deban estar activos en Lite.

### 3.2 Hallazgos de arquitectura de la referencia

- El host importa y registra plugins mediante una lista explícita en `src/index.ts`; el `BeePluginManager` valida manifiestos, servicios y dependencias y monta en orden topológico.
- El runtime de paquetes ZIP y el registro nativo coexisten en la referencia. Lite debe conservar un único modelo lógico y un único runtime universal, como establece `module-runtime-contract.md`.
- `auth` y `organizations` forman la base de autenticación y contexto. Varios plugins declaran dependencias sobre ellos.
- `files` es consumido por otros plugins; su almacenamiento físico no debe convertirse en API pública para módulos.
- `notifications` mantiene datos persistentes, mientras que su transporte realtime observado es local al proceso. Lite debe aplicar el contrato SSE/adaptador compartido definido en Communications, no copiar WebSocket por defecto.
- `localization` es pequeño y está separado, pero su funcionalidad puede exponerse como capacidad común y una superficie nativa; no se debe duplicar el resolver de locale.
- `platform-admin` contiene conceptos incompatibles con la edición Lite (Super Organization/Super Admin).
- La referencia tiene dominios empresariales ricos (Party, relaciones, unidades, portal personal) que no son equivalentes al Tenant único de Lite. Bee Identity y Bee Relationships siguen siendo módulos core compartidos; las estructuras empresariales avanzadas de Bee Organizations pueden distribuirse como módulo opcional.
- La referencia incluye navegación y ajustes en el host Angular; no todo elemento del menú corresponde a un plugin backend independiente.

### 3.3 Ambigüedad detectada en los identificadores runtime

`src/index.ts` registra `native-modules` y `bulk-operations`, pero el conjunto `CORE_RUNTIME_PLUGIN_IDS` de `src/core/plugin-package.ts` no contiene esos dos IDs. El conjunto incluye otros plugins host, entre ellos `hello`, `marketplace` y `platform-admin`.

No se declara que sea un bug: el conjunto puede representar dependencias reservadas de paquetes ZIP y no el inventario completo de plugins registrados. Para Lite debe existir una única definición explícita y comprobable de:
- módulos nativos del producto;
- servicios del host que no son módulos;
- IDs reservados que un ZIP no puede reclamar;
- módulos opcionales distribuibles como paquetes.

Esta distinción debe probarse con el validador del manifiesto y el instalador; no basta con mantener dos listas manuales sin una regla de consistencia.

## 4. Catálogo funcional de instalación limpia

### 4.1 Incluido y disponible tras el primer arranque

La instalación limpia de Lite debe dejar disponibles estas capacidades de producto:

1. Acceso mediante el Owner inicial y su configuración de MFA.
2. Organización única inicial, vinculada al Tenant.
3. Gestión de usuarios y memberships.
4. Roles fijos Owner, Admin, Member y Guest.
5. Configuración de seguridad y sesiones.
6. Gestión local de módulos instalables, sin Marketplace obligatorio.
7. Perfil de usuario.
8. Configuración de idioma y preferencias de localización.
9. Selección de apariencia/template mediante el motor nuevo.
10. Servicio Files para los módulos que lo requieran.
11. Notificaciones básicas y su centro, con entrega compatible con el contrato realtime.
12. Consulta de actividad/auditoría para los actores autorizados.
13. Dashboard y navegación del host.

La disponibilidad no significa que todas las funciones tengan que ser una pantalla separada. Por ejemplo, Security puede ser una sección de Settings y Appearance otra sección del mismo espacio.

### 4.2 No incluido por defecto

No se instalarán ni activarán como parte obligatoria del sistema base:

- Marketplace comercial, planes, suscripciones y compras.
- Administración de plataforma/Super Admin.
- Mensajería de equipo o chat.
- Cliente de correo IMAP/POP3/SMTP.
- Equipos y políticas avanzadas por recurso.
- Modelo completo de identidades Party, relaciones y organizaciones empresariales.
- Portal personal externo.
- IA/MCP, proveedores, costes y presupuestos.
- Importaciones masivas.
- Plugin de ejemplo `hello`.

Estas funcionalidades pueden distribuirse como módulos opcionales si se aprueban sus requisitos, dependencias y permisos. La exclusión de la instalación limpia no impide que el motor universal las soporte.

## 5. Responsabilidades, permisos y dependencias

### 5.1 Matriz de propiedad

| Dominio funcional | Autoridad de datos/operación | Módulo/superficie |
|---|---|---|
| Cuenta y perfil global | Bee Accounts (core compartido) | Security y Profile consumen sus APIs. |
| Credenciales, login, sesión, MFA y recuperación | Bee Authentication / Session Authority | Security y Profile consumen sus APIs. |
| Party de persona/empresa | Bee Identity (core compartido) | Owner de identidad de negocio; no se fusiona con Global Account. |
| Relaciones entre parties | Bee Relationships (core compartido) | Relaciones de negocio; nunca grants de acceso. |
| Tenant, organización y membership | Tenant service del host | Organization y Users. |
| Roles y permisos efectivos | Authorization engine del host | Access. |
| Auditoría | Audit service del host | Activity es lector autorizado. |
| Catálogo y lifecycle de módulos | Universal module runtime | Module Management. |
| Configuración general | Settings service del host; cada dominio valida sus propios campos | Settings como superficie agregadora. |
| Archivos | Files service y binary adapter | Capability `files.storage.v1`; no se expone el adaptador. |
| Eventos/realtime | Communications service | Notifications consume eventos y transporte. |
| Preferencias de idioma | Localization service | Localization. |
| Templates y apariencia | Template engine | Appearance. |
| Perfil personal | Identity y cuenta; archivos mediante Files | Profile. |
| Dashboard y navegación | Host frontend/runtime | Shell y Home. |

### 5.2 Dependencias funcionales propuestas

Las dependencias son conceptuales; el manifiesto definitivo se cerrará al ratificar IDs y capabilities.

- Organization requiere Identity/Auth y Tenant context.
- Users requiere Identity/Auth, Tenant membership y Authorization.
- Access requiere Users, Tenant context y Authorization; no puede conceder privilegios protegidos al Owner ni modificar el catálogo reservado del núcleo.
- Module Management requiere Identity/Auth, Authorization, Audit y Universal module runtime.
- Settings requiere identidad/organización y el servicio de configuración; los cambios específicos se delegan al propietario del dominio.
- Security requiere Identity/Auth, Audit y Settings.
- Profile requiere Identity/Auth y, si permite avatar, Files.
- Localization requiere Identity/Auth, Tenant context y Localization service.
- Appearance requiere Identity/Auth, Settings y Template engine.
- Notifications requiere Identity/Auth, Tenant context, Audit para operaciones sensibles y Communications realtime.
- Activity requiere Audit service y Authorization; nunca recibe capacidad de modificar o borrar eventos.

### 5.3 Grafo de inicialización orientativo

```mermaid
flowchart TD
  A[Validar entorno y conectar almacenamiento] --> B[Bootstrap coordinado]
  B --> C[Identity y Owner inicial]
  C --> D[Tenant y organización única]
  D --> E[Authorization y roles]
  E --> F[Audit y Settings]
  F --> G[Universal Module Runtime]
  G --> H[Registrar módulos nativos explícitos]
  H --> I[Resolver dependencias y montar módulos]
  I --> J[Template y Localization]
  J --> K[Construir navegación y Dashboard]
  K --> L[Readiness de instalación]
```

El orden real deberá respetar el contrato de bootstrap ya documentado. Este gráfico no introduce un segundo bootstrap ni autoriza a cada módulo a crear su propio Owner/Tenant.

## 6. Reglas de seguridad y lifecycle

1. Los módulos de sistema se declaran en una allowlist explícita y versionada del host.
2. Un ZIP no puede registrar, reemplazar, ocultar ni reclamar el ID de un módulo de sistema.
3. Los módulos de sistema usan el mismo descriptor lógico, validación de dependencias, permisos y observabilidad que el resto.
4. La política de producto determina cuáles son críticos para readiness. La caída de un módulo no crítico degrada su superficie sin impedir el arranque de módulos independientes.
5. Un módulo crítico no puede desactivarse desde la UI si deja al host sin autenticación, autorización, organización, gestión de módulos o configuración de seguridad.
6. La actualización de módulos de sistema forma parte de una release del producto y se coordina con migraciones del core; no se actualiza como un ZIP arbitrario.
7. Los módulos opcionales mantienen aislamiento Tenant, namespace de permisos, dependencias declaradas y acceso únicamente a capabilities concedidas.
8. Las operaciones de instalación, actualización, activación, desactivación y cambios de seguridad se auditan.
9. La navegación se construye a partir del catálogo registrado y el estado efectivo del módulo. Ocultar un enlace nunca sustituye a la autorización de API.
10. Los módulos no reciben tokens bearer, secretos, acceso genérico a DB, filesystem, variables de entorno ni objetos internos del host.

## 7. Decisiones propuestas para v1

| Decisión | Propuesta | Estado |
|---|---|---|
| Catálogo base | Los 11 módulos/superficies de la sección 2.2. | Propuesta pendiente de ratificación. |
| Shell/Dashboard | Host, no módulo instalable. | Recomendación. |
| Auth, Tenant, Authorization y Audit | Servicios críticos del host; sus superficies UI son módulos/superficies nativas. | Recomendación alineada con contratos existentes. |
| Files | Servicio de plataforma incluido; consumidores acceden por capability. | Alineado con Installation/Operations. |
| Marketplace | Fuera de Lite v1. | Propuesta. |
| Super Admin / platform-admin | Fuera de Lite. | Decisión ya establecida por el modelo de roles Lite. |
| Roles personalizados y políticas avanzadas por recurso | Fuera de v1; roles fijos y permisos de módulos. | Alineado con alcance Lite. |
| Teams, Messages, Mail, AI/MCP, Bulk Operations | Opcionales, no instalados por defecto. | Propuesta. |
| IDs definitivos y versiones | No fijarlos hasta revisar reservas, manifests y compatibilidad. | Pendiente. |
| Visibilidad de Activity y Notifications por rol | Owner/Admin para auditoría; notificaciones personales según usuario y permiso. | Propuesta; revisar matriz de permisos. |

## 8. Decisiones pendientes antes de cerrar catálogo

1. Confirmar si Activity/audit viewer entra en v1 o si basta con auditoría técnica/logs inicialmente.
2. Confirmar si Notifications tiene UI funcional en v1 o si el primer alcance solo necesita eventos y notificaciones operativas.
3. Definir qué campos mínimos tendrá Organization y si el perfil público de organización entra en Lite.
4. Definir el flujo de invitación/alta de usuarios y si el correo es requisito de la instalación.
5. Definir si Profile permite avatar desde v1 o solo datos básicos.
6. Confirmar los idiomas iniciales y política de idioma/zona horaria.
7. Definir qué ajustes generales son globales de instalación y cuáles pertenecen a Organization o a módulos.
8. Ratificar IDs, criticidad, estado de activación y compatibilidad de cada módulo de sistema.
9. Confirmar que Module Management cubre instalación local/ZIP y actualizaciones, sin incluir catálogo remoto comercial.
10. Completar inventario de pantallas/API de Lite antes de congelar el menú de navegación.

## 9. Criterios de aceptación documental y de implementación

- Existe una lista única y explícita de módulos nativos del producto.
- La lista no se confunde con los servicios internos del host ni con el conjunto de IDs reservados para paquetes.
- Una instalación limpia presenta las superficies esenciales acordadas sin depender de Marketplace o ZIP de terceros.
- No se puede instalar un ZIP que suplante un módulo de sistema.
- Cada módulo tiene propietario de datos, permisos, dependencias, criticidad y política de lifecycle.
- El Owner puede administrar usuarios, roles fijos, seguridad y módulos sin disponer de un rol Super Admin.
- La desactivación de un módulo opcional no bloquea el shell ni módulos independientes.
- Las pantallas de configuración no duplican la autoridad de los servicios del host.
- Las APIs comprueban permisos efectivos independientemente de la navegación.
- Las pruebas cubren instalación limpia, dependencias ausentes/cíclicas, fallo de módulo crítico/no crítico, suplantación de IDs, aislamiento Tenant y revocación de permisos.

No se ejecutaron pruebas ni se modificó código de Bee Cuore durante esta auditoría. Los criterios anteriores son requisitos para la futura implementación de Lite.

## 10. Evidencias de la auditoría

Repositorio de referencia: `alexandre-aparicio/bee-cuore`, rama `agente-dos` (evidencia histórica V1; solo lectura).

| Archivo | SHA del blob | Uso en la auditoría |
|---|---|---|
| `src/index.ts` | `d634f698bd801886b61512dc670024b2fd55cbbf` | Imports y registro explícito de los 20 plugins; orden de montaje. |
| `src/core/plugin-package.ts` | `58f3b68afef3708c6b4848aa118d7f609242bd83` | IDs reservados de runtime y validación de dependencias de paquetes. |
| `src/core/plugin-manager.ts` | `202cc6fa97de58cf6396a79bd86d3b829869fcd6` | Validación de servicios, dependencias y orden topológico. |
| `src/core/audit-log.ts` | `2a8dcc3b02fee56600d9ab9d9e1e5f5fa8bded51` | Servicio de auditoría append-only y outbox. |
| `src/plugins/auth/auth.plugin.ts` | `6ca47df7d351b31461d522c183557e151a5df3ab` | Cuentas, autenticación, sesiones, MFA e identidades externas. |
| `src/plugins/organizations/organizations.plugin.ts` | `1e21d130d95b364c6d61f66cfbfd0dd718ec11d2` | Tenant/organización, memberships, invitaciones y contexto. |
| `src/plugins/teams/teams.plugin.ts` | `48a1a0a9487d0d6f56d66f895ef3eefb2c9db510` | Equipos y políticas por recurso. |
| `src/plugins/files/files.plugin.ts` | `7394ef1c987535f2da6f522751704ddbfec95b5d` | Archivos privados y cuotas. |
| `src/plugins/marketplace/marketplace.plugin.ts` | `af9cccead28e79817c0dd216970706a077cc8b3e` | Catálogo comercial, planes, entitlements y provisioning. |
| `src/plugins/platform-admin/platform-admin.plugin.ts` | `ebf2413b71a1d8b56e720f7ef9c7a65c2c236b1d` | Administración de plataforma y Super Admin. |
| `src/plugins/notifications/notifications.plugin.ts` | `197430eb3f1a0ae5af54bd4c37d74321cf696357` | Notificaciones persistentes y WebSocket. |
| `src/plugins/messages/messages.plugin.ts` | `0bbdf25610ec700cf440876bad4710a084037d0e` | Mensajería interna. |
| `src/plugins/mail/mail.plugin.ts` | `b1568c5b0baaddf92dd2b5cb271c1bd861a5d49a` | Cuentas de correo y sincronización. |
| `src/plugins/localization/localization.plugin.ts` | `c92e04e4ecb2c0bc2b6deb7a82e7577f7a7fa50f` | Preferencias de idioma. |
| `src/plugins/bee-identity/bee-identity.plugin.ts` | `51ce0b32d532a2c6faedba3db88e80ada90e71af` | Modelo Party persona/empresa. |
| `src/plugins/bee-relationships/bee-relationships.plugin.ts` | `fee73779e25f247fccc2b6571cc301621a690ea0` | Relaciones persona/empresa. |
| `src/plugins/native-modules/native-modules.plugin.ts` | `c2f86ee63ea3a9b444cc1afbcb6ad3ae9d417f90` | Registro/lifecycle de módulos nativos de referencia. |
| `src/plugins/bee-organizations/bee-organizations.plugin.ts` | `772b351bd05eb70c006ba6e14bd50779231fdb9c` | Estructura empresarial, unidades y membresías. |
| `src/plugins/bee-accounts/bee-accounts.plugin.ts` | `e8dd7310f2f36adf6c79a9a63c199d684c7630c3` | Enlace cuenta-persona y perfil. |
| `src/plugins/bee-access/bee-access.plugin.ts` | `815af651ff4525dfa36d6be8a5db893f30d18de6` | Políticas de acceso y roles avanzados. |
| `src/plugins/bee-personal-area/bee-personal-area.plugin.ts` | `7012f89d2da2ba43b3013dbd6d75daf3a7c941d4` | Portal personal externo. |
| `src/plugins/bulk-operations/bulk-operations.plugin.ts` | `e68781ddd36ea2ad438d506e1843a4ee41a73f4c` | Importaciones y operaciones masivas. |
| `src/plugins/mcp-core/mcp-core.plugin.ts` | `1be282b33266dbd4f7fc3c45eba5f9c8bc32f622` | IA, proveedores y herramientas MCP. |
| `src/plugins/hello.plugin.ts` | `034cfb06f5ca9f6fd587ad50e6556f61b96410ac` | Plugin de ejemplo. |
| `apps/web/src/app/core/navigation/bee-core-navigation.service.ts` | `a52ded510bcbc43d9aecc0d59c006ca39e7a4fa1` | Rutas, navegación, ajustes y filtrado por rol. |
| `apps/web/src/app/app.component.ts` | `0aa9e0cb70d60ffeedd36c709868ddbb54f4e9c4` | Integración del shell, navegación, perfil y templates. |

La auditoría es estática y se limita a los archivos enumerados. No demuestra que todos los flujos funcionen en producción ni que sus pruebas se hayan ejecutado.

## 11. Autoridad V2 y límites del catálogo Lite

Este documento clasifica superficies administrativas nativas de Lite; no sustituye el catálogo de módulos comerciales compartidos ni las authorities del core.

- [V2-ADR-001 — Core compartido Lite/Bee Cuore](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/shared-core-lite-premium.md).
- [V2-ADR-002 — Capabilities, entitlements y licensing](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/capabilities-entitlements-and-licensing.md).
- [V2-ADR-003 — Distribución de módulos de sistema](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/module-distribution-and-system-modules.md).
- [Alineación V2 Lite](../../01-architecture/v2-architecture-alignment.md).
- [Ecosistema universal de módulos](../../01-architecture/module-ecosystem.md).
- [Contrato universal Query + MCP](../../01-architecture/universal-query-and-mcp-runtime-contract.md).

Reglas obligatorias:
1. Los servicios internos del host no son módulos desinstalables.
2. Las superficies nativas de administración Lite no se confunden con los cinco módulos oficiales del Grupo C.
3. Los cinco módulos del Grupo C se distribuyen como opcionales instalables en Lite y como módulos de sistema en Bee Cuore; su código y contratos son comunes.
4. Distribution, installation, entitlement, activation/readiness y authorization son dimensiones separadas.
5. Los entitlements de Bee MCP, Bee Devices y Bee AI Providers son independientes.
6. Bee Documents/Contacts pueden aplicar perfiles funcionales Lite sin duplicar implementación.
7. Query Runtime, Bee MCP Runtime, Module Runtime, Template Runtime, Bee Access y Session Authority son servicios/contratos compartidos; no se crean versiones locales.
8. Una instalación Lite tiene un Tenant y varias localizaciones; la navegación/administración local nunca introduce un Control Plane.

**Estado:** alineación documental con V2 aplicada; IDs finales, permisos/grants, dependencias, readiness y conformidad de implementación siguen pendientes.
