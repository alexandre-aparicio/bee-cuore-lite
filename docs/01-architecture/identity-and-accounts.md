# Identidad, cuentas y autenticación en Bee Cuore Lite

## 1. Estado y alcance

- **Rama:** `feat/identity-and-accounts`
- **Base:** `main`
- **Estado:** especificación inicial y auditoría de referencia; no implementado en Lite.
- **Referencia técnica:** `alexandre-aparicio/bee-cuore`, rama `agente-dos`.
- **Dependencias:** bootstrap de instalación, Tenant/organización, memberships, roles y autorización.

Esta funcionalidad define cómo una persona obtiene una cuenta, demuestra su identidad ante una instalación Lite, mantiene una sesión y recupera el acceso. No define la administración de la organización ni sustituye el modelo de memberships.

## 2. Decisiones de producto

### 2.1 Cuentas locales a la instalación

Una instalación Lite administra sus propias cuentas de usuario. No existe una identidad global de plataforma ni un servicio central obligatorio para iniciar sesión.

- Las cuentas se crean y almacenan en la instalación Lite.
- La autenticación se realiza contra esa instalación.
- Una cuenta debe estar vinculada a una membership activa del Tenant único para acceder a las áreas privadas.
- El usuario y su membership son entidades distintas: la cuenta identifica a la persona; la membership determina su pertenencia y rol.
- La futura vinculación con proveedores externos (por ejemplo, Google) será una identidad de autenticación asociada a una cuenta existente o creada mediante un flujo permitido. No convierte por sí sola a la cuenta en una identidad global de Bee Cuore.

### 2.2 Cuenta inicial Owner

Durante la primera instalación se crea una única cuenta inicial con rol **Owner**.

Configuración propuesta:

- `LITE_OWNER_EMAIL`: correo usado como identificador de inicio de sesión.
- `LITE_OWNER_PASSWORD`: contraseña inicial.
- El nombre visible del Owner será un dato de perfil separado y no debe confundirse con el identificador de autenticación.

La autenticación actual de Bee Cuore utiliza correo electrónico como identificador. Por ello, esta especificación propone mantener ese contrato en Lite. Si el producto requiere un nombre de usuario independiente del correo, deberá decidirse antes de implementar el formulario y el esquema de cuentas.

La cuenta inicial se crea con una membership activa `owner` en el Tenant único. No se crea un rol `super_admin` ni una identidad de Super Admin de plataforma.

### 2.3 Bootstrap de una sola ejecución lógica

El bootstrap debe ser idempotente y seguro frente a reinicios:

- Si la cuenta inicial no existe y el almacenamiento está vacío, se crea.
- Si ya existe, no se vuelve a crear ni se reemplaza su contraseña por el valor actual del entorno.
- Cambiar `LITE_OWNER_PASSWORD` después del primer bootstrap no debe cambiar la contraseña persistida.
- El arranque normal no debe reactivar silenciosamente una cuenta deshabilitada ni alterar su correo.
- Una instalación parcialmente inicializada debe poder reintentarse sin duplicar usuario, Tenant, organización o membership.
- Si hay una configuración incompleta o contradictoria, el proceso debe fallar de forma explícita y segura, no crear una segunda identidad.

El mecanismo debe registrar un estado de bootstrap durable, o demostrar mediante restricciones e invariantes de datos que el proceso puede reanudarse sin duplicaciones. La implementación elegirá el mecanismo tras revisar las transacciones y capacidades del almacenamiento utilizado.

### 2.4 Alta de usuarios posteriores

El Owner podrá crear usuarios adicionales y asignarles uno de los roles disponibles en Lite: `Admin`, `Member` o `Guest`. El propio Owner se mantiene como propietario protegido.

El alta podrá evolucionar hacia invitaciones por correo. El flujo debe evitar cuentas huérfanas y asegurar que la aceptación de una invitación crea la cuenta y la membership de forma consistente.

No se habilitará el registro público libre por defecto. Cualquier alta pública o auto-registro requerirá una decisión explícita de producto y controles antiabuso.

## 3. Modelo conceptual

### User account

Cuenta local de autenticación:

- identificador interno estable;
- correo normalizado y único dentro de la instalación;
- nombre visible y datos de perfil;
- hash de contraseña, cuando use autenticación local;
- estado habilitado/deshabilitado;
- fechas de creación y actualización;
- metadatos de seguridad necesarios.

No se expondrá el hash ni material secreto a APIs, logs o interfaces.

### Auth identity

Representa un método de autenticación vinculado a una cuenta, por ejemplo contraseña local o un proveedor externo.

La separación entre cuenta e identidad permite añadir proveedores sin duplicar usuarios ni cambiar memberships. La unicidad del identificador externo debe imponerse mediante índices y validaciones del servidor.

