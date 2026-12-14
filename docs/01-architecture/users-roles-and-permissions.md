# Usuarios, roles y permisos en Bee Cuore Lite

- **Rama:** `main` (documentación consolidada).
- **Autoridad compartida:** Bee Cuore V2 — Bee Access, Membership Authority, Execution Context y Resource Authorization.
- **Estado:** perfil Lite documentado; implementación y conformidad runtime no acreditadas.

## 1. Objetivo

Definir un modelo inicial de autorización sencillo para una instalación Lite, sin crear un sistema de permisos independiente del utilizado por Bee Cuore.

Lite reduce el catálogo de roles visibles y administrables, pero conserva la compatibilidad técnica con el modelo de permisos y con los permisos declarados por los módulos.

## 2. Organización y usuarios

Una instalación Lite tiene exactamente un Tenant operativo, una organización vinculada y puede gestionar varias localizaciones dentro del Tenant. Puede contener múltiples Global Accounts, cada una con una TenantMembership que determina su pertenencia y rol.

El contexto Tenant se fija por instalación y se valida en backend mediante Session Authority y Membership Authority. No existe selector de Tenant en Lite. `locationId` es un scope adicional cuando un dominio lo requiere; no sustituye `tenantId`. Véase [Modelo Tenant y localizaciones](tenant-model.md).

## 3. Roles iniciales

El catálogo de Lite se limita inicialmente a cuatro roles predefinidos:

| Rol | Responsabilidad |
|---|---|
| Owner | Propietario de la instalación y máxima autoridad de la organización. |
| Admin | Administra usuarios, configuración y módulos dentro de los límites establecidos para Lite. |
| Member | Utiliza la aplicación y los módulos para los que tenga permisos. |
| Guest | Acceso restringido a las funcionalidades que se le permitan expresamente. |

Lite no expone inicialmente los roles `Super Admin`, `Manager` ni los roles personalizados de Bee Cuore.

Esta reducción afecta al catálogo de roles del producto y a las opciones de administración. No implica eliminar del motor común la capacidad de interpretar permisos ni crear un motor de autorización alternativo.

## 4. Distinción entre Owner y Super Admin

Estos roles no son equivalentes.

- **Owner** es el propietario de la única organización de una instalación Lite. Tiene autoridad sobre esa organización, sus usuarios y su configuración, dentro de los límites de la edición.
- **Super Admin** es una identidad privilegiada de la plataforma Bee Cuore, utilizada para operar y administrar la plataforma multi-tenant. No forma parte del modelo de roles de Lite.

La cuenta inicial creada durante la instalación Lite recibe el rol `Owner`, no una identidad de Super Admin.

## 5. Responsabilidades y restricciones

### Owner

- Se establece durante la instalación inicial.
- Es la máxima autoridad de la organización.
- Puede administrar usuarios, configuración y módulos.
- Puede transferir la propiedad a otro usuario.
- La instalación debe conservar siempre al menos un Owner activo.
- No puede eliminarse a sí mismo si es el último Owner.

### Admin

- Puede gestionar usuarios e invitaciones.
- Puede administrar la configuración organizativa.
- Puede instalar, actualizar, habilitar y administrar módulos, según las políticas de la instalación.
- No puede transferir la propiedad.
- No puede eliminar ni degradar al Owner de forma que la organización quede sin propietario.

### Member

- Puede utilizar las áreas de la aplicación a las que tenga acceso.
- Puede utilizar las funciones de módulos autorizadas.
- No administra usuarios, configuración global ni instalación de módulos.

### Guest

- Tiene acceso restringido.
- Solo puede utilizar las funcionalidades que se le hayan concedido expresamente.
- No dispone de permisos administrativos.

Los detalles de cada permiso deben definirse mediante claves estables, no mediante comprobaciones dispersas del nombre del rol.

## 5.1 Autoridades y ownership

Lite utiliza el mismo modelo de autorización de Bee Cuore V2. La distribución de una interfaz más sencilla no crea un motor alternativo.

- **Global Account / Bee Accounts:** identifica la cuenta y su estado global.
- **Bee Authentication / Session Authority:** autentica y mantiene la sesión.
- **Membership Authority:** crea, suspende, reactiva y revoca TenantMembership.
- **Bee Access / Tenant Authorization Authority:** publica el catálogo de permisos, compone grants por rol y administra las políticas de alcance permitidas.
- **Resource Authorization Authority + owner del recurso:** evalúan ACL, ownership, estado y relación con el objeto concreto.
- **Entitlements:** determinan disponibilidad comercial/operativa; no son permisos ni ACL.

