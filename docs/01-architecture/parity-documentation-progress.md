# Estado de adopción documental — Paridad Bee Cuore Lite / Bee Cuore V2

- Corte: 15 de diciembre de 2026.
- Rama: `main`.
- Autoridad arquitectónica: Bee Cuore `v2`.
- **Arquitectura y fases:** especificadas y adoptadas.
- **Reconciliación documental de fuentes:** pendiente de cierre global.
- **Plan detallado de desarrollo:** publicado y adoptado; implementación pendiente.
- Este estado no declara implementación ni paridad runtime. El 100% documental global no se certifica mientras existan fuentes pendientes y el runtime Lite no esté identificado.

## Plan de ejecución adoptado

Lite adopta el desarrollo por fases coordinadas. Cada fase debe implementarse, auditarse y desplegarse en Lite y Bee Cuore V2 antes de cerrar el gate conjunto.

- [Plan maestro de desarrollo paralelo y fases](./parallel-development-execution-plan.md).
- [Plan normativo completo en Bee Cuore V2](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/parallel-development-execution-plan.md).
- [Fase 0 — Docker y arquitectura descentralizada](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/phase-0-infrastructure-and-docker.md).
- [Fase 1 — Core mínimo y Template Runtime](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/phase-1-core-template-runtime.md).
- [Gates de auditoría y despliegue](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/phase-audit-and-release-gates.md).

## Reglas Lite

- Una instalación Lite tiene exactamente un Tenant operativo y puede tener varias localizaciones dentro de él.
- No se crea un segundo Tenant para representar localizaciones.
- No se crea Super Organization ni Tenant ficticio para simular operaciones SaaS de plataforma.
- Identidad, sesión, autorización, ACL y masking siguen los contratos compartidos.
- Template Runtime, Query Runtime, Bee MCP Runtime, Module Runtime, Durable Job Runtime y Event Delivery Runtime siguen contratos comunes.
- Las diferencias de catálogo y despliegue se expresan mediante Edition Profile y capacidades, nunca mediante forks de runtimes.

## Cierre de fase

Una fase solo se cierra cuando:
1. todos los requisitos asignados tienen evidencia;
2. Lite supera su auditoría;
3. Bee Cuore V2 supera su auditoría;
4. las diferencias están justificadas y autorizadas;
5. ambos servicios están desplegados y verificados;
6. existe acta de cierre y decisión de avanzar.

Los tests, builds, Actions, workflows, migraciones y despliegues destructivos requieren autorización expresa. El cierre documental no certifica el runtime Lite; el repositorio y las ramas auditadas anteriormente eran documentales y la fuente de código ejecutable debe verificarse antes de implementar.
