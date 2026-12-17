# Identidad, cuentas y autenticación en Bee Cuore Lite

## 1. Estado y alcance

- **Rama:** `main` (especificación consolidada).
- **Estado:** perfil Lite alineado documentalmente con los contratos compartidos V2; implementación y conformidad runtime no acreditadas.
- **Autoridad arquitectónica compartida:** `alexandre-aparicio/bee-cuore`, rama `v2`.
- **Referencia de implementación histórica:** `agente-dos` (V1, solo lectura).
- **Dependencias:** bootstrap de instalación, Tenant/organización, memberships, roles y autorización.

Esta funcionalidad define cómo una persona obtiene una cuenta, demuestra su identidad ante una instalación Lite, mantiene una sesión y recupera el acceso. No define la administración de la organización ni sustituye el modelo de memberships.

## 2. Decisiones de producto

### Alineación obligatoria con Bee Cuore V2

La expresión «cuentas locales a la instalación» describe el límite de despliegue autogestionado de Lite; no autoriza a crear un motor de autenticación, sesión, MFA, revocación o federación distinto del core compartido.

Lite debe adoptar los contratos comunes de Identity/Global Account, Session Authority, Credential Lifecycle y revocación de V2, con un perfil operativo que no requiera un servicio SaaS global ni permita seleccionar otros Tenants. La cuenta Lite utiliza el mismo contrato Global Account de Bee Cuore V2. El despliegue Lite no requiere un directorio SaaS global ni implica que una cuenta de una instalación pueda iniciar sesión en otra. Lite no habilita memberships en otros Tenants. No se crea un segundo modelo de cuenta ni un motor de autenticación local alternativo.

### 2.1 Global Account en el perfil Lite

Lite utiliza el mismo concepto y contrato de Global Account que Bee Cuore V2. «Global» distingue la cuenta de sus memberships y de las identidades de persona que cada Tenant mantiene; no significa que Lite dependa de un servicio central SaaS ni que varias instalaciones Lite compartan automáticamente un directorio.

- Bee Accounts es owner del perfil global y del vínculo Account-to-Tenant-Person.
- Bee Authentication es owner de credenciales, autenticación, MFA y sesiones.
- Bee Identity es owner de las parties; Membership Authority es owner de la pertenencia al Tenant.
- Una cuenta debe tener una TenantMembership activa para acceder al Tenant único.
- Lite no habilita cambio a otros Tenants ni memberships cross-installation.
- Una identidad federada se vincula mediante el Federated Identity Broker a una cuenta existente con verificación explícita. No crea una cuenta por coincidencia de email ni concede membership automáticamente.

### 2.2 Cuenta inicial Owner

Durante la primera instalación se crea una única cuenta inicial con rol **Owner**.

Configuración propuesta:

- `OWNER_USERNAME`: nombre de usuario usado como identificador de inicio de sesión.
- `OWNER_PASSWORD`: contraseña inicial.
- El nombre visible del Owner será un dato de perfil separado y no debe confundirse con el identificador de autenticación. El correo, si se solicita, será un dato de contacto y no sustituirá al username como identificador de acceso.

El contrato V2 admite `email` y `username` como login identifiers iniciales bajo Credential Authority. Lite utiliza `OWNER_USERNAME` como identificador inicial de tipo `username`, normalizado y único dentro del namespace de Account Authority de esa instalación. La unicidad no se define por Tenant y no permite compartir cuentas entre instalaciones. Bee Authentication aplica el mismo verificador, anti-enumeración, recuperación y auditoría que Bee Cuore.

La cuenta inicial se crea mediante el contrato común de Global Account + Credential Authority y recibe una TenantMembership activa con rol `owner` en el Tenant real de la instalación. Este Owner de cliente no es Super Admin. Lite no crea PlatformMembership, Super Organization ni un tenant técnico `default` para alojar al Owner.

### 2.3 Bootstrap de una sola ejecución lógica

El bootstrap debe ser idempotente y seguro frente a reinicios:

