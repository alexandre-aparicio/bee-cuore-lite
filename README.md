# Bee Cuore Lite

Bee Cuore Lite es la edición autogestionada y gratuita de Bee Cuore. Está orientada a una organización que instala y opera su propio entorno en infraestructura bajo su control.

Lite comparte con Bee Cuore el enfoque de plataforma extensible y el contrato técnico de módulos. Su diferencia principal es el modelo de despliegue y explotación: Lite funciona como una instalación independiente para una única organización (*single-tenant*), mientras Bee Cuore ofrece capacidades de plataforma multi-tenant y servicios comerciales asociados.

> **Estado:** este repositorio documenta el producto, sus principios y la construcción progresiva de sus funcionalidades. La documentación no implica que una capacidad esté implementada.

## Principios globales

- **Una organización por instalación.** Una instalación Lite corresponde a una organización y puede tener varios usuarios.
- **Autogestionado.** La organización instala y administra Lite en su propio servidor.
- **Extensible.** Lite permite instalar y utilizar módulos compatibles.
- **Compatibilidad del ecosistema.** El motor, el contrato de módulos, las APIs y el SDK deben mantener compatibilidad con Bee Cuore.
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
- [Estado de documentación](docs/documentation-status.md)

## Desarrollo por funcionalidades

Cada funcionalidad se trabaja en su propia rama `feat/*`. La rama contiene la especificación, decisiones particulares, dependencias, plan de construcción, pruebas y criterios de aceptación.

Las ramas de funcionalidad se integran en `main` mediante revisión cuando están terminadas. No se considera implementada una funcionalidad solo porque exista su especificación.

### Funcionalidades en curso
- [Modelo de Tenant y organización — rama feat/tenant-organization-model](https://github.com/alexandre-aparicio/bee-cuore-lite/tree/feat/tenant-organization-model)

## Repositorios de referencia

- [Bee Cuore Lite](https://github.com/alexandre-aparicio/bee-cuore-lite)
- [Bee Cuore](https://github.com/alexandre-aparicio/bee-cuore)

La rama de referencia técnica para esta etapa de auditoría de Bee Cuore es `agente-dos`. No debe asumirse que toda función documentada o implementada en Bee Cuore forma automáticamente parte de Lite.
