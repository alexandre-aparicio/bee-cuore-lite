# Estado de adopción documental — Paridad Bee Cuore Lite / Bee Cuore V2

- Corte: 15 de diciembre de 2026.
- Rama: `main`.
- Autoridad arquitectónica: Bee Cuore `v2`.
- **Avance documental conjunto: 100%.**
- El porcentaje no declara implementación ni paridad runtime.

## Cierre documental

Lite adopta la arquitectura compartida, contratos y fronteras de ownership definidos por Bee Cuore V2. La fase documental queda cerrada: baseline, perfiles de edición, módulos, motores, dependencias, diferencias intencionales, brechas y criterios de aceptación están registrados.

### Reglas adoptadas

- Un Tenant operativo por instalación Lite, con múltiples localizaciones dentro de él.
- Sin Control Plane multi-tenant ni Super Organization en Lite.
- Identidad, Global Account, Membership, Session Authority y bootstrap coordinado.
- Un Query Runtime y un Bee MCP Runtime comunes.
- Un Module Runtime, Durable Job Runtime y Event Delivery Runtime comunes.
- Ownership por módulo; los datos de otros owners se consultan mediante contratos.
- DTOs y eventos versionados con referencias opacas; autorización final en el owner.
- Los módulos compartidos se desarrollan una vez y se aceptan en ambos perfiles.

## Evidencia de cobertura

La auditoría normativa V2 incluye un inventario estático de 79/79 fuentes en 29 raíces bajo `src/plugins/`, con clasificación de ownership, persistencia, MCP y superficies legacy. Consulta [auditoría final de cobertura](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/final-module-source-coverage-audit.md).

## Trabajo trasladado a implementación

- Resolver solapamientos legacy y accesos cross-owner directos.
- Migrar consumidores MCP legacy al contrato común.
- Consolidar Module Runtime y separar AI Providers del MCP Runtime.
- Completar auditoría de callsites, colecciones dinámicas, índices, workers e imports fuera del alcance del barrido de fuentes.
- Localización del runtime Lite: `main` y diez ramas de feature inspeccionadas; ninguna contiene fuentes runtime. La conformidad queda bloqueada hasta identificar la fuente real fuera de este repositorio documental. Ver [resultado de localización](./lite-runtime-repository-discovery.md).
- Ejecutar tests, builds y aceptación solo en una fase posterior con autorización.

El repositorio `bee-cuore-lite/main` inspeccionado es documental; no acredita el árbol de software/runtime Lite. Por tanto, **100% documental no significa 100% de código implementado ni paridad funcional**. No se modificó código ni se ejecutaron tests, builds, migraciones, Actions o workflows.