- Si la cuenta inicial no existe y el almacenamiento está vacío, se crea.
- Si ya existe, no se vuelve a crear ni se reemplaza su contraseña por el valor actual del entorno.
- Cambiar `OWNER_PASSWORD` después del primer bootstrap no debe cambiar la contraseña persistida.
- El arranque normal no debe reactivar silenciosamente una cuenta deshabilitada ni alterar su correo.
- Una instalación parcialmente inicializada debe poder reintentarse sin duplicar usuario, Tenant, organización o membership.
- Si hay una configuración incompleta o contradictoria, el proceso debe fallar de forma explícita y segura, no crear una segunda identidad.

El mecanismo debe registrar un estado de bootstrap durable, o demostrar mediante restricciones e invariantes de datos que el proceso puede reanudarse sin duplicaciones. La implementación elegirá el mecanismo tras revisar las transacciones y capacidades del almacenamiento utilizado.

### 2.4 Alta de usuarios posteriores

El Owner podrá crear usuarios adicionales y asignarles uno de los roles disponibles en Lite: `Admin`, `Member` o `Guest`. El propio Owner se mantiene como propietario protegido.

El alta podrá evolucionar hacia invitaciones por correo. El flujo debe evitar cuentas huérfanas y asegurar que la aceptación de una invitación crea la cuenta y la membership de forma consistente.

No se habilitará el registro público libre por defecto. Cualquier alta pública o auto-registro requerirá una decisión explícita de producto y controles antiabuso.

## 3. Modelo conceptual

### Global Account

Cuenta autenticable, separada de credenciales y memberships:

- Account ID interno estable, con referencia externa opaca cuando se exponga;
- estado global enabled/disabled;
- identificadores de login admitidos por Credential Authority (email y, si V2 ratifica la extensión Lite, username);
- metadatos de perfil global propiedad de Bee Accounts;
- fechas de creación y actualización y provenance.

La cuenta no contiene el rol del Tenant, la party de negocio ni secretos de autenticación. El password hash, MFA secrets y refresh credentials pertenecen a Bee Authentication y nunca se exponen a Bee Accounts, APIs o módulos.

### Credential / Federated Identity

Credential Authority verifica los métodos de autenticación y mantiene sus credenciales protegidas. Federated Identity Broker valida OAuth/OIDC y vincula una identidad externa a una Global Account mediante flujo explícito.

La unicidad del identificador externo debe imponerse mediante índices y validaciones del owner. No se enlaza automáticamente por coincidencia de email.

### TenantMembership

Relaciona la Global Account con el Tenant único y contiene el rol y estado de pertenencia. Membership Authority es su owner. En Lite existe una sola frontera Tenant por instalación; la membership no se fusiona con el registro de cuenta ni se usa para representar identidad de plataforma. Véase [modelo Tenant y localizaciones](tenant-model.md) y [roles y permisos](users-roles-and-permissions.md).

### Session

Session Authority es el único owner del ciclo de sesión. Cada sesión se vincula, como mínimo, a:

- Account ID;
- Tenant único cuando sea una sesión TenantUserContext (nunca un tenant ficticio);
- client/audience;
- expiración deslizante y absoluta;
- estado y motivo de revocación;
- hash del refresh token y estado de rotación/replay;
- evidencia MFA/step-up ligada a sesión y propósito cuando corresponda.

Los módulos no leen ni escriben directamente el almacén de sesiones.

## 4. Autenticación y ciclo de sesión

### Inicio de sesión

- Normalizar el username antes de buscar la cuenta.
- Rechazar cuentas inexistentes, deshabilitadas o con contraseña incorrecta con respuestas que no permitan enumerar usuarios.
- Aplicar controles de frecuencia y protección contra intentos automatizados.
- Verificar que existe una membership activa para el Tenant de la instalación.
- Resolver el rol y los permisos desde datos persistidos; nunca confiar en roles enviados por el cliente.
- Crear la sesión y emitir credenciales con alcance limitado.

### Contraseñas

