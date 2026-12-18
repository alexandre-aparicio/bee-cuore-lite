# Fase 1 — diferencias aprobadas entre Bee Cuore V2 y Bee Cuore Lite

Este registro es histórico de Fase 1 y queda subordinado a los TODO maestros por fase. Cuore y Lite mantienen implementaciones independientes; Location física permanece BLOQUEADA hasta aprobación explícita.

| Área | Bee Cuore V2 | Bee Cuore Lite | Clasificación y límite |
|---|---|---|---|
| Topología Tenant | Multiorganización y multitenant; una CustomerCompany puede tener varios Tenants y cada Tenant su Owner. | Instalación standalone con exactamente un Tenant y un Owner; Location física bloqueada. | Diferencia aprobada de topología. No autoriza Location física ni permite crear una entidad Organization separada en Lite. |
| Identidad de plataforma | Platform Identity, PlatformMembership, Super Admin y Control Plane. Super Organization no es Tenant cliente. | Sin Platform Identity, Super Organization ni Control Plane multi-tenant. | Diferencia aprobada de alcance de producto. |
| Bootstrap y administración | Plataforma crea organizaciones y provisiona Tenants/Owners. | Bootstrap local de un Tenant y su Owner inicial. | Diferencia aprobada de operación. |
| Renderer Bee UI | Renderers Angular standalone y outlet dinámico en la aplicación web. | Renderers SSR/HTML propios y bridge de eventos de navegador. | Diferencia aprobada de tecnología de presentación. Deben conservar los mismos IDs, props, slots, eventos y comportamiento contractual. |
| CMP-05 / CMP-06 | Renderer Angular recursivo; CMP-06 no aplica. | Renderer SSR recursivo; CMP-05 no aplica. | Diferencia aprobada de renderer, no de composición contractual. |
| Instalación de paquetes visuales | Instalación y lifecycle desde la autoridad de plataforma con MFA. | Instalación y lifecycle desde el Tenant por Owner/Admin. | Diferencia aprobada de autoridad; manifest, validación e integridad deben conservar el contrato. |
| Distribución de módulos | Módulos de sistema y catálogo Premium gestionados por plataforma. | Paquetes oficiales opcionales sujetos a entitlement/licencia Lite. | Diferencia comercial aprobada; no bifurca los contratos de los módulos. |
| Control Plane / operaciones SaaS | Administración global y provisioning multi-tenant. | No existe en Lite. | Exclusivo de Cuore. |
| CSS/Tailwind | Pipeline de frontend Angular y CSS de paquetes. | Pipeline CSS independiente para SSR; mismo prefijo público `tw:` y mismo principio de aislamiento. | Diferencia de build/runtime; no se comparte implementación. La generación real de CSS Lite sigue sin verificar. |

## Invariantes que NO son diferencias aprobadas

- Los contratos neutrales de manifest, componente, composición, props, slots, bindings e intents deben permanecer equivalentes.
- Los 41 IDs del catálogo Bee UI y las allowlists públicas deben coincidir.
- Aura, Aura Unstyled y Obsidian deben mantener el mismo contrato visual y no compartir estilos accidentalmente.
- Seguridad, tenant isolation, ownership, fallback y semántica de los componentes deben conservar garantías equivalentes.
- Lite no importa ni comparte el Core, componentes Angular o runtime de Cuore.
- Una diferencia de implementación no puede usarse para justificar una diferencia de seguridad o comportamiento observable.

Cualquier nueva diferencia requiere decisión explícita, actualización de este registro y sincronización del TODO maestro de ambos repositorios.
