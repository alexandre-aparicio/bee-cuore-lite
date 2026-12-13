# Usuarios, roles y permisos en Bee Cuore Lite

## 1. Objetivo

Definir un modelo inicial de autorización sencillo para una instalación Lite, sin crear un sistema de permisos independiente del utilizado por Bee Cuore.

Lite reduce el catálogo de roles visibles y administrables, pero conserva la compatibilidad técnica con el modelo de permisos y con los permisos declarados por los módulos.

## 2. Organización y usuarios

Una instalación Lite representa una única organización y conserva un Tenant interno único. Puede contener múltiples cuentas de usuario, cada una con una pertenencia (*membership*) a esa organización.

El contexto de Tenant se fija por instalación y se valida en backend. No existe selector de organización en Lite. Véase [Modelo de instalación, Tenant y organización](tenant-model.md).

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

## 6. Modelo de permisos

El motor debe trabajar con permisos explícitos.

- El núcleo define el catálogo de permisos propios.
- Cada módulo puede declarar sus propios permisos.
- Los roles Lite reciben concesiones predeterminadas controladas.
- Las APIs verifican permisos en el servidor.
- La interfaz puede ocultar acciones no disponibles, pero nunca sustituye la autorización del servidor.

La reducción del catálogo de roles no debe impedir que los módulos declaren permisos nuevos ni que el motor los evalúe.

Los permisos sensibles de administración —por ejemplo, gestión de memberships, administración de módulos o cambios de propiedad— deben quedar protegidos por políticas del núcleo y no deben poder concederse libremente mediante permisos de módulos.

## 7. Compatibilidad con Bee Cuore

En la rama de referencia `agente-dos`, Bee Cuore dispone de los roles `super_admin`, `owner`, `admin`, `manager`, `member`, `guest` y `custom`. También dispone de políticas de permisos personalizados y restricciones de permisos.

Lite no necesita exponer todas esas opciones en su experiencia inicial.

La implementación debe reutilizar el contrato común de permisos y definir una política de roles Lite que limite qué roles pueden asignarse en esa edición. No se debe duplicar la lógica de autorización.

La compatibilidad exacta al migrar una instalación Lite a Bee Cuore requiere una especificación posterior. No se debe asignar automáticamente un rol de plataforma a un Owner de Lite.

## 8. Seguridad e integridad

- La autorización se valida en backend.
- Los permisos se resuelven a partir de la identidad autenticada y la pertenencia activa.
- No se confía en el rol enviado por el cliente.
- El Owner está protegido frente a operaciones que puedan dejar la organización sin propietario.
- Los módulos no pueden concederse a sí mismos permisos administrativos.
- La instalación debe registrar los cambios relevantes de usuarios, roles y permisos.
- Las sesiones deben quedar invalidadas o reevaluadas cuando cambien el estado del usuario, su membership o sus permisos.

## 9. Estado y cuestiones abiertas

La definición de cuatro roles es el modelo inicial de producto para Lite. Antes de considerarlo implementado deben verificarse el flujo de instalación, la creación del Owner, las invitaciones, la asignación de roles, las comprobaciones de permisos y la protección del último Owner.

Queda por concretar:

- matriz exacta de permisos por rol;
- si se permitirán excepciones de permisos por usuario;
- tratamiento de permisos de módulos y concesiones predeterminadas;
- reglas transaccionales de transferencia de propiedad;
- recuperación de una instalación cuyo Owner haya perdido acceso;
- mapeo de roles al evolucionar a Bee Cuore.
