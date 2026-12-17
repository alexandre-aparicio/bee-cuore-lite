# Modelo de instalación, Tenant y organización

## 1. Estado

- **Estado:** definición documental Lite alineada con la topología V2; no implementada ni verificada en Lite.
- **Autoridad arquitectónica compartida:** repositorio `alexandre-aparicio/bee-cuore`, rama `v2`.
- **Referencia de implementación histórica:** rama `agente-dos` (V1, solo lectura).
- **Archivos de referencia principales:** `src/core/tenant-context.ts`, `src/plugins/organizations/organizations.plugin.ts` y `src/plugins/auth/auth.plugin.ts`.
- **No implica:** que este modelo esté implementado o verificado en el repositorio Lite.

## 2. Decisión principal

Una instalación de Bee Cuore Lite mantiene exactamente un Tenant operativo y una organización vinculada. Dentro de ese Tenant puede gestionar varias localizaciones.

Lite es, por tanto, **single-tenant en su modelo de despliegue**, pero conserva el concepto técnico de Tenant utilizado por Bee Cuore. La localización añade un ámbito operativo/organizativo; nunca sustituye ni crea por sí sola una frontera de aislamiento.

No se debe eliminar el Tenant, sustituirlo por un identificador de empresa ni retirar el ámbito `tenantId` de los datos que requieren aislamiento.

La diferencia entre ediciones está en la cantidad de organizaciones que puede gestionar una misma plataforma y en quién administra esa plataforma:

- **Lite:** una instalación, un Tenant, una organización.
- **Bee Cuore:** una plataforma puede gestionar múltiples Tenants independientes.

## 3. Conceptos que no deben confundirse

### Instalación

Es la instancia desplegada de Bee Cuore Lite en la infraestructura controlada por la organización. Tiene su propia configuración, base de datos, servicios y ciclo de mantenimiento.

### Tenant

Es el ámbito lógico de seguridad y aislamiento de Bee Cuore. Identifica el contexto al que pertenecen los datos, las sesiones, las pertenencias, las configuraciones y las instalaciones de módulos.

En Lite existe un único Tenant. Su identificador se crea durante la instalación y permanece estable durante la vida de esa instalación.

### Organización

Es la entidad que utiliza y administra la instalación Lite. En esta edición existe una organización asociada al Tenant único.

El registro de organización/Tenant de Bee Cuore representa un espacio de trabajo de la plataforma. No debe confundirse con una identidad legal o comercial de empresa que pueda existir en otros módulos de negocio.

### Localización

Es una sede, sucursal o ubicación operativa perteneciente a la organización y asignada a un Tenant. En Lite pueden existir varias localizaciones, todas dentro del Tenant único. En Bee Cuore, una empresa puede distribuir sus localizaciones entre varios Tenants aislados.

- Cada localización pertenece a una empresa/organización y se asigna a un único Tenant operativo a la vez.
- Un Tenant puede contener varias localizaciones.
- `locationId` es un scope adicional cuando una operación necesita limitarse a una sede; no sustituye `tenantId` ni autoriza acceso por sí solo.
- Los datos compartidos por varias localizaciones pueden permanecer en el scope del Tenant, según las reglas del dominio.

### Usuario

Es una cuenta que puede autenticarse en la instalación. Una instalación Lite admite varios usuarios.

### Membership o pertenencia

Relaciona a un usuario con el Tenant y determina su rol y estado de acceso. Aunque Lite solo tenga un Tenant, mantener esta relación conserva el modelo de autorización común y permite compartir contratos con Bee Cuore.

## 4. Comparación con Bee Cuore

| Aspecto | Bee Cuore Lite | Bee Cuore |
|---|---|---|
| Tenants por instalación/plataforma | Uno | Múltiples |
| Organización asociada | Una | Varias |
| Localizaciones | Varias dentro del Tenant único | Varias; pueden distribuirse entre Tenants |
| Identificador Tenant | Único y estable | Uno por organización |
| Contexto activo | Fijo por instalación | Seleccionable y validado por backend |
| Usuarios | Varios | Varios |
| Pertenencia | Usuario vinculado al Tenant único | Usuario puede tener memberships en varios Tenants |
| Cambio de organización | No existe en la interfaz | Disponible según memberships |
| Aislamiento mediante tenantId | Se conserva | Se conserva |
| Administración global de tenants | No disponible | Capacidad de plataforma |
| Administración de la organización | Owner y Admin | Roles y políticas de Bee Cuore |

