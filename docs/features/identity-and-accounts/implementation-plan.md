# Feature: identidad, cuentas y autenticación

## Estado

- **Rama:** `feat/identity-and-accounts`
- **Base:** `main`
- **Tipo:** fundación de seguridad.
- **Estado:** auditoría inicial y especificación; no implementado.
- **Referencia:** Bee Cuore `agente-dos`.
- **Dependencias:** instalación/bootstrap, Tenant, organización, membership, roles y auditoría.

## Objetivo

Construir la identidad local y la autenticación de Bee Cuore Lite reutilizando los contratos de Bee Cuore siempre que sea posible. La primera instalación debe crear una cuenta Owner explícita, y el Owner podrá dar de alta a los usuarios posteriores.

## Alcance

Incluye:
- cuenta local e identificador de acceso;
- credenciales y hash de contraseña;
- bootstrap de Owner desde configuración de instalación;
- autenticación y sesiones persistidas;
- refresh, rotación y revocación;
- alta, deshabilitación y recuperación de cuentas;
- integración con Tenant y membership;
- auditoría de operaciones de seguridad.

No incluye inicialmente:
- identidad global centralizada de plataforma;
- Super Admin de plataforma;
- registro público abierto;
- proveedor externo obligatorio;
- consola multi-tenant;
- migración automatizada de cuentas Lite a Bee Cuore.

## Especificación

- [Identidad, cuentas y autenticación](../../01-architecture/identity-and-accounts.md)

## Plan de construcción

### Fase 1. Auditoría y contrato

1. Completar auditoría de Auth, sesión, contexto de Tenant, memberships y recuperación en Bee Cuore `agente-dos`.
2. Identificar las colecciones, índices, endpoints y contratos que pueden compartirse.
3. Determinar qué partes del modelo comercial dependen de Super Admin, multi-tenant o billing y no deben entrar en Lite.
4. Definir reglas de username y perfil mínimo; MFA y recuperación ya tienen decisión inicial documentada.
5. Definir el contrato de bootstrap coordinado con la funcionalidad Tenant.

**Criterio de salida:** mapa de contratos, decisiones pendientes resueltas y dependencias aceptadas por ambas funcionalidades.

### Fase 2. Modelo de cuenta e identidad

1. Definir el modelo persistente de User.
2. Definir unicidad y normalización del identificador de acceso.
3. Separar cuenta local de identidades externas vinculadas.
4. Definir estados de cuenta y restricciones.
5. Crear índices y migraciones idempotentes.

**Criterio de salida:** modelo validado, índices probados y pruebas de unicidad/concurrencia.

### Fase 3. Bootstrap de instalación y Owner

1. Definir variables de entorno de instalación, inicialmente `OWNER_USERNAME` y `OWNER_PASSWORD`.
2. Validar configuración antes de crear datos.
3. Coordinar creación de Tenant, organización, User y membership Owner.
4. Persistir estado de bootstrap completado o equivalente durable.
5. Garantizar que reinicios no crean duplicados, no reactivan cuentas deshabilitadas y no sobrescriben contraseñas.
6. Definir comportamiento de recuperación ante fallo parcial.

**Criterio de salida:** pruebas de instalación limpia, reinicio, reintento, fallo parcial y credenciales preexistentes.

### Fase 4. Autenticación y sesiones

1. Implementar login local.
2. Aplicar hash de contraseña y validación segura.
3. Persistir sesiones vinculadas a usuario, Tenant y cliente.
4. Emitir access tokens de corta duración.
5. Implementar refresh token rotatorio, revocación y detección de reutilización.
6. Revalidar cuenta y membership en las solicitudes privadas.
7. Implementar logout y revocación por seguridad.

**Criterio de salida:** pruebas de login válido/incorrecto, cuenta deshabilitada, membership suspendida, sesión expirada, refresh rotatorio y reutilización de token.

### Fase 5. Gestión de cuentas y recuperación

1. Permitir al Owner crear usuarios y asignar roles Lite permitidos.
2. Definir permisos de Admin para gestionar usuarios sin adquirir propiedad.
3. Implementar cambio de contraseña y restablecimiento por correo con token de un solo uso, hash, caducidad y límites de frecuencia.
4. Implementar códigos de recuperación MFA de un solo uso, mostrados una sola vez y almacenados como hashes.
5. Implementar recuperación administrativa por otro Owner, con reautenticación, confirmación, notificación, revocación y auditoría.
6. Diseñar e implementar el procedimiento local CLI de recuperación de Owner, tras validar el CLI y el entorno de despliegue. No debe existir endpoint HTTP equivalente ni secreto maestro.
7. Implementar invitaciones o alta controlada, según decisión de producto.
8. Auditar operaciones sensibles.
9. Coordinar deshabilitación de cuenta, suspensión de membership y revocación de sesiones.

**Criterio de salida:** matriz de acciones por rol; pruebas negativas contra autoasignación de privilegios; pruebas de códigos usados/expirados/regenerados; recuperación por segundo Owner; recuperación local autorizada; expiración y reutilización de tokens; revocación de sesiones y verificación de auditoría.

### Fase 6. MFA del Owner y proveedores externos

1. Implementar TOTP compatible con aplicaciones autenticadoras estándar.
2. Activar por defecto la exigencia de MFA para Owner en instalaciones nuevas.
3. Permitir al Owner desactivar o reactivar la exigencia desde Seguridad, previa reautenticación y con auditoría.
4. Verificar el enrolamiento antes de activar MFA y generar códigos de recuperación.
5. Integrar la recuperación MFA con los códigos de emergencia, el segundo Owner y el procedimiento local CLI. El restablecimiento por correo no omitirá MFA.
6. Evaluar proveedor externo opcional y vinculación segura a cuentas existentes.
7. Mantener el login local disponible como mecanismo base.

**Criterio de salida:** pruebas de enrolamiento, verificación, activación por defecto, desactivación/reactivación autorizada, códigos de recuperación, recuperación de emergencia, revocación de sesiones y auditoría.

### Fase 7. Validación y cierre

1. Ejecutar pruebas unitarias, integración y seguridad.
2. Verificar compatibilidad del contexto con Tenant y módulos.
3. Verificar migraciones y restauración.
4. Revisar logs para descartar exposición de secretos.
5. Ejecutar CI y registrar SHA de código y resultados.
6. Preparar PR hacia `main` cuando la funcionalidad cumpla criterios.

**Criterio de salida:** CI verde, pruebas reproducibles, PR revisado y documentación alineada con el código.

## Riesgos principales

- Crear Owner antes de que exista un Tenant consistente puede dejar una cuenta sin pertenencia.
- Ejecutar bootstrap repetidamente puede sobrescribir credenciales o reactivar usuarios.
- Copiar el bootstrap comercial puede convertir indirectamente un admin en Owner y ocultar errores de inicialización.
- Confiar solo en JWT sin revisar sesión y membership permite conservar acceso tras una revocación.
- Habilitar registro público sin controles introduce abuso y enumeración de cuentas.
- Resolver MFA y recuperación después de cerrar autenticación puede exigir cambios en el modelo de cuenta.
- Un mecanismo de recuperación demasiado permisivo puede convertirse en una vía de apropiación de cuentas; cada canal debe exigir pruebas proporcionales, límites y auditoría.
- El acceso CLI debe diseñarse para el entorno real de instalación y no convertirse en un endpoint remoto ni en una contraseña maestra.

## Regla de trabajo

Esta rama contiene exclusivamente la especificación y el plan de identidad y cuentas. No se implementa ni se fusiona con `main` hasta cumplir los criterios de salida. No se sincronizan ramas ni se despliega sin autorización expresa.
