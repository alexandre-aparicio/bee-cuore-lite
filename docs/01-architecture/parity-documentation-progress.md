# Estado de adopción documental — Paridad Bee Cuore Lite / Bee Cuore V2

- Corte: 16 de diciembre de 2026.
- Rama: `main`.
- Autoridad arquitectónica: Bee Cuore `v2`.
- **Arquitectura y fases:** especificadas y adoptadas.
- **Reconciliación documental de fuentes:** pendiente de cierre global.
- **Plan detallado de desarrollo:** publicado y adoptado; implementación parcial acreditada en el backend de Template Runtime.
- **Template Runtime Lite:** backend independiente localizado e implementado parcialmente; frontend/renderer/CSS runtime no presentes en el repositorio.
- Este estado no declara paridad runtime ni cierre de Fase 1. El 100% documental global no se certifica mientras existan fuentes pendientes.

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
- Los motores se alinean por contratos; Lite mantiene implementaciones independientes y no comparte core/código con Cuore. El backend Template Runtime ya existe parcialmente en Lite; Query Runtime, Bee MCP Runtime, Module Runtime, Durable Job Runtime y Event Delivery Runtime siguen pendientes de acreditación de implementación en este corte.
- Las diferencias de catálogo y despliegue se expresan mediante Edition Profile y capacidades, nunca mediante forks de runtimes.

## Cierre de fase

Una fase solo se cierra cuando:
1. todos los requisitos asignados tienen evidencia;
2. Lite supera su auditoría;
3. Bee Cuore V2 supera su auditoría;
4. las diferencias están justificadas y autorizadas;
5. ambos servicios están desplegados y verificados;
6. existe acta de cierre y decisión de avanzar.

Auditoría de código del 16-12-2026: bee-cuore-lite/main contiene src/template-runtime/ con manifests built-in, registry, catálogo, validador y rutas HTTP. No contiene frontend, renderer, loader CSS ni assets visuales. Los tests, builds, Actions, workflows, migraciones y despliegues destructivos requieren autorización expresa. El backend parcial no certifica paridad runtime ni cierre de Fase 1.
