# Matriz de cobertura de módulos — adopción Lite

La fase de definición e inventario documental está cerrada al 100%. La matriz normativa, la cobertura de 79/79 fuentes de plugin V1 y los gaps que pasan a implementación se encuentran en:

- [Auditoría final de cobertura de fuentes](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/final-module-source-coverage-audit.md).
- [Matriz normativa de cobertura y gates](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/module-coverage-and-audit-gates.md).

Lite adopta todos los bounded contexts y las fronteras de ownership que correspondan a su catálogo de capacidades. Los módulos de Control Plane SaaS (Platform Admin, Super Organization y provisioning multi-tenant) no se distribuyen como capacidades operativas Lite; esto no crea variantes de los runtimes compartidos.

Cada módulo Lite debe cumplir:
- owner único de agregado/colección;
- Query Runtime único para toda persistencia;
- Tool Provider Contract / Bee MCP Client para MCP;
- Module Runtime único para manifests y lifecycle;
- Durable Job Runtime y Event Delivery Runtime comunes;
- DTOs y eventos con referencias opacas;
- autorización final del owner;
- scope de Tenant único derivado por servidor y múltiples localizaciones dentro del Tenant.

El cierre documental no certifica implementación Lite. El repositorio `bee-cuore-lite/main` inspeccionado es documental y no contiene fuentes runtime reconocibles. La paridad de implementación sigue sin demostrarse.
