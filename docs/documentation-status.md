# Estado de documentación y desarrollo

## Propósito

Este repositorio documenta Bee Cuore Lite y coordina su construcción. Debe distinguir con precisión entre estrategia, decisiones globales, especificaciones de funcionalidades e implementación comprobada.

## Organización del trabajo

### Rama `main`

Contiene la documentación global y transversal:
- visión y posicionamiento del producto;
- diferencias generales entre Lite y Bee Cuore;
- principios arquitectónicos comunes;
- gobierno de documentación;
- índice y estado de las funcionalidades.

No debe acumular especificaciones detalladas de funcionalidades en desarrollo.

### Ramas `feat/*`

Cada funcionalidad tiene su propia rama. En ella se mantiene:
- objetivo y alcance;
- requisitos funcionales;
- diseño y decisiones técnicas;
- dependencias con otras funcionalidades;
- auditoría de Bee Cuore;
- plan paso a paso de implementación;
- pruebas y criterios de aceptación;
- estado real del trabajo.

Una funcionalidad se integra en `main` mediante PR cuando cumple sus criterios de salida. No se mezclan funcionalidades independientes en una misma rama salvo que exista una dependencia técnica justificada.

## Estados de documentación

- **Decisión global:** definición transversal acordada para el producto.
- **Decisión de funcionalidad:** definición acordada dentro de una rama `feat/*`.
- **Principio arquitectónico:** regla que guía el diseño técnico.
- **Propuesta:** enfoque recomendado todavía revisable.
- **Pendiente:** tema que necesita análisis o decisión.
- **En construcción:** implementación en curso, aún no terminada.
- **Implementado y verificado:** existe en código y se ha comprobado con pruebas o revisión identificable.
- **Implementado en Bee Cuore:** existe en el repositorio comercial, pero no se debe asumir que existe en Lite.
- **No implementado:** se ha comprobado que todavía no está disponible.

No se utilizará «implementado» basándose únicamente en una hoja de ruta, una conversación o una intención de diseño.

## Fuentes de referencia

- Repositorio Lite: https://github.com/alexandre-aparicio/bee-cuore-lite
- Repositorio comercial: https://github.com/alexandre-aparicio/bee-cuore
- Rama de referencia auditada de Bee Cuore: `agente-dos`.

La auditoría inicial de esa rama se realizó sobre el árbol con SHA `e98125e70de639fab2b447b01b28d4eabe0f1921`. Los archivos principales revisados para el modelo de organización fueron:
- `src/core/tenant-context.ts`
- `src/core/role-policy.ts`
- `src/core/permission-catalog.ts`
- `src/plugins/organizations/organizations.plugin.ts`
- `src/plugins/auth/auth.plugin.ts`
- `docs/platform-superadmin.md`
- `docs/plugin-marketplace.md`

La rama `main` de Bee Cuore no se utilizará como referencia para las decisiones de esta etapa salvo indicación expresa.

## Estándar tecnológico global

- `docs/00-product/technology-stack.md`: inventario de versiones, imágenes y servicios observados en Bee Cuore `agente-dos`; reglas de compatibilidad backend y Native Federation; proceso de compilación/empaquetado de módulos y riesgos de fuentes duplicadas de versión; discrepancia detectada con el ADR histórico de federación. Pendiente de auditoría del VPS y de verificar la madurez real de CI; no representa una actualización del código.

## Arquitectura transversal de módulos

- `docs/01-architecture/module-ecosystem.md`: **documento canónico del sistema universal de módulos**. Consolida la auditoría de las ramas recientes de Bee Cuore, separa diseño/código/pruebas/aceptación, unifica conceptualmente módulos nativos y paquetes, define manifiesto, capacidades, dependencias, extensiones, confianza/firma/certificación, entitlements, frontend/backend, ciclo de vida durable, migraciones, recuperación, seguridad y criterios de aceptación. Incluye hashes de los archivos de código contrastados. **Estado:** especificación consolidada para Lite; decisiones de v1 e implementación pendientes. No implica que el motor esté implementado ni que las pruebas de Bee Cuore se hayan ejecutado en esta revisión.

## Estado actual de Lite

Documentación global en `main`:
- visión general;
- posicionamiento;
- comparación entre ediciones;
- criterios de gobierno y estado.

Primera funcionalidad documentada:
- `feat/tenant-organization-model`: especificación del modelo single-tenant, organización, membership, roles y plan de construcción.

La especificación de una funcionalidad no certifica que esté implementada.

## Funcionalidades en especificación

- `feat/tenant-organization-model`: modelo single-tenant, organización, membership y roles.
- `feat/module-engine`: especificación del motor universal. Incluye el plan de implementación, contrato propuesto del manifiesto v1 (`module-manifest-v1.md`) y contrato del runtime/registro universal (`module-runtime-contract.md`): descriptor normalizado, estados, capacidades versionadas, permisos por edición, carga y límites de seguridad. En curso; falta ratificar decisiones pendientes, publicar schema ejecutable y convertir capacidades en servicios probados. No implica implementación en Lite.
- `feat/template-engine`: auditoría de la rama `agente-dos` de Bee Cuore y especificación basada exclusivamente en su motor nuevo de templates (`docs/features/template-engine/template-engine-architecture.md`). Documenta targets public/dashboard, manifiestos y registro, composición nativa Aura/Aura Unstyled/Obsidian, configuración declarativa de header/sidebar y páginas, componentes compartidos, apariencia, selección, preview, persistencia y límites entre presentación y dominio. En curso; falta inventariar las superficies/páginas definitivas de Lite y ratificar las decisiones v1. No implica implementación en Lite.

## Siguientes funcionalidades a especificar

El orden debe respetar dependencias arquitectónicas:
1. Identidad, cuentas y autenticación.
2. Modelo de Tenant, organización y pertenencias (en curso).
3. Roles, permisos y autorización (integrados en la fundación organizativa, sujetos a validación).
4. Marketplace, entitlements y límites de licenciamiento.
5. Instalación, actualización y recuperación (detalladas como parte del motor; pendiente ratificar el alcance comercial).
6. Firma, confianza y certificación (contratos compartidos; decisiones Lite pendientes).
7. APIs, SDK y compatibilidad.

El orden puede ajustarse tras la auditoría técnica y el análisis de dependencias.

## Criterio de calidad

No se copiará documentación de Bee Cuore automáticamente. Cada rama debe auditar la rama `agente-dos`, reutilizar los contratos comunes, documentar simplificaciones Lite y excluir solo las capacidades de plataforma que no correspondan.

Toda afirmación técnica relevante debe vincularse a código, pruebas o documentación de referencia. Cuando falte evidencia, se marcará como pendiente.