- Usar un algoritmo de hash de contraseñas resistente y parametrizado. La referencia Bee Cuore actual utiliza bcrypt con coste 12; la implementación Lite deberá confirmar la política vigente y mantener compatibilidad cuando corresponda.
- Nunca almacenar contraseñas en texto plano ni cifrarlas para recuperarlas.
- No registrar contraseñas en logs, eventos, trazas o respuestas.
- Validar longitud y políticas de contraseña en servidor.
- Las operaciones de cambio o restablecimiento invalidarán las sesiones según la política de seguridad definida.

### Sesiones y tokens

La referencia V1 auditada utiliza sesiones persistidas, access tokens de corta duración y refresh tokens rotatorios. V2 convierte esos mecanismos en el contrato único de Session Authority: almacenamiento hash, rotación atómica, detección de replay, expiración deslizante y absoluta, logout y revocación coordinada. Lite debe consumir ese mismo contrato y no definir una variante propia. Los valores operativos de TTL, cookie y CSRF se fijarán en el perfil de despliegue, sin alterar la semántica de seguridad compartida.

Cada solicitud privada debe validar la sesión y volver a resolver la cuenta y su membership activa. Un JWT válido por sí solo no debe bastar para mantener acceso después de deshabilitar una cuenta, suspender una membership o revocar una sesión.

### Cierre y revocación

- El cierre de sesión revoca la sesión persistida.
- El Owner/Admin autorizado podrá revocar sesiones de usuarios cuando se defina la administración de sesiones.
- Deshabilitar una cuenta debe impedir nuevas autenticaciones y dejar sin efecto las sesiones existentes.
- Suspender una membership debe impedir el acceso aunque la cuenta siga habilitada.

## 5. Recuperación y protección de la cuenta Owner

La recuperación del Owner es un requisito operativo de primera versión. Debe permitir recuperar una instalación sin convertir la recuperación en una vía para saltarse la autorización.

### 5.1 Códigos de recuperación MFA

Al activar MFA mediante TOTP, el sistema generará un conjunto de códigos de recuperación de un solo uso (propuesta inicial: diez códigos).

- Se mostrarán una sola vez durante el enrolamiento y cuando el Owner regenere el conjunto.
- Se almacenarán únicamente como hashes seguros; nunca en claro.
- Cada código se invalidará después de utilizarse.
- Regenerar el conjunto invalidará todos los códigos anteriores.
- La interfaz indicará cuántos códigos siguen disponibles, sin revelar su contenido.
- Su uso requerirá la contraseña de la cuenta y sustituirá únicamente el segundo factor perdido; no permitirá restablecer por sí solo una contraseña olvidada.

### 5.2 Recuperación por otro Owner

Una instalación podrá tener más de un Owner. Un segundo Owner podrá iniciar la recuperación de la cuenta de otro Owner mediante un flujo administrativo explícito.

- Se exigirá reautenticación reciente y MFA del Owner que inicia la operación, cuando tenga MFA habilitado.
- La operación deberá incluir confirmación, motivo y registro de auditoría.
- Permitirá iniciar un restablecimiento de credenciales o de MFA, pero no apropiarse silenciosamente de la cuenta ni cambiar su rol.
- Se notificará al titular afectado por los canales disponibles.
- Se revocarán las sesiones y credenciales de recuperación anteriores que correspondan.
- No se podrá eliminar o degradar al último Owner activo.

La recuperación por otro Owner no debe permitir que un Admin se eleve a Owner ni que un Owner se apropie de otra cuenta sin dejar rastro.

### 5.3 Recuperación local mediante CLI

Debe existir un procedimiento de emergencia para el operador que conserva acceso administrativo legítimo al servidor donde está instalada la aplicación.

Se propone una interfaz CLI, por ejemplo `bee-cuore recovery owner`, sujeta a validación del diseño real del CLI del proyecto.