Los módulos no leen colecciones privadas de memberships o políticas, no calculan un segundo catálogo de permisos y no deciden autorización por el mero nombre del rol.

## 6. Modelo de permisos

El motor debe trabajar con permisos explícitos.

- El núcleo define el catálogo de permisos propios.
- Cada módulo puede declarar sus propios permisos.
- Los roles Lite reciben grants predeterminados controlados y versionados desde el catálogo común de permisos.
- Las APIs verifican permisos en el servidor mediante el contexto tipado y la autoridad correspondiente.
- La interfaz puede ocultar acciones no disponibles, pero nunca sustituye la autorización del servidor.

La reducción del catálogo de roles no debe impedir que los módulos declaren permisos nuevos ni que el motor los evalúe.

Los permisos sensibles de administración —por ejemplo, gestión de memberships, administración de módulos o cambios de propiedad— deben quedar protegidos por políticas del núcleo y no deben poder concederse libremente mediante permisos de módulos. Las excepciones del Owner se expresan como política explícita y auditable; no como bypass implícito del motor.

## 7. Compatibilidad con Bee Cuore

En la rama de referencia `agente-dos`, Bee Cuore dispone de los roles `super_admin`, `owner`, `admin`, `manager`, `member`, `guest` y `custom`. También dispone de políticas de permisos personalizados y restricciones de permisos.

Lite no necesita exponer todas esas opciones en su experiencia inicial.

La implementación debe reutilizar Bee Access y el motor común de Tenant Authorization, y definir un perfil de roles Lite que limite qué roles pueden asignarse en esa edición. Lite expone inicialmente Owner, Admin, Member y Guest; no habilita la administración de custom roles en el perfil inicial. Esta restricción de producto no crea otro motor ni impide que el catálogo común evalúe permisos declarados por módulos.

La evolución Lite → Bee Cuore conserva la Global Account y mapea la TenantMembership/roles mediante un procedimiento explícito. No se debe asignar automáticamente PlatformMembership ni un rol de plataforma a un Owner de Lite.

## 8. Seguridad e integridad

- La autorización se valida en backend.
- Los permisos se resuelven a partir de Global Account, Session Authority, TenantMembership activa y el contexto de ejecución validado.
- No se confía en el rol enviado por el cliente.
- El Owner está protegido frente a operaciones que puedan dejar la organización sin propietario.
- Los módulos no pueden concederse a sí mismos permisos administrativos.
- La instalación debe registrar los cambios relevantes de usuarios, roles y permisos.
- Las sesiones/contextos y cachés de autorización deben quedar invalidados o reevaluados mediante Revocation Coordinator y eventos durables cuando cambien cuenta, membership, Tenant, permisos o ACL.

## 9. Estado y cuestiones abiertas

La definición de cuatro roles es el modelo inicial de producto para Lite. Antes de considerarlo implementado deben verificarse el flujo de instalación, la creación del Owner, las invitaciones, la asignación de roles, las comprobaciones de permisos y la protección del último Owner.

Queda por concretar:

- matriz exacta de permisos por rol;
- si se permitirán excepciones de permisos por usuario;
- tratamiento de permisos de módulos y concesiones predeterminadas;
- reglas transaccionales de transferencia de propiedad;
- recuperación de una instalación cuyo Owner haya perdido acceso;
- mapeo de roles al evolucionar a Bee Cuore.

## 10. Alineación normativa V2

- [Bee Access acceptance](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/02-modules/bee-access-acceptance.md): catálogo, roles protegidos, policies y Tenant Authorization.
- [Bee Authentication & Session Authority](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/02-modules/bee-authentication-session-authority-acceptance.md): cuenta autenticada, sesión y MFA.
- [V2 — Execution Context y seguridad universal](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/execution-context-and-universal-security-enforcement.md): contexto tipado, tenant/location scope y revalidación asíncrona.
- [Modelo Tenant Lite](tenant-model.md).
- [Identidad y cuentas Lite](identity-and-accounts.md).
- [Contrato universal Query + MCP Lite](universal-query-and-mcp-runtime-contract.md).

**Regla de alcance:** una TenantMembership activa es necesaria, pero no suficiente, para acceder a un recurso. La autorización efectiva compone grants, policies, ACL, estado del recurso, entitlement y contexto según corresponda. Ninguna relación de negocio, rol visible, localización o referencia opaca concede acceso por sí sola.

**Estado:** adopción documental del modelo Bee Access V2; matriz exacta de grants Lite, schemas, policies y conformidad runtime pendientes.
