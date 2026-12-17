# Estado de adopción documental — Paridad Bee Cuore Lite / Bee Cuore V2

- Corte: 16 de diciembre de 2026.
- Rama: `main`.
- Autoridad arquitectónica: Bee Cuore `v2`.
- **Arquitectura y fases:** especificadas y adoptadas.
- **Reconciliación documental de fuentes:** pendiente de cierre global.
- **Plan detallado de desarrollo:** publicado y adoptado; implementación parcial acreditada en el backend de Template Runtime.
- **Template Runtime Lite:** backend independiente y primera capa visual CSS implementados; runtime de navegador para skins y apariencia incorporado; renderer dinámico y conexión a sesión pendientes.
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

Auditoría de código del 16-12-2026: bee-cuore-lite/main contiene backend Template Runtime, tres assets CSS de paquete, endpoint de assets versionados y un módulo de navegador independiente para carga/sustitución CSS y apariencia. No contiene renderer dinámico de componentes ni shell frontend. Los tests, builds, Actions, workflows, migraciones y despliegues requieren autorización expresa; el estado estático no certifica ejecución ni cierre de Fase 1.


## Medición verificable del Template Runtime — 16-12-2026

Para evitar porcentajes subjetivos, se usa una rúbrica fija de 12 hitos de igual peso, comprobados por inspección estática de los árboles fuente y de la integración en src/index.ts:

1. Contrato de manifest.
2. Registry con copia y congelación profunda.
3. Manifests built-in.
4. Catálogo Core de componentes.
5. Validador acotado de composición y slots.
6. Endpoints HTTP montados en el servidor.
7. Paquetes frontend de templates.
8. Carga/sustitución controlada de CSS.
9. Servicio de apariencia.
10. Renderer dinámico recursivo de composición.
11. Lifecycle y selección persistente.
12. Verificación de ejecución/build/navegador.

**Resultado estático auditado:** Bee Cuore V2 cumple 9/12 hitos completos (75%); Bee Cuore Lite cumple 6/12 (50%). Lite contiene avances parciales en assets CSS, catálogo visual y módulo de navegador, pero no existe shell/frontend que los cargue ni integración con la sesión autenticada; por eso los hitos 7–9 no se cuentan como completos. Seis de los siete ficheros backend centrales comparados tienen SHA idéntico; `template-routes.ts` es una extensión Lite para servir catálogo visual y CSS.

**No significa:** no es porcentaje global del producto, ni certifica calidad visual, build, tests o funcionamiento en navegador. Los hitos 10–12 siguen pendientes en ambas ediciones. En Lite, los hitos 7–9 tienen código parcial pero no integración funcional. No se ejecutaron builds, tests, typechecks, Actions, workflows ni despliegues.

**Criterio para igualar:** no duplicar código de Cuore dentro de Lite. Completar en Lite el renderer dinámico de componentes y conectar el scope de apariencia a la sesión autenticada; después cerrar lifecycle persistente y verificación en ambas ediciones.


## Actualización normativa — FIX Lite (2026-12-17)

El porcentaje y los estados históricos de esta matriz no representan la paridad funcional actual. La referencia vigente para cerrar brechas de implementación es [FIX Lite — cierre de paridad](fix-lite-parity.md), con backlog numerado A01–E06 y criterios de aceptación. Las fuentes históricas que describen un core compartido, una entidad Organization separada o la ausencia de runtime Lite han sido corregidas mediante addenda normativas. El progreso se mide por puntos de código verificados, no por documentos redactados.
