# Plan de ejecución paralelo — Bee Cuore Lite

- **Estado:** adopción normativa para Lite.
- **Autoridad de contratos y arquitectura:** Bee Cuore V2.
- **Principio:** un core, los mismos runtimes y contratos; perfil Lite de instalación single-tenant.

## 1. Regla de sincronización

Lite participa en las mismas fases, entregables, criterios de aceptación y auditorías que Bee Cuore V2. Ninguna fase se considera cerrada hasta que ambos productos hayan implementado la capacidad, superado la auditoría y estén desplegados y verificados.

La especificación maestra y los detalles normativos se mantienen en [Bee Cuore V2 — plan maestro](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/parallel-development-execution-plan.md). Esta copia no crea una arquitectura alternativa.

## 2. Secuencia adoptada

| Fase | Alcance Lite | Condición de aceptación |
|---|---|---|
| 0 | VPS/Docker, almacenamiento, registry, perfiles de despliegue y diseño multi-nodo | Despliegue Lite reproducible, recursos y persistencia auditados |
| 1 | Core mínimo y Template Runtime | Lite arranca con el runtime común y templates de referencia |
| 2 | Bootstrap, Edition Profile, identidad y un Tenant | Exactamente un Tenant operativo y múltiples localizaciones permitidas |
| 3 | Seguridad y autorización | Policies, ACL y owner enforcement equivalentes |
| 4 | Persistencia y Query Runtime | Contrato común, masking y consultas autorizadas |
| 5 | Eventos y Durable Job Runtime | Idempotencia, reintentos, recuperación y entrega |
| 6 | Module Runtime | Mismo lifecycle, manifests y compatibilidad |
| 7 | Bee MCP Runtime y AI Providers | Mismo contrato y controles para todos los consumidores |
| 8 | Servicios transversales | Mismos contratos y ownership; catálogo Lite según capacidades |
| 9 | APIs, administración local y experiencia | Sin Control Plane multi-tenant ni Super Organization en Lite |
| 10 | Certificación y escalado | Auditoría integral y servicio Lite operativo |

## 3. Restricciones específicas de Lite

- Una instalación Lite tiene exactamente un Tenant operativo.
- Puede contener varias localizaciones dentro de ese Tenant.
- No se crea un segundo Tenant para representar localizaciones.
- No se crea una Super Organization ni un Tenant cliente ficticio para simular administración SaaS.
- La identidad, sesión, autorización, ACL y masking siguen los contratos compartidos.
- La disponibilidad de módulos/templates depende del catálogo y Edition Profile, no de un fork de los runtimes.
- La instalación no puede seleccionar ni aprovisionar un segundo Tenant.
- Los datos, credenciales y almacenamiento permanecen aislados de otras instalaciones.

## 4. Template Runtime temprano

Lite implementará el mismo Template Runtime definido por V2 en la Fase 1. Aura, Aura Unstyled y Obsidian son paquetes independientes de referencia. El Core Lite no contendrá lógica específica por nombre de template y la selección visual no tendrá autoridad sobre identidad o permisos.

## 5. Auditoría y gate

Cada fase tendrá:
- lista de requisitos heredados;
- evidencia de implementación Lite;
- comparación con el contrato V2;
- revisión de diferencias autorizadas;
- auditoría de seguridad y ownership;
- evidencia de despliegue y recuperación;
- resultado de cierre o bloqueo.

Si Lite no cumple, la fase conjunta no avanza aunque V2 esté terminada. Los requisitos de prueba no autorizan su ejecución: tests, builds, Actions, workflows, migraciones y despliegues destructivos requieren autorización expresa.

## 6. Referencias normativas

- [Plan maestro y fases detalladas](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/parallel-development-execution-plan.md).
- [Fase 0 — Infraestructura Docker](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/phase-0-infrastructure-and-docker.md).
- [Fase 1 — Core y Template Runtime](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/phase-1-core-template-runtime.md).
- [Gates de auditoría por fase](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/phase-audit-and-release-gates.md).
