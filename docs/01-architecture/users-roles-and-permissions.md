# Usuarios, roles y permisos en Bee Cuore Lite

## 1. Objetivo

Definir un modelo inicial de autorización sencillo para una instalación Lite, sin crear un sistema de permisos independiente del utilizado por Bee Cuore.

Lite debe reducir el catálogo de roles visibles y administrables, pero conservar la compatibilidad técnica con el modelo de permisos y con los permisos declarados por los módulos.

## 2. Organización y usuarios

Una instalación Lite representa una única organización. Puede contener múltiples cuentas de usuario, cada una con su pertenencia y rol dentro de esa organización.

El concepto *single-tenant* no significa *single-user*.

## 3. Roles iniciales propuestos

El catálogo inicial de Lite se limita a cuatro roles predefinidos:

| Rol | Responsabilidad |
|---|---|
| Owner | Propietario de la instalación y máxima autoridad de la organización. |
| Admin | Administra usuarios, configuración y módulos dentro de los límites establecidos para Lite. |
| Member | Utiliza la aplicación y los módulos para los que tenga permisos. |
| Guest | Acceso restringido a las funcionalidades que se le permitan expresamente. |

No se incluyen inicialmente los roles Manager, Super Admin ni roles personalizados en la interfaz de Lite.

Este recorte afecta al catálogo de roles del producto Lite; no implica eliminar del motor común la capacidad de interpretar permisos ni crear un motor de autorización alternativo.

## 4. Responsabilidades y restricciones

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

## 5. Modelo de permisos

El motor debe trabajar con permisos explícitos.

- El núcleo define el catálogo de permisos propios.
- Cada módulo puede declarar sus propios permisos.
- Los roles Lite reciben concesiones predeterminadas controladas.
- Las APIs verifican permisos en el servidor.
- La interfaz puede ocultar acciones no disponibles, pero nunca sustituye la autorización del servidor.

La reducción del catálogo de roles no debe impedir que los módulos declaren permisos nuevos ni que el motor los evalúe.

## 6. Compatibilidad con Bee Cuore

Bee Cuore dispone de un modelo más amplio que incluye roles adicionales y roles personalizados. Lite no necesita exponer todas esas opciones en su experiencia inicial.

La implementación debe evitar duplicar la lógica de autorización. Se debe reutilizar el contrato común de permisos y definir una política de roles Lite que limite qué roles pueden asignarse en esa edición.

La compatibilidad exacta entre roles de ambas ediciones, especialmente al migrar una instalación, requiere una especificación posterior.

## 7. Seguridad y reglas de integridad

- La autorización se valida en backend.
- Los permisos se resuelven a partir de la identidad autenticada y la pertenencia activa.
- No se confía en el rol enviado por el cliente.
- El Owner está protegido frente a operaciones que puedan dejar la organización sin propietario.
- Los módulos no pueden concederse a sí mismos permisos administrativos.
- La instalación debe registrar los cambios relevantes de usuarios, roles y permisos.

## 8. Estado y cuestiones abiertas

La definición de cuatro roles es el modelo inicial propuesto para Lite. Antes de considerarlo implementado deben verificarse el flujo de instalación, la creación del Owner, las invitaciones, la asignación de roles, las comprobaciones de permisos y la protección del último Owner.

Queda por concretar:

- matriz exacta de permisos por rol;
- si se permitirán excepciones de permisos por usuario;
- tratamiento de permisos de módulos y concesiones predeterminadas;
- reglas de transferencia de propiedad;
- recuperación de una instalación cuyo Owner haya perdido acceso;
- mapeo de roles al evolucionar a Bee Cuore.