## 5. Qué se conserva del modelo de Bee Cuore

Lite debe conservar los contratos y mecanismos que protegen el ámbito de Tenant:

- Identificador estable de Tenant.
- Pertenencia explícita entre usuario y Tenant.
- Estado de pertenencia (activa, invitada o suspendida, según el flujo).
- Contexto de Tenant resuelto y validado en backend.
- Asociación de sesiones al Tenant.
- Comprobación de pertenencia activa en las solicitudes protegidas.
- Ámbito `tenantId` en los datos, índices y consultas que requieran aislamiento.
- Scope `locationId` adicional cuando el dominio requiera segmentación por localización, validado siempre dentro del Tenant efectivo.
- Auditoría de las operaciones relevantes.
- Permisos evaluados en servidor.
- Instalaciones, configuración y datos de módulos dentro del ámbito del Tenant.

El cliente no debe poder cambiar el Tenant enviando otro identificador. En Lite, el servidor obtiene el Tenant único de la instalación y valida que la sesión y la pertenencia correspondan a él.

## 6. Qué se simplifica o excluye de Lite

Lite no necesita implementar las funciones propias de una plataforma multi-tenant:

- Crear nuevas organizaciones desde una consola global.
- Listar y administrar múltiples Tenants.
- Cambiar entre organizaciones.
- Administrar una organización desde el contexto de otra.
- Mantener un Tenant de tipo plataforma/Super Organization para operar organizaciones clientes.
- Provisionar organizaciones clientes desde una consola de operador.
- Administrar comercialmente múltiples organizaciones desde una misma instalación Lite.

Estas exclusiones no deben afectar a la seguridad ni a los contratos internos del Tenant único.

## 7. Inicialización de una instalación Lite

El proceso de instalación debe:

1. Crear el Tenant único con un identificador estable.
2. Crear la configuración inicial de la organización.
3. Crear la cuenta inicial del propietario.
4. Crear su membership activa con rol `owner`.
5. Asociar la sesión inicial y las futuras sesiones al Tenant único.
6. Inicializar los servicios y módulos del sistema dentro de ese ámbito.
7. Registrar las localizaciones necesarias bajo el Tenant único, sin crear un Tenant por localización.
8. Impedir que el proceso normal de administración cree un segundo Tenant.

La instalación debe ser idempotente o disponer de controles equivalentes para evitar crear organizaciones, propietarios o datos iniciales duplicados al reintentarse.

El primer usuario no debe convertirse en un Super Admin de plataforma. En Lite será el **Owner de la organización**. Las credenciales y los mecanismos de recuperación se definirán en la documentación de instalación y seguridad.

## 8. Usuarios y pertenencias

La cuenta de usuario y su pertenencia a la organización son conceptos distintos.

- La cuenta permite autenticar a la persona.
- La membership determina su pertenencia, estado y rol en el Tenant.
- Los permisos efectivos se calculan a partir del rol, los permisos del núcleo y los permisos declarados por módulos.
- Una cuenta deshabilitada o una pertenencia suspendida no debe obtener acceso por conservar una sesión anterior.

En Lite, la interfaz administra usuarios de una sola organización. No debe mostrar selección de Tenant ni opciones de pertenencia a otras organizaciones.

## 9. Seguridad y aislamiento

Single-tenant no significa que se puedan eliminar las comprobaciones de autorización o el aislamiento lógico.

Las reglas obligatorias son:

- Validar la sesión en backend.
- Validar que la sesión pertenece al Tenant único.
- Validar la membership activa del usuario.
- Obtener el rol desde los datos persistidos, nunca confiar en el rol enviado por el cliente.
- Aplicar permisos en backend en cada operación protegida.
- Mantener `tenantId` en las consultas y escrituras de datos organizativos.
- Evitar que módulos o endpoints accedan a datos fuera del Tenant.
- Auditar cambios de usuarios, roles, configuración y módulos.

