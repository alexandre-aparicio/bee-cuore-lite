# Bee Cuore Lite

Bee Cuore Lite es la edición autogestionada y gratuita de Bee Cuore. Está orientada a una organización que instala y opera su propio entorno en infraestructura bajo su control.

Lite comparte con Bee Cuore un único core técnico, los mismos motores y los mismos contratos. Lite opera exactamente un Tenant por instalación y admite varias localizaciones dentro de ese Tenant. Bee Cuore es la edición multi-tenant: una empresa cliente puede tener varios Tenants aislados y distribuir sus localizaciones entre ellos.

> **Estado:** este repositorio conserva la definición del producto y su adopción de runtime. El desarrollo del perfil Lite ya ha comenzado en el Core compartido de `bee-cuore/v2`; la distribución e integración ejecutable de este repositorio siguen pendientes. La documentación no implica que el producto esté desplegable.

## Principios globales

- **Un Tenant por instalación.** Lite conserva un único Tenant operativo, una organización vinculada y varias localizaciones dentro del Tenant; no puede crear Tenants adicionales.
- **Autogestionado.** La organización instala y administra Lite en su propio servidor.
- **Extensible.** Lite permite instalar y utilizar módulos compatibles.
- **Core y motores compartidos.** Module Runtime, Query Runtime, Bee MCP Runtime, Template Runtime, APIs y SDK mantienen los mismos contratos que Bee Cuore.
- **Sin recortes artificiales.** Las diferencias comerciales no deben romper el motor ni impedir que un módulo compatible funcione en Lite.
- **Evolución transparente.** Las diferencias deben expresarse como capacidades de plataforma y licencia, no como incompatibilidades técnicas ocultas.
- **Seguridad común.** La simplificación single-tenant no elimina los controles de identidad, autorización ni aislamiento.

## Documentación global

### Producto
- [Visión general](docs/00-product/product-overview.md)
- [Posicionamiento](docs/00-product/product-positioning.md)
- [Lite frente a Bee Cuore](docs/00-product/lite-vs-bee-cuore.md)

### Gobierno y arquitectura
- [Estándar tecnológico y versiones](docs/00-product/technology-stack.md)
- [Modelo de Tenant y localizaciones](docs/01-architecture/tenant-model.md)
- [Identidad, Global Account y bootstrap Owner](docs/01-architecture/identity-and-accounts.md)
- [Roles, permisos y Bee Access](docs/01-architecture/users-roles-and-permissions.md)
- [Alineación arquitectónica con Bee Cuore V2](docs/01-architecture/v2-architecture-alignment.md)
- [Fase 1 — adopción del CSS personalizado y Template Runtime](docs/01-architecture/phase-1-template-css-runtime-parity.md)
- [Fase 1 — adopción de auditoría de accesibilidad Bee UI](docs/01-architecture/phase-1-bee-ui-accessibility-adoption.md)
- [Fase 2 — adopción de bootstrap, identidad y tenancy](docs/01-architecture/phase-2-bootstrap-identity-tenancy-adoption.md)
- [Auditoría de descubrimiento del repositorio runtime](docs/01-architecture/runtime-repository-discovery-audit.md)
- [Contrato universal Query Runtime y Bee MCP Runtime](docs/01-architecture/universal-query-and-mcp-runtime-contract.md)
- [Paridad Marketplace, Connected Devices y Time Tracking](docs/01-architecture/marketplace-connected-devices-time-tracking-parity.md)
- [Ecosistema universal de módulos y entitlements](docs/01-architecture/module-ecosystem.md)
- [Catálogo de módulos de sistema Lite](docs/features/system-modules-catalog/system-modules-catalog.md)
- [Instalación y operaciones](docs/features/installation-operations/installation-operations-architecture.md)
- [Estado de documentación](docs/documentation-status.md)

## Desarrollo por funcionalidades

Cada funcionalidad se trabaja en su propia rama `feat/*`. La rama contiene la especificación, decisiones particulares, dependencias, plan de construcción, pruebas y criterios de aceptación.

Las ramas de funcionalidad se integran en `main` mediante revisión cuando están terminadas. No se considera implementada una funcionalidad solo porque exista su especificación.

### Documentación base consolidada
- [Modelo de Tenant y organización](docs/01-architecture/tenant-model.md)
- [Alineación arquitectónica V2](docs/01-architecture/v2-architecture-alignment.md)

## Repositorios de referencia

- [Bee Cuore Lite](https://github.com/alexandre-aparicio/bee-cuore-lite)
- [Bee Cuore](https://github.com/alexandre-aparicio/bee-cuore)

La rama `v2` de Bee Cuore es la autoridad arquitectónica para los contratos compartidos. `agente-dos` se conserva únicamente como referencia histórica de auditorías de implementación V1. No debe asumirse que toda función documentada o implementada en Bee Cuore forma automáticamente parte de Lite.

### Paridad de contratos API, DTO, errores y eventos
- [Adopción Lite de contratos API/DTO, errores, MCP y Event Delivery](docs/01-architecture/api-dto-errors-mcp-event-delivery-parity.md)
- Autoridad normativa: [auditoría V2 de contratos API/DTO, MCP y Event Delivery](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/api-dto-errors-mcp-event-delivery-audit.md)

La adopción es documental; no acredita implementación ni paridad runtime.

- [Estado de adopción documental y progreso de paridad](docs/01-architecture/parity-documentation-progress.md)

### Inventario de módulos y gates de auditoría
- [Adopción Lite del inventario runtime y ownership](docs/01-architecture/module-runtime-and-ownership-inventory-parity.md)
- [Matriz de cobertura de módulos y gates](docs/01-architecture/module-coverage-and-audit-gates.md)
- Autoridad normativa: [auditoría V2 de inventario runtime y ownership](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/module-runtime-and-ownership-inventory-audit.md)

La arquitectura y las fases están especificadas; la reconciliación de fuentes sigue abierta. Esta documentación no acredita implementación ni paridad runtime.
