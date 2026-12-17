# Usuarios, roles y permisos en Bee Cuore Lite

- **Rama:** `main` (documentación consolidada).
- **Referencia de contratos:** Bee Cuore V2 — Bee Access, Membership Authority, Execution Context y Resource Authorization. Lite mantiene authorities y runtime propios.
- **Estado:** membership y roles básicos implementados parcialmente; autorización universal y conformidad runtime pendientes. Ver [FIX Lite](fix-lite-parity.md).

## 1. Objetivo

Definir un modelo de roles para una instalación Lite, alineado por contrato con Bee Cuore pero implementado en el runtime independiente de Lite. Lite no importa Bee Access ni Resource Authorization de Cuore.

## 2. Organización y usuarios

Una instalación Lite tiene exactamente un Tenant operativo, que es su única organización conceptual; no existe entidad Organization/CustomerCompany separada. Puede contener varias cuentas locales, cada una con una membership en el Tenant. Locations físicas están pendientes de aprobación.

El contexto Tenant se fija por instalación y se valida en backend mediante `SessionAuthority` y `MembershipAuthority`. No existe selector de Tenant. No hay `locationId` en el runtime Lite hasta aprobar el modelo Location. Véase [Modelo Tenant](tenant-model.md).

## 3. Roles iniciales

El catálogo implementado de Lite contempla cinco roles predefinidos:

| Rol | Responsabilidad |
|---|---|
| Owner | Propietario del Tenant único y máxima autoridad local. |
| Admin | Administra usuarios, configuración y módulos dentro de los límites establecidos para Lite. |
| Manager | Gestiona miembros no administrativos y opera las capacidades que se le autoricen. |
| Member | Utiliza la aplicación y los módulos para los que tenga permisos. |
| Guest | Acceso restringido a las funcionalidades que se le permitan expresamente. |

Lite no expone `Super Admin` ni roles personalizados asignables. `Manager` sí existe y puede asignarse desde la API. `Custom` permanece sin asignación hasta disponer de catálogo y policy engine.

La limitación de `Custom` afecta al catálogo administrable; el policy engine universal equivalente sigue pendiente de implementación.

## 4. Distinción entre Owner y Super Admin

Estos roles no son equivalentes.

- **Owner** es el propietario del Tenant único de una instalación Lite. Tiene autoridad sobre el Tenant y sus memberships, dentro de los límites de la edición.
- **Super Admin** es una identidad privilegiada de la plataforma Bee Cuore, utilizada para operar y administrar la plataforma multi-tenant. No forma parte del modelo de roles de Lite.

La cuenta inicial creada durante la instalación Lite recibe el rol `Owner`, no una identidad de Super Admin.

## 5. Responsabilidades y restricciones

### Owner

- Se establece durante la instalación inicial.
- Es la máxima autoridad de la organización.
- Puede administrar usuarios, configuración y módulos.
- La transferencia de propiedad no está implementada; requiere flujo explícito y auditable.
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

Lite implementa comprobaciones básicas de rol en `MembershipAuthority`. El modelo de Bee Cuore V2 es referencia de contrato; el pipeline universal de autorización aún no está implementado en Lite.

- **`AccountAuthority`:** identifica la cuenta local y su estado.
- **`CredentialAuthority`:** verifica credenciales y cambia contraseña.
- **`SessionAuthority`:** autentica el contexto y revoca sesiones.
- **`MembershipAuthority`:** crea y resuelve membership, roles básicos y estados.
- **Bee Access/Resource Authorization equivalentes:** pendientes; los checks actuales de Owner/Admin no sustituyen un policy engine ni ACL por recurso.
- **Entitlements:** no implementados como pipeline universal Lite; no son permisos ni ACL.

Cuando se incorpore Module Runtime, los módulos no deberán leer colecciones privadas de memberships ni decidir autorización por el mero nombre del rol.

## 6. Modelo de permisos

El motor debe trabajar con permisos explícitos.

- El objetivo futuro es un catálogo de permisos y policies versionado, con permisos por módulo y evaluación server-side. El runtime actual aún no dispone de ese catálogo universal; las rutas implementadas aplican checks explícitos de rol y membership. La interfaz nunca sustituirá la autorización del servidor.

La reducción del catálogo de roles no debe impedir que los módulos declaren permisos nuevos ni que el motor los evalúe.

Los permisos sensibles de administración —por ejemplo, gestión de memberships, administración de módulos o cambios de propiedad— deben quedar protegidos por políticas del núcleo y no deben poder concederse libremente mediante permisos de módulos. Las excepciones del Owner se expresan como política explícita y auditable; no como bypass implícito del motor.

## 7. Compatibilidad con Bee Cuore

En Bee Cuore V2, los roles de Tenant incluyen Owner, Admin, Manager, Member, Guest y Custom; Super Admin pertenece a Platform Identity y no es un rol Tenant. La implementación de Lite replica las reglas básicas compatibles, sin importar el core.

Lite no necesita exponer todas esas opciones en su experiencia inicial.

La implementación Lite debe mantener las reglas de asignación compatibles con Bee Cuore mediante su propia autoridad. Owner puede gestionar roles no-Owner; Admin solo puede gestionar Manager/Member/Guest. `Custom` no se asigna hasta implementar su registro y políticas.

La migración Lite → Cuore requiere proceso explícito para cuentas, credenciales y memberships. No debe asignar automáticamente PlatformMembership ni un rol de plataforma al Owner Lite.

## 8. Seguridad e integridad

- La autorización se valida en backend.
- Los permisos básicos actuales se resuelven a partir de cuenta local, sesión, membership activa y contexto de ejecución validado.
- No se confía en el rol enviado por el cliente.
- El Owner está protegido frente a operaciones que puedan dejar la organización sin propietario.
- Los módulos no pueden concederse a sí mismos permisos administrativos.
- La instalación debe registrar los cambios relevantes de usuarios, roles y permisos.
- Las sesiones se revalidan contra cuenta y membership en cada resolución. Revocation Coordinator, eventos durables y caché universal de autorización siguen pendientes.

## 9. Estado y cuestiones abiertas

La implementación básica de roles existe, pero no se considera cerrada: faltan invitaciones/alta de miembros, matriz completa de permisos, policy engine, ACL, auditoría durable y verificación de runtime.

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

**Estado:** roles básicos alineados parcialmente con Cuore. Bee Access equivalente, catálogo de grants, schemas, policies y conformidad runtime siguen pendientes.