La existencia de un solo Tenant reduce la complejidad operativa, pero no justifica convertir las rutas de acceso en rutas sin contexto ni autorización.

## 10. Compatibilidad y evolución

Mantener el Tenant y la membership permite que Lite comparta contratos con Bee Cuore y reduce las diferencias necesarias en módulos, SDK y APIs.

La futura evolución de una instalación Lite a Bee Cuore deberá resolver cómo esa instalación pasa a operar dentro de una plataforma multi-tenant, preservando:

- el identificador y la propiedad de los datos;
- usuarios, credenciales y memberships;
- configuración de la organización;
- instalaciones, datos y permisos de módulos;
- sesiones y mecanismos de seguridad;
- auditoría, claves y material de confianza.

La migración concreta no está definida en este documento y requiere un diseño específico, pruebas de integridad y un procedimiento de recuperación.

## 11. Decisiones resultantes

| Decisión | Definición |
|---|---|
| Tenant interno en Lite | Se conserva |
| Número de Tenants | Exactamente uno por instalación |
| Organización | Una, vinculada al Tenant único |
| Localizaciones | Varias, todas asignadas al Tenant único |
| Usuarios | Varios |
| Membership | Se conserva |
| Contexto de Tenant | Fijo por instalación y validado por backend |
| tenantId en datos | Se conserva donde corresponda |
| Selector de organización | No existe en Lite |
| Consola global de tenants | No existe en Lite |
| Super Organization | No forma parte de Lite |
| Owner inicial | Se crea durante la instalación |
| Compatibilidad del modelo | Se mantiene el contrato común de Tenant y membership |

## 12. Localizaciones y compatibilidad V2

La capacidad multi-localización no convierte Lite en multi-tenant. El modelo físico de V2 mantiene la frontera de seguridad en `tenantId` y utiliza `locationId` como dimensión adicional de negocio/operación. Toda consulta por localización debe comprobar que esa localización pertenece al Tenant resuelto por el servidor. No se crea un Tenant por sede ni se permite cambiar el Tenant mediante un identificador de localización.

## 13. Pendiente de implementación y verificación

Antes de considerar esta definición implementada en Lite, habrá que verificar:

- creación única del Tenant durante la instalación;
- creación y protección del Owner inicial;
- asociación de sesiones al Tenant;
- validación del contexto y membership en backend;
- aislamiento de consultas y escrituras por Tenant y, cuando corresponda, por localización;
- comportamiento de invitaciones y suspensión;
- inicialización y ciclo de vida de módulos;
- ausencia de rutas de administración multi-tenant en Lite;
- pruebas que demuestren que no puede crearse ni seleccionarse un segundo Tenant.


## 11. Corrección normativa — FIX Lite (2026-12-17)

Esta sección sustituye cualquier frase anterior que describa una entidad Organization separada dentro de Lite.

- Lite tiene exactamente un Tenant por instalación.
- Ese Tenant es la única organización conceptual de Lite; no existe una entidad física `Organization` o `CustomerCompany` separada.
- El Tenant inicial se crea con nombre exacto `tenant`, editable posteriormente.
- Existe un único Owner inicial del Tenant. No hay Owners por Location.
- Locations son un concepto subordinado al Tenant, pero su modelo físico permanece pendiente de aprobación explícita.
- La cuenta inicial se activa con `OWNER_EMAIL` y `OWNER_PASSWORD`, no con `OWNER_USERNAME`.
- El código actual ya contiene bootstrap, Tenant Authority, Membership Authority, Account Authority, Credential Authority y Session Authority; la existencia de estos componentes no certifica por sí sola el cierre de seguridad ni la paridad funcional.

La lista ejecutable y numerada de brechas está en [FIX Lite — cierre de paridad](fix-lite-parity.md), que prevalece sobre estados y afirmaciones históricas de este documento.