- Solo estará disponible en el entorno local de administración; nunca como endpoint HTTP ni como contraseña maestra.
- Exigirá permisos del sistema operativo y validará que se está actuando sobre la instalación y base de datos correctas.
- Deberá identificar inequívocamente la cuenta Owner objetivo y requerir confirmación explícita.
- Permitirá iniciar un restablecimiento seguro de contraseña y/o MFA, sin asignar privilegios adicionales ni cambiar la propiedad.
- Revocará las sesiones activas y los factores o códigos de recuperación comprometidos.
- Generará un evento de auditoría protegido. Si la aplicación o la base de datos no están disponibles, deberá dejar evidencia operativa local sin registrar secretos.
- No imprimirá contraseñas, semillas TOTP ni tokens reutilizables en logs. Cualquier secreto temporal se mostrará una sola vez y requerirá cambio inmediato.
- El comando no podrá crear un Owner adicional para eludir las reglas de propiedad.

El nombre y las opciones definitivas del comando se decidirán tras auditar el CLI y el modelo de despliegue de Lite.

### 5.4 Recuperación de contraseña por correo

Cuando el servicio de correo esté configurado y verificado, el usuario podrá solicitar un enlace de restablecimiento.

- El token será aleatorio, de un solo uso, almacenado como hash y con caducidad breve.
- Las respuestas no revelarán si una dirección existe.
- Se aplicarán límites de frecuencia y protección contra abuso.
- Al completar el cambio, se revocarán las sesiones según la política de seguridad.
- El enlace de restablecimiento de contraseña no desactivará ni sustituirá MFA.

El correo no será un mecanismo automático para omitir el segundo factor. La recuperación de MFA seguirá los códigos de emergencia, otro Owner autorizado o el procedimiento local de servidor.

### 5.5 Principios comunes

- No se dependerá de modificar variables `.env` después del bootstrap para recuperar una cuenta.
- No existirá una cuenta maestra, contraseña universal, endpoint oculto ni secreto compartido de recuperación.
- Toda recuperación será limitada, explícita, auditable y revocable.
- La recuperación de credenciales no cambiará automáticamente el rol, la membership ni la propiedad.
- Se documentará el procedimiento de recuperación y se recomendará probarlo periódicamente.

La transferencia de propiedad y la regla de al menos un Owner activo se especifican en el modelo de organización. La recuperación de credenciales no debe cambiar automáticamente el rol ni la propiedad.

## 6. MFA y proveedores externos

V2 define una MFA Authority común para principales de Tenant y de plataforma. Lite utiliza el mismo servicio/contrato para sus cuentas Tenant; no incorpora MFA de Super Admin ni Platform Identity, porque Lite no contiene Control Plane. La autenticación federada también utiliza el Federated Identity Broker común.

Decisión de producto para Lite:
- La autenticación local por contraseña es el método inicial obligatorio.
- MFA estará disponible desde la primera versión y se utilizará TOTP compatible con aplicaciones como Google Authenticator y Microsoft Authenticator.
- La exigencia de MFA para el Owner estará activada por defecto en una instalación nueva.
- El Owner podrá desactivar expresamente esa exigencia desde la configuración de seguridad, previa reautenticación. La operación quedará auditada.
- La política se conservará como configuración persistente de la instalación; no se modificará por cambiar variables `.env` después del bootstrap.
- El enrolamiento incluirá verificación del primer código TOTP y generación de códigos de recuperación.
- La recuperación de MFA seguirá los mecanismos de la sección 5; el correo no podrá omitir el segundo factor.
- La arquitectura dejará preparado un ámbito de política para otros usuarios, pero la primera versión implementará la exigencia configurable del Owner. No se debe presentar como ya implementada una política global para todos los usuarios.
- Los proveedores externos serán opcionales y no deben ser necesarios para completar una instalación.
- La vinculación de proveedor debe requerir una sesión autenticada y prueba de control de la cuenta.
- Un proveedor externo no debe poder crear una cuenta automáticamente si el auto-registro está deshabilitado.

## 7. Seguridad y privacidad