### Membership

Relaciona la cuenta con el Tenant y contiene el rol y el estado de pertenencia. Su especificación detallada está en la rama `feat/tenant-organization-model`.

### Session

Representa una autenticación activa y debe vincularse, como mínimo, a:

- usuario;
- Tenant;
- cliente o tipo de aplicación;
- fechas de creación y expiración;
- estado de revocación;
- información necesaria para rotación y detección de reutilización del refresh token.

## 4. Autenticación y ciclo de sesión

### Inicio de sesión

- Normalizar el correo antes de buscar la cuenta.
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

La referencia `agente-dos` utiliza sesiones persistidas, access tokens de corta duración y refresh tokens rotatorios. El refresh token se almacena como hash, se controla su reutilización y se revoca la sesión ante detección de reutilización.

Lite debe conservar el principio de sesión persistida y revocable. Los tiempos concretos, cookies, protección CSRF, almacenamiento del cliente y política de cierre de sesión se cerrarán en la auditoría de implementación y en las pruebas de seguridad.

Cada solicitud privada debe validar la sesión y volver a resolver la cuenta y su membership activa. Un JWT válido por sí solo no debe bastar para mantener acceso después de deshabilitar una cuenta, suspender una membership o revocar una sesión.

### Cierre y revocación

- El cierre de sesión revoca la sesión persistida.
- El Owner/Admin autorizado podrá revocar sesiones de usuarios cuando se defina la administración de sesiones.
- Deshabilitar una cuenta debe impedir nuevas autenticaciones y dejar sin efecto las sesiones existentes.
- Suspender una membership debe impedir el acceso aunque la cuenta siga habilitada.

## 5. Recuperación y protección de la cuenta Owner

La recuperación del Owner es un requisito de operación, no una excepción que permita saltarse la autorización.

Debe definirse un procedimiento seguro para:
- restablecer una contraseña olvidada;
- recuperar el acceso si el correo ya no está disponible;
- rotar credenciales comprometidas;
- revocar sesiones;
- transferir la propiedad a otro usuario Owner autorizado.

No se debe depender exclusivamente de editar variables de entorno después del bootstrap. Tampoco se debe crear una puerta trasera o una ruta de autenticación permanente basada en secretos de instalación.

La transferencia de propiedad y la regla de al menos un Owner activo se especifican en el modelo de organización. La recuperación de credenciales no debe cambiar automáticamente el rol ni la propiedad.

## 6. MFA y proveedores externos

Bee Cuore `agente-dos` contiene infraestructura TOTP y MFA de Super Admin, además de autenticación Google opcional asociada al Tenant. No debe asumirse que esos flujos son directamente aplicables a Lite.

Propuesta:
- La autenticación local por contraseña es el método inicial obligatorio.
- MFA para Owner debe evaluarse como requisito de seguridad antes de cerrar la primera versión.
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

Lite no debe copiar esa secuencia como mecanismo de creación inicial. El bootstrap Lite debe crear de manera coordinada:
1. Tenant único.
2. Organización asociada.
3. Cuenta inicial.
4. Membership activa con rol `owner`.
5. Estado de bootstrap completado.

La creación debe ser atómica o recuperable y estar protegida por restricciones de unicidad.

### Límites de esta auditoría

Esta revisión es documental y de código fuente. No se han ejecutado pruebas de Bee Cuore ni de Lite, no se ha verificado el comportamiento en producción y no se afirma que estas capacidades estén implementadas en Lite.

## 9. Dependencias y límites con otras funcionalidades

- **Tenant/organización:** la cuenta inicial necesita el Tenant y la organización; la membership Owner vincula ambos modelos. La creación coordinada del bootstrap es una dependencia compartida.
- **Roles y permisos:** el login no asigna privilegios por sí mismo. La autorización se resuelve desde la membership.
- **Instalación:** debe suministrar los valores iniciales y proteger los secretos del entorno.
- **Auditoría:** los eventos de seguridad deben compartir el mecanismo de auditoría del Tenant.
- **Módulos:** los módulos consumen el contexto autenticado común; no implementan sistemas de identidad paralelos.

La rama de Tenant existente se creó desde `main` y esta rama de identidad también parte de `main`. Por tanto, ambas especificaciones son paralelas por ahora. No se deben fusionar ni desarrollar como si una ya incluyera los cambios de la otra. Antes de implementar, se deberá acordar el contrato compartido de bootstrap y ordenar las fases dependientes.

## 10. Decisiones pendientes

1. Confirmar si el identificador de inicio de sesión será exclusivamente email o si se admitirá un username independiente.
2. Definir nombre visible y datos mínimos del perfil inicial.
3. Cerrar la política de MFA obligatoria para Owner.
4. Definir recuperación de cuenta y recuperación de instalación.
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

