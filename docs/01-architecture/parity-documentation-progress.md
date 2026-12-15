# Estado de adopción documental — Paridad Bee Cuore Lite / Bee Cuore V2

- Corte: 15 de diciembre de 2026.
- Rama: main.
- Autoridad arquitectónica: Bee Cuore v2.
- Tipo: seguimiento documental; no es una declaración de implementación.

## Avance de la fase documental

La fase conjunta registra **90% de avance documental** según el cálculo ponderado publicado en Bee Cuore V2: [estado de fase y metodología](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/parity-documentation-progress.md).

El avance incluye inventario estático del árbol V1, catálogo de módulos/superficies, inspección de entrypoints adicionales, matriz de cobertura y adopción Lite de los contratos. El 90% excluye deliberadamente la conformidad de implementación/runtime.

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
- Bee Access, Bee Personal Area, Company Cloud Storage, Mail, Google Maps y Module Runtime bajo las mismas fronteras de ownership y runtimes.

## Pendiente

1. Completar inspección de todos los archivos, endpoints, DTOs, eventos, tools, workers e imports dinámicos.
2. Completar inventario de colecciones, índices, TTL, transacciones y callsites.
3. Resolver formalmente las superficies legacy que se solapan con owners actuales.
4. Identificar el árbol de software/runtime Lite, si se encuentra en un repositorio separado, para auditar implementación en una fase distinta.
5. Mantener el mismo contrato y los mismos motores al desarrollar cada capacidad compartida en ambas ediciones.

El 90% expresa avance de documentación/auditoría, no 90% de código implementado ni 90% de paridad funcional. El repositorio bee-cuore-lite inspeccionado contiene documentación y no acredita fuentes de runtime. No se modificó código ni se ejecutaron tests, builds, migraciones, Actions o workflows.