- El servidor es la autoridad para identidad, estado de cuenta, sesión, membership y permisos.
- Los identificadores internos no deben considerarse secretos ni utilizarse como autorización.
- Las respuestas públicas no expondrán hashes, tokens, secretos MFA ni datos internos de sesión.
- Las operaciones sensibles deben quedar auditadas: alta, modificación, deshabilitación, cambio de correo, cambio/restablecimiento de contraseña, revocación de sesión, MFA y transferencia de propiedad.
- Los tokens de invitación y recuperación deben ser aleatorios, de un solo uso, almacenados como hash y tener expiración.
- Los endpoints sensibles deben protegerse frente a CSRF cuando utilicen cookies, enumeración de cuentas, fuerza bruta y reutilización de tokens.
- Los secretos de instalación deben mantenerse fuera del control de versiones y de los logs.

## 8. Auditoría de Bee Cuore `agente-dos`

Auditoría inicial realizada sobre la rama `agente-dos`:

| Archivo | Evidencia observada | Relevancia para Lite |
|---|---|---|
| `src/plugins/auth/auth.plugin.ts` | Colecciones `users`, `refresh_sessions`, `auth_identities`; login por email/contraseña; bcrypt; invitaciones; Google OAuth; refresh rotatorio; bootstrap por `AUTH_ADMIN_EMAIL` y `AUTH_ADMIN_PASSWORD`. | Reutilizar contratos de autenticación y sesión; adaptar bootstrap para crear Owner explícitamente. |
| `src/plugins/auth/auth.guard.ts` | Verifica JWT y vuelve a resolver contexto de Tenant y sesión persistida. | Mantener validación de servidor en cada ruta privada. |
| `src/core/tenant-context.ts` | Resuelve usuario, sesión, Tenant y membership activa desde datos persistidos; calcula permisos. | Identidad no concede acceso por sí sola: requiere membership activa. |
| `src/core/session-id.ts` | Referencias de recursos protegidas criptográficamente y ligadas a una sesión. | Evaluar conservación del contrato común para IDs expuestos. |
| `src/core/environment.ts` | Valida secretos y configuración de entorno; no define por sí mismo el contrato de bootstrap del Owner Lite. | Separar secretos técnicos de las credenciales de la cuenta inicial. |
| `src/plugins/organizations/organizations.plugin.ts` | Backfill de memberships desde usuarios heredados; asigna Owner al primer admin cuando no existe Owner activo; protege un Owner activo por Tenant. | Lite debe crear Owner de forma explícita, sin depender de un backfill histórico. |

### Diferencia relevante del bootstrap comercial

En la rama auditada, Auth crea el administrador configurado con `AUTH_ADMIN_EMAIL` y `AUTH_ADMIN_PASSWORD`, asignando inicialmente `roles: ["admin"]`. El plugin de organizaciones migra usuarios heredados a memberships y puede convertir el primer admin en Owner si aún no hay un Owner activo.

Lite no debe copiar esa secuencia de Auth + Platform Admin ni el tenant técnico `default`. Su bootstrap de cliente sí debe crear un Tenant real y la organización de la instalación. Debe coordinar:
1. Tenant único.
2. Organización asociada.
3. Cuenta inicial.
4. Membership activa con rol `owner`.
5. Estado de bootstrap completado.

La creación debe ser atómica o recuperable y estar protegida por restricciones de unicidad.

### Límites de esta auditoría

Esta revisión es documental y de código fuente. No se han ejecutado pruebas de Bee Cuore ni de Lite, no se ha verificado el comportamiento en producción y no se afirma que estas capacidades estén implementadas en Lite.

## 9. Dependencias y límites con otras funcionalidades

- **Tenant/organización:** la instalación crea exactamente un Tenant real y una organización vinculada; TenantMembership Owner vincula la cuenta a ese Tenant. Este bootstrap de cliente no es el bootstrap de Super Admin/Control Plane.
- **Roles y permisos:** el login no asigna privilegios por sí mismo. Membership Authority y Bee Access resuelven autorización desde el contexto y la membership.
- **Instalación:** debe suministrar los valores iniciales y proteger los secretos del entorno.
- **Auditoría:** los eventos de seguridad usan el contrato común de Security Audit; los eventos de cuenta/sesión se registran con scope y redacción adecuados. No se crea un subsistema de auditoría de identidad en paralelo.
- **Módulos:** los módulos consumen el contexto autenticado común; no implementan sistemas de identidad paralelos.

