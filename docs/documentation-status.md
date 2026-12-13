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

Funcionalidades con documentación en ramas independientes:
- `feat/tenant-organization-model`: especificación del modelo single-tenant, organización, membership y roles.
- `feat/identity-and-accounts`: especificación transversal `docs/01-architecture/identity-and-accounts.md` y plan `docs/features/identity-and-accounts/implementation-plan.md`. Cubre cuenta local, bootstrap Owner, autenticación, sesiones, contraseñas, MFA, recuperación, identidades externas y auditoría. En curso; decisiones operativas pendientes y contrato de bootstrap coordinado con Tenant por cerrar. No implica implementación en Lite.

La especificación de una funcionalidad no certifica que esté implementada.

## Funcionalidades en especificación

- `feat/tenant-organization-model`: modelo single-tenant, organización, membership y roles.
- `feat/module-engine`: especificación del motor universal. Incluye el plan de implementación, contrato propuesto del manifiesto v1 (`module-manifest-v1.md`) y contrato del runtime/registro universal (`module-runtime-contract.md`): descriptor normalizado, estados, capacidades versionadas, permisos por edición, carga y límites de seguridad. En curso; falta ratificar decisiones pendientes, publicar schema ejecutable y convertir capacidades en servicios probados. No implica implementación en Lite.
- `feat/identity-and-accounts`: identidad, cuentas y autenticación, con especificación y plan existentes. No debe volver a documentarse como una feature nueva; las tareas siguientes deben limitarse a cerrar decisiones pendientes y dependencias con Tenant.
- `feat/installation-operations`: auditoría y especificación del ciclo operativo del producto completo (instalación, actualización del core, backup/restore, recuperación, healthchecks y diagnóstico). Excluye bootstrap de identidad y lifecycle de módulos para evitar duplicaciones. Ya documenta almacenamiento/secretos, contrato global de migraciones del core (registro, checksums, lease, checkpoints, preflight y recuperación), manifiesto de release, publicación inmutable, actualización controlada y matriz de fallos. En curso; quedan por decidir perfil de despliegue, herramienta de mantenimiento, registro/firma de artefactos, backup coordinado, RPO/RTO y política de distribución. No implica implementación en Lite.
- `feat/template-engine`: auditoría de la rama `agente-dos` de Bee Cuore y especificación basada exclusivamente en su motor nuevo de templates (`docs/features/template-engine/template-engine-architecture.md`). Documenta targets public/dashboard, manifiestos y registro, composición nativa Aura/Aura Unstyled/Obsidian, configuración declarativa de header/sidebar y páginas, componentes compartidos, apariencia, selección, preview, persistencia y límites entre presentación y dominio. En curso; falta inventariar las superficies/páginas definitivas de Lite y ratificar las decisiones v1. No implica implementación en Lite.

## Siguientes bloques de trabajo

No se volverán a crear documentos para materias ya cubiertas. Antes de abrir una feature nueva se comprobará su cobertura en las especificaciones existentes.

- Identidad, cuentas y autenticación: ya documentada en `feat/identity-and-accounts`; pendiente cerrar las decisiones operativas y coordinar el bootstrap con Tenant.
- Motor de módulos: el documento canónico ya incluye manifiesto, lifecycle, instalación/actualización de módulos, jobs durables, migraciones, recuperación, entitlements y trust/firma/certificación a nivel de contrato.
- Motor de templates: documentado en `feat/template-engine` usando exclusivamente el motor nuevo de Bee Cuore.
- **Bloque en curso:** `feat/installation-operations` ya contiene auditoría de despliegue y almacenamiento de Bee Cuore `agente-dos`, contrato de migraciones globales del core y flujo de publicación/actualización de releases. No volver a documentar estos contratos desde cero. Continuar con el diseño del backup coordinado de base de datos/archivos/paquetes/claves, restore drill, RPO/RTO y cierre de decisiones operativas.
- Marketplace comercial, distribución y licenciamiento: solo abrir una especificación propia si la auditoría detecta requisitos de producto que no estén ya cubiertos por el contrato de módulos; no duplicar entitlements ni firma.
- APIs, SDK y compatibilidad: pendiente de definir tras cerrar los contratos de identidad, módulos y operación.

El orden puede ajustarse tras la auditoría técnica y el análisis de dependencias.

## Criterio de calidad

No se copiará documentación de Bee Cuore automáticamente. Cada rama debe auditar la rama `agente-dos`, reutilizar los contratos comunes, documentar simplificaciones Lite y excluir solo las capacidades de plataforma que no correspondan.

Toda afirmación técnica relevante debe vincularse a código, pruebas o documentación de referencia. Cuando falte evidencia, se marcará como pendiente.
