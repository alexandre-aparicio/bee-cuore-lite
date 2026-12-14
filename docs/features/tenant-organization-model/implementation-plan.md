# Feature: modelo de Tenant y organización

## Estado

- **Rama:** `feat/tenant-organization-model`
- **Base:** `main`
- **Tipo:** fundación arquitectónica.
- **Estado:** especificación y plan de construcción; no implementado.
- **Dependencias:** contrato de identidad, cuentas y autenticación definido en `feat/identity-and-accounts`; autorización y auditoría compartidas.

## Objetivo

Implementar el modelo single-tenant de Lite conservando los contratos internos de Tenant, organización y membership de Bee Cuore.

Una instalación Lite debe tener exactamente un Tenant y una organización, varios usuarios y pertenencias explícitas al Tenant. El contexto debe ser fijo por instalación y validado en backend.

## Alcance

Incluye:
- creación y persistencia del Tenant único;
- creación de la organización vinculada;
- identificador estable de Tenant;
- relación de membership entre usuario y Tenant;
- asociación de sesiones al Tenant;
- resolución y validación del contexto de Tenant;
- aislamiento de consultas y escrituras;
- rol Owner inicial y catálogo inicial Lite;
- invariantes de protección del último Owner.

No incluye:
- consola multi-tenant;
- creación o selección de múltiples organizaciones;
- Super Admin de plataforma;
- billing, planes o provisioning SaaS;
- migración automatizada de Lite a Bee Cuore.

## Especificación

La definición funcional y arquitectónica se encuentra en:
- [Modelo de instalación, Tenant y organización](../../01-architecture/tenant-model.md)
- [Usuarios, roles y permisos](../../01-architecture/users-roles-and-permissions.md)

## Plan de construcción

### Fase 1. Auditoría de contratos
1. Revisar en Bee Cuore `agente-dos` el modelo Tenant, organizaciones, memberships, roles y contexto.
2. Contrastar el modelo de usuario, identidad y sesión definido en `feat/identity-and-accounts`.
3. Identificar los contratos que Lite debe compartir sin bifurcar el motor.
4. Definir el contrato de bootstrap coordinado: Tenant, organización, User, membership Owner y sesión.
5. Registrar los archivos y pruebas de referencia con sus SHA.

**Criterio de salida:** mapa de contratos y dependencias revisado; ninguna decisión se basa en la rama `main` de Bee Cuore.

### Fase 2. Modelo de datos y bootstrap
1. Definir esquema y restricciones para Tenant y organización.
2. Implementar creación idempotente del Tenant único.
3. Crear organización asociada.
4. Integrar la cuenta Owner creada por el bootstrap de identidad y crear su membership activa.
5. Evitar duplicados al reintentar instalación o bootstrap.

**Dependencia de implementación:** no cerrar el bootstrap de Tenant ni implementar la creación de Owner hasta que el contrato de User/credenciales y el mecanismo de bootstrap de `feat/identity-and-accounts` estén definidos. Las especificaciones pueden evolucionar en paralelo, pero la construcción debe respetar ese orden.

**Criterio de salida:** pruebas de instalación limpia y reintento sin duplicación.

### Fase 3. Contexto y autorización
1. Resolver el Tenant desde el contexto de instalación en servidor.
2. Asociar y validar sesiones.
3. Verificar membership activa en cada operación protegida.
4. Rechazar identificadores de Tenant manipulados desde el cliente.
5. Mantener autorización backend y aislamiento en consultas y escrituras.

**Criterio de salida:** pruebas negativas de acceso cruzado y manipulación del contexto.

### Fase 4. Usuarios y roles
1. Implementar Owner, Admin, Member y Guest.
2. Proteger la existencia de al menos un Owner activo.
3. Implementar transferencia de propiedad transaccional.
4. Implementar invitación, activación y suspensión de memberships.
5. Verificar permisos de núcleo y permisos declarados por módulos.

**Criterio de salida:** matriz de permisos y pruebas por rol aprobadas.

### Fase 5. Integración de módulos
1. Verificar que los módulos reciben el contexto de Tenant esperado.
2. Verificar que los permisos de módulo se evalúan en servidor.
3. Comprobar que la edición Lite no requiere un motor de autorización separado.
4. Añadir pruebas de regresión para módulos.

**Criterio de salida:** módulos de prueba funcionan bajo el Tenant único y no pueden salir de su ámbito.

### Fase 6. Documentación, validación y cierre
1. Documentar configuración, bootstrap, modelo de datos y APIs internas.
2. Ejecutar suite de pruebas y CI.
3. Revisar seguridad, migraciones y recuperación.
4. Registrar SHA de código y pruebas ejecutadas.
5. Preparar PR hacia `main`.

**Criterio de salida:** PR revisado, CI verde y documentación que distingue lo implementado de lo pendiente.

## Riesgos y decisiones pendientes

- El contrato de cuenta local, identificador de acceso y bootstrap Owner se define en `feat/identity-and-accounts`; debe revisarse antes de implementar.
- Debe decidirse si el identificador de Tenant se conserva al evolucionar a Bee Cuore.
- Debe diseñarse la recuperación del Owner y la transferencia de propiedad.
- Debe verificarse la idempotencia del instalador y el comportamiento ante restauraciones.
- No se debe declarar compatibilidad con Bee Cuore hasta tener pruebas de contrato.

## Regla de trabajo

Esta rama contiene la especificación y los cambios exclusivos de esta funcionalidad. No se integra en `main` hasta completar sus criterios de salida y revisar el PR. No se sincronizan ramas ni se despliega sin autorización expresa.