Esta especificación y el modelo Tenant están consolidados en Lite `main`. El contrato de Global Account, Bee Authentication, Session Authority, TenantMembership y contexto está gobernado por Bee Cuore V2. Las diferencias de Lite se limitan a un único Tenant por instalación, ausencia de Platform Identity/Control Plane y perfil de bootstrap local. No se permite desarrollar una segunda arquitectura de identidad.

## 10. Decisiones pendientes

1. Definir reglas exactas de normalización y caracteres permitidos del username; el identificador inicial es `OWNER_USERNAME`.
2. Definir nombre visible y datos mínimos del perfil inicial.
3. Definir la política de MFA para usuarios distintos del Owner; la política del Owner queda activada por defecto y es configurable por el propio Owner.
4. Cerrar detalles operativos de recuperación: expiraciones, límites, notificaciones, formato de códigos y opciones concretas del CLI.
5. Definir invitaciones frente a creación directa de cuentas por Owner/Admin.
6. Cerrar expiraciones, rotación, cookies y límites de sesión.
7. Definir la política de unicidad de email y vinculación de identidades externas.
8. Definir cómo se coordinan transaccionalmente Tenant, organización, User, membership y estado de bootstrap.

## 11. Criterios de aceptación de la especificación

- La primera instalación crea exactamente una cuenta inicial Owner.
- Un reinicio no crea otra cuenta ni sobrescribe credenciales existentes.
- Una instalación parcial puede reanudarse sin duplicar datos.
- Una cuenta sin membership activa no accede a áreas privadas.
- La deshabilitación de una cuenta y la suspensión de una membership bloquean el acceso.
- Las contraseñas y tokens no se almacenan en claro.
- Los refresh tokens son revocables y su reutilización se detecta.
- El alta de usuarios no permite autoasignarse Owner ni privilegios superiores.
- La transferencia de propiedad se coordina con la protección del último Owner.
- Los contratos de sesión, Tenant y permisos son compatibles con la arquitectura común de Bee Cuore.

## 12. Alineación normativa V2 y límites del perfil Lite

La autoridad normativa de esta especificación es la rama `v2` de Bee Cuore:

- [Bee Accounts](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/02-modules/bee-accounts-acceptance.md): Global Account profile y Account Identity Link.
- [Bee Authentication & Session Authority](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/02-modules/bee-authentication-session-authority-acceptance.md): credenciales, sesiones, MFA, federación y revocación.
- [Bee Identity](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/02-modules/bee-identity-acceptance.md): parties dentro del Tenant.
- [V2-ADR-007 — Platform Identity y Super Organization](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/platform-identity-and-super-organization-boundary.md): excluido del perfil Lite.
- [V2-ADR-006 — Execution Context y seguridad universal](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/execution-context-and-universal-security-enforcement.md): contextos tipados y enforcement compartido.

| Responsabilidad | Owner contractual | Perfil Lite |
|---|---|---|
| Global Account y perfil global | Bee Accounts | Mismo contrato, ámbito operativo de la instalación |
| Credenciales, login, MFA y federación | Bee Authentication | Mismo contrato; no requiere SaaS global |
| Sesiones y revocación | Session Authority / Revocation Coordinator | Mismo contrato, sesiones Tenant del Tenant único |
| Party de persona/organización | Bee Identity | Party tenant-scoped; no es cuenta de acceso |
| Membership y roles | Membership Authority / Bee Access | Una TenantMembership activa para acceder al Tenant único |
| Super Admin / PlatformMembership | Platform Identity | No disponible en Lite |
| Super Organization / Control Plane | Platform Identity | No existe en Lite |

**Decisión ratificada en V2:** Credential Authority admite `email` y `username` como login identifiers iniciales. Bee Accounts define el namespace de unicidad (directorio global en Bee Cuore; instalación en Lite), mientras Bee Authentication verifica las credenciales. Lite conserva `OWNER_USERNAME` sin crear un autenticador alternativo.

