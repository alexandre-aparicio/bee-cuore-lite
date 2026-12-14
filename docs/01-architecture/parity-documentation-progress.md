# Estado de adopción documental — Paridad Bee Cuore Lite / Bee Cuore V2

- Corte: 14 de diciembre de 2026.
- Rama: main.
- Autoridad arquitectónica: Bee Cuore v2.
- Tipo: seguimiento documental; no es una declaración de implementación.

## Avance de la fase documental

La fase conjunta registra **80% de avance documental** según el cálculo ponderado publicado en Bee Cuore V2: [estado de fase y metodología](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/parity-documentation-progress.md).

El porcentaje excluye deliberadamente la conformidad de implementación/runtime. El repositorio bee-cuore-lite inspeccionado contiene documentación de producto y arquitectura; no acredita fuentes de runtime. Esto no demuestra que no exista software en otro repositorio.

## Adopciones documentales de Lite

- Un único Tenant operativo por instalación y múltiples localizaciones dentro de él.
- Sin Control Plane multi-tenant, Super Organization ni Tenant default ficticio para identidad de plataforma.
- Identidad, Global Account, Membership, Session Authority y bootstrap coordinado.
- Un único Query Runtime y Bee MCP Runtime.
- Un único Durable Job Runtime y Event Delivery Runtime.
- Ownership por módulo y contratos cross-owner.
- Persistencia, concurrencia, idempotencia, outbox e invariantes.
- Marketplace, Connected Devices y Time Tracking.
- Contratos comunes API/DTO, errores, eventos, Tool Provider y Bee MCP Client.

## Pendiente

1. Terminar el inventario documental exhaustivo de módulos, colecciones, endpoints, DTOs, eventos, tools, workers e imports dinámicos.
2. Completar la matriz final de owners, dependencias, contratos y criterios de aceptación.
3. Identificar el árbol de software/runtime Lite, si se encuentra en un repositorio separado, para auditar implementación en una fase distinta.
4. Mantener el mismo contrato y los mismos motores al desarrollar cada capacidad compartida en ambas ediciones.

El 80% expresa avance de documentación/auditoría, no 80% de código implementado ni 80% de paridad funcional. No se modificó código ni se ejecutaron tests, builds, migraciones, Actions o workflows.
