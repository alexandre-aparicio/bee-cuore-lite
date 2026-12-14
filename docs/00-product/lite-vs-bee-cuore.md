# Bee Cuore Lite frente a Bee Cuore

## 1. Diferencia fundamental

La diferencia principal es el modelo de plataforma:

- **Bee Cuore Lite:** instalación autogestionada con exactamente un Tenant operativo, una organización vinculada y varias localizaciones dentro de ese Tenant.
- **Bee Cuore:** plataforma multi-tenant; una empresa cliente puede tener varios Tenants completamente aislados y distribuir sus localizaciones entre ellos.

No son dos motores de módulos distintos.

## 2. Comparativa conceptual

| Área | Bee Cuore Lite | Bee Cuore |
|---|---|---|
| Tenants | Exactamente uno por instalación | Múltiples Tenants aislados por plataforma |
| Organización | Una organización vinculada al Tenant | Una empresa cliente puede agrupar varios Tenants |
| Localizaciones | Varias dentro del Tenant único | Varias por empresa, distribuidas entre uno o varios Tenants |
| Usuarios | Varios usuarios con membership en el Tenant único | Cuentas y memberships independientes por Tenant |
| Infraestructura | Servidor administrado por la organización | Según el modelo comercial: plataforma/servicio gestionado |
| Motor de módulos | Contrato técnico común | Contrato técnico común |
| Manifiestos y dependencias | Compatibles | Compatibles |
| APIs y SDK | Base técnica común | Base técnica común |
| Instalación y ciclo de vida de módulos | Mecanismo compatible | Mecanismo compatible |
| Firma e integridad de paquetes | Mecanismo común | Mecanismo común |
| Confianza y certificación | Mismo sistema | Mismo sistema |
| Administración multi-tenant | No forma parte de Lite | Capacidad de plataforma |
| Gestión centralizada de tenants | No forma parte de Lite | Capacidad de plataforma |
| Planes y entitlements comerciales | No deben alterar el contrato técnico común; alcance por definir | Integrados en el modelo comercial |
| Roles iniciales | Catálogo reducido de roles | Modelo ampliado, sujeto a configuración y capacidades |

Esta tabla expresa el límite de producto previsto. No constituye una auditoría de implementación ni una promesa de disponibilidad de cada fila en el código actual.

## 3. Compatibilidad de módulos

La regla por defecto es que un módulo compatible con Bee Cuore también pueda instalarse en Lite.

Una excepción debe estar justificada por una dependencia explícita de una capacidad exclusiva de Bee Cuore. Esa dependencia debe poder identificarse antes de activar el módulo y debe producir un mensaje claro cuando la instalación no disponga de ella.

No son motivos válidos para impedir la compatibilidad:

- que el módulo se haya desarrollado originalmente para Bee Cuore;
- que utilice el SDK común;
- que declare permisos propios;
- que utilice el ciclo de vida estándar de módulos;
- que esté firmado por un publicador de confianza aceptado por la instalación.

## 4. Frontera entre arquitectura y licencia

La arquitectura compartida debe resolver cómo funciona una capacidad. La licencia determina si una instalación tiene derecho a utilizar determinadas capacidades comerciales.

Por ello:

- la compatibilidad técnica no debe confundirse con el derecho comercial de uso;
- los módulos no deben implementar motores alternativos para Lite;
- las comprobaciones de capacidades exclusivas deben ser explícitas y verificables;
- una licencia no debe sustituir las comprobaciones de autorización y seguridad;
- la ausencia de una capacidad comercial no debe comprometer el funcionamiento de las funciones comunes.

## 5. Capacidades que deben permanecer comunes

Como principio de diseño, las siguientes áreas deben conservar una única implementación y un único contrato:

- runtime y arquitectura de módulos;
- manifiestos, dependencias y validación;
- APIs y SDK;
- permisos declarados por módulos;
- instalación, actualización y desinstalación;
- integridad, firma y validación de paquetes;
- modelo de confianza local;
- mecanismos de seguridad aplicables a módulos.

La auditoría técnica determinará qué piezas ya cumplen este principio y cuáles requieren adaptación.

## 6. Capacidades propias de Bee Cuore

El alcance comercial previsto se concentra en capacidades de plataforma:

- múltiples tenants en una misma plataforma;
- administración global y centralizada de tenants;
- operación y servicios SaaS;
- gestión comercial de planes, suscripciones y entitlements;
- funciones de operador de plataforma.

La capacidad multi-tenant pertenece a Bee Cuore, pero no es exclusiva de Enterprise: puede concederse mediante plan, oferta, add-on, compra o grant autorizado. Esto no habilita Tenants adicionales en Lite. Los límites y derechos comerciales se resuelven por separado del aislamiento y la autorización.

## 7. Evolución entre ediciones

La compatibilidad debe facilitar que una organización pueda evolucionar desde Lite hacia Bee Cuore sin tener que sustituir sus módulos por versiones específicas.

Quedan por diseñar y validar:

- migración de datos y configuración;
- conversión de una instalación single-tenant;
- continuidad de usuarios y credenciales;
- tratamiento de claves, firmas y confianza;
- activación de capacidades comerciales;
- estrategia de reversión y recuperación.

## 8. Decisiones y cuestiones abiertas

| Tema | Estado |
|---|---|
| Lite es single-tenant | Decisión de producto |
| Una instalación Lite admite varios usuarios | Decisión de producto |
| Mismo motor y contrato de módulos | Principio arquitectónico |
| Módulos Bee Cuore compatibles por defecto | Principio de compatibilidad |
| Excepciones por capacidades exclusivas | Requiere contrato técnico explícito |
| Catálogo exacto de capacidades comerciales | Pendiente |
| Límites cuantitativos de Lite | Pendiente |
| Proceso de migración a Bee Cuore | Pendiente |