**Bootstrap:** Lite crea exactamente un Tenant cliente real, la organización vinculada, la Global Account inicial, la TenantMembership Owner y el estado durable de instalación. El bootstrap de Super Admin de Bee Cuore crea Platform Identity y no crea Tenant. Son dos casos de uso distintos que comparten infraestructura de bootstrap segura, idempotente y auditable; no deben mezclarse.

**Estado:** alineación documental realizada para este dominio. Implementación, schemas, índices, lifecycle y validación de runtime permanecen pendientes.


## 13. Contrato compartido de instalación y bootstrap

La coordinación del bootstrap se rige por el contrato único [V2 — Instalación y bootstrap compartidos](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/shared-installation-and-bootstrap-contract.md). Lite no implementa una secuencia de identidad alternativa: el Bootstrap Coordinator invoca Bee Accounts, Bee Authentication, Bee Identity, Membership Authority/Bee Access y Bee Organizations mediante sus contratos.

Perfil Lite obligatorio:
- un único Tenant cliente real por instalación;
- organización vinculada y localizaciones iniciales opcionales;
- Global Account Owner en el namespace de Account Authority de esa instalación;
- credenciales inicializadas una sola vez por Credential Authority;
- TenantMembership Owner activa;
- sin CustomerCompany de Control Plane, Super Organization, PlatformMembership, PlatformUserContext ni tenant técnico default.

La coordinación cross-owner es una saga durable cuando no exista una transacción común demostrable. Cada paso debe tener idempotency key, receipt/checkpoint, reconciliación tras timeout y política explícita de recuperación. La instalación no alcanza readiness hasta verificar los invariantes y el contexto Tenant del Owner.

La antigua decisión pendiente de cómo coordinar transaccionalmente Tenant, organización, User, membership y estado de bootstrap queda resuelta a nivel de contrato arquitectónico por el documento compartido. Permanecen pendientes el diseño físico/API, schemas, índices, receipts, leases, compensaciones y evidencia de implementación/aceptación.


## 14. Lifecycle del vínculo Account-to-Tenant-Person

Lite adopta la regla común de Bee Accounts V2: suspender una TenantMembership bloquea el acceso, pero no elimina Global Account, Account Identity Link ni party. Al retirar definitivamente la membership, el link de ese Tenant se desactiva/archiva y conserva trazabilidad; la party y su historial no se borran automáticamente.

Una reactivación solo puede reutilizar el vínculo después de que Bee Accounts, Membership Authority y Bee Identity verifiquen la misma relación y descarten conflictos. No se enlazan cuentas y parties por coincidencia de email. La purga física requiere política explícita de retención, revisión de obligaciones legales y referencias, y autorización del owner. Esta regla es idéntica en Lite y Bee Cuore; solo cambia el namespace y el número de Tenants.


## Corrección normativa — identidad Lite (2026-12-17)

La implementación de Lite es autónoma y no depende del runtime de identidad de Cuore. Debe mantener paridad de contratos y garantías donde el producto lo requiera, con estas diferencias aprobadas:

- Un Tenant único por instalación y una sola membership Owner inicial; no hay PlatformMembership ni Super Admin.
- No existe entidad Organization/CustomerCompany separada.
- El Owner inicial se activa mediante `OWNER_EMAIL` y `OWNER_PASSWORD`. Las referencias anteriores a `OWNER_USERNAME` quedan obsoletas.
- El Tenant inicial se llama `tenant` y puede renombrarse después.
- La cuenta y la credencial son owners separados; la membership determina el acceso al Tenant.
- MFA de usuario Tenant, recuperación, cambio de contraseña, rotación y revocación avanzada siguen siendo brechas hasta su implementación y verificación.

El estado real de implementación y el backlog numerado se mantienen en [FIX Lite — cierre de paridad](fix-lite-parity.md). Esta corrección prevalece sobre el diseño histórico de username y sobre cualquier afirmación de runtime inexistente.
