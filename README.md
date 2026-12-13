# Bee Cuore Lite

Bee Cuore Lite es la edición autogestionada y gratuita de la plataforma Bee Cuore. Está orientada a una organización que desea instalar y operar su propio entorno en un servidor bajo su control.

Lite comparte con Bee Cuore el mismo enfoque de plataforma extensible y el mismo contrato técnico de módulos. Su diferencia principal es el modelo de despliegue y explotación: Lite funciona como una instalación independiente para una única organización (*single-tenant*), mientras que Bee Cuore ofrece capacidades de plataforma multi-tenant y servicios comerciales asociados.

> **Estado del proyecto:** este repositorio inicia la documentación funcional y arquitectónica de Bee Cuore Lite. Las decisiones de producto, las capacidades heredadas de Bee Cuore y las funciones pendientes de implementación se identificarán por separado. La documentación no implica que una capacidad esté implementada.

## Principios

- **Una organización por instalación.** Una instalación Lite pertenece a una única organización, que puede tener varios usuarios.
- **Autogestionado.** La organización instala y administra Lite en su propio servidor.
- **Extensible.** Lite debe permitir instalar y utilizar módulos compatibles.
- **Compatibilidad del ecosistema.** El motor, el contrato de módulos, las APIs y el SDK deben mantener compatibilidad con Bee Cuore.
- **Sin recortes artificiales.** Las diferencias comerciales no deben romper el funcionamiento del motor ni impedir que un módulo compatible funcione en Lite.
- **Evolución transparente.** Las diferencias entre Lite y Bee Cuore deben estar expresadas como capacidades de plataforma y licencia, no como incompatibilidades técnicas ocultas.

## Documentación

### Producto

- [Visión general del producto](docs/00-product/product-overview.md)
- [Posicionamiento del producto](docs/00-product/product-positioning.md)
- [Bee Cuore Lite frente a Bee Cuore](docs/00-product/lite-vs-bee-cuore.md)

### Arquitectura

- [Modelo de instalación, Tenant y organización](docs/01-architecture/tenant-model.md)
- [Usuarios, roles y permisos](docs/01-architecture/users-roles-and-permissions.md)

### Gobierno de la documentación

- [Estado y criterios de documentación](docs/documentation-status.md)

## Repositorios

- [Bee Cuore Lite](https://github.com/alexandre-aparicio/bee-cuore-lite)
- [Bee Cuore](https://github.com/alexandre-aparicio/bee-cuore)

La rama de referencia técnica para esta etapa de auditoría de Bee Cuore es `agente-dos`. No debe asumirse que toda función documentada o implementada en Bee Cuore forma automáticamente parte de Lite.
