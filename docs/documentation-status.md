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

La documentación de funcionalidades se mantiene en ramas independientes. La presencia de una especificación no implica que la funcionalidad esté implementada en Lite.

### Funcionalidades documentadas

- `feat/tenant-organization-model`: modelo single-tenant, organización, membership y roles Lite (Owner, Admin, Member y Guest). Especificación documental; pendiente cerrar dependencias con el bootstrap de identidad. No implica implementación.
- `feat/identity-and-accounts`: `docs/01-architecture/identity-and-accounts.md` y `docs/features/identity-and-accounts/implementation-plan.md`. Cubre cuenta local, bootstrap Owner mediante `OWNER_USERNAME` y `OWNER_PASSWORD`, autenticación, sesiones, contraseñas, MFA, recuperación, identidades externas y auditoría. Especificación documental; quedan decisiones operativas y coordinación final con Tenant. No implica implementación.
- `feat/module-engine`: manifiesto v1, runtime/registro universal, capacidades, dependencias, permisos, lifecycle, instalación/actualización, jobs durables, migraciones, recuperación, trust/firma/certificación y entitlements. El documento canónico transversal es `docs/01-architecture/module-ecosystem.md`; las especificaciones de detalle están en `docs/features/module-engine/`. Especificación consolidada; faltan ratificar decisiones v1, schema ejecutable y servicios/pruebas de Lite. No implica implementación.
- `feat/template-engine`: `docs/features/template-engine/template-engine-architecture.md`. Especificación basada exclusivamente en el motor nuevo de templates de Bee Cuore. Cubre targets public/dashboard, manifests, registro, composición, configuración declarativa de header/sidebar y páginas, componentes compartidos, apariencia, selección, preview y persistencia. Quedan por inventariar las superficies definitivas de Lite y ratificar decisiones v1. No implica implementación.
- `feat/communications-realtime`: auditoría estática ampliada de HTTP, event bus, WebSocket de notificaciones/mensajes y SSE de templates; inventario de eventos de plugins de primera parte, cobertura de pruebas existentes, consumidores frontend y límites del runtime de paquetes dinámicos. Se documentó la incidencia potencial de namespace en `messages.realtime`, pendiente de confirmación dinámica. Se redactó una propuesta v1: HTTP para comandos/consultas, SSE para push unidireccional, snapshots HTTP para recuperación, WebSocket y replay genérico diferidos, y adaptador compartido requerido antes de escalar a varias instancias. Estado: propuesta arquitectónica v1 pendiente de ratificación; verificaciones dinámicas de namespace/revocación y búsqueda de usos indirectos siguen pendientes. No implica implementación en Lite.
- `feat/installation-operations`: `docs/features/installation-operations/installation-operations-architecture.md` y `implementation-plan.md`. Especificación avanzada del ciclo operativo del producto completo. Incluye auditoría de despliegue y almacenamiento, estrategia portable de Compose a cloud, adaptador de almacenamiento de archivos, estado compartido y multi-instancia, sesiones, caché, realtime local, workers/jobs, migraciones globales del core, publicación/actualización de releases y backup coordinado. No implica implementación ni validación operativa.

### Estado detallado de instalación y operación

En `feat/installation-operations` ya están documentados los siguientes contratos y auditorías:

- Instalación inicial y propuesta de perfil Compose single-host, sin fijar requisitos mínimos de hardware ni cerrar el perfil soportado.
- Evolución de despliegue hacia AWS/Azure: portabilidad, backend sin estado local obligatorio, almacenamiento desacoplado, coordinación multi-instancia y servicios gestionados. No se ha elegido proveedor ni orquestador.
- Files: auditoría del servicio de referencia y propuesta de separación entre servicio de dominio, repositorio de metadatos y adaptador binario. Faltan ports/adaptadores concretos y pruebas de contrato.
- Estado compartido: sesiones persistidas, caché no autoritativa, realtime/event bus local y workers con jobs persistidos/leases. Los requisitos de multi-instancia están documentados; el contrato específico de comunicaciones y entrega realtime se desarrolla en `feat/communications-realtime`.
- Migraciones globales del core: descriptor, registro persistente, checksums, lease, preflight, checkpoints, compatibilidad y estrategias de recuperación. Falta elegir e implementar la interfaz/herramienta operativa.
- Releases: manifiesto inmutable, procedencia, integridad, pipeline de publicación, promoción y actualización controlada. Faltan decisiones de política y su implementación.
- Backup coordinado: unidad de recuperación de base de datos, archivos, paquetes, configuración y secretos; barrera de escritura, manifiesto, checksums y verificación. La copia fría coordinada es un candidato provisional, no una decisión cerrada. Faltan herramienta concreta, destino, política, RPO/RTO y restore drill real.
- Diagnóstico y cierre: healthchecks, observabilidad y procedimientos están especificados parcialmente; faltan implementación y pruebas operativas.

La auditoría de referencia se realizó sobre Bee Cuore, rama `agente-dos`. Los archivos y SHA inspeccionados están registrados en los documentos de cada feature. No se ejecutaron scripts, builds, backups, restores, pruebas ni CI durante estas auditorías.

## Siguientes bloques de trabajo

No se volverán a crear documentos para materias ya cubiertas. Antes de abrir una feature nueva se comprobará su cobertura en las especificaciones existentes.

1. **Comunicaciones y tiempo real — especificación v1 documental cerrada:** `feat/communications-realtime` contiene auditoría estática de eventos, transportes, consumidores frontend, límites de paquetes y pruebas existentes. Recomendación v1: HTTP para comandos/consultas, SSE para push unidireccional, snapshot HTTP para recuperación, WebSocket y replay genérico aplazados y adaptador compartido antes de multi-instancia. La revocación SSE de templates y los límites de tickets/conexiones sí tienen cobertura en la referencia. El mismatch `messages.realtime` está confirmado estáticamente, pero no reproducido en prueba; tampoco se ha probado cierre de WebSockets ni se ha instrumentado cada bundle externo. Esas comprobaciones quedan como criterios de aceptación si se implementa, no como trabajo pendiente para cerrar la especificación. No implementado en Lite.
2. **Contratos de API y SDK:** pendiente. Definir después de revisar los contratos HTTP, capacidades y servicios de módulos, evitando duplicar el manifiesto/runtime.
3. **Revisión de coherencia arquitectónica:** pendiente. Contrastar identidad, Tenant, módulos, templates, almacenamiento, comunicaciones e instalación para detectar responsabilidades duplicadas o contratos incompatibles.

### Límites de alcance y no duplicación

- Identidad, cuentas y autenticación no se volverán a especificar como una feature nueva; solo se cerrarán decisiones y dependencias pendientes.
- El motor de módulos ya cubre manifiesto, lifecycle, instalación/actualización, jobs durables, migraciones de módulos, recuperación, entitlements y trust/firma/certificación.
- El motor de templates se documenta usando exclusivamente el motor nuevo de Bee Cuore.
- Instalación y operación no redefinirá bootstrap de Owner, Tenant ni lifecycle de módulos.
- La sección de estado compartido ya existe en instalación y operación. El trabajo de comunicaciones deberá completarla sin repetir sesiones, caché o jobs.
- Marketplace, distribución y licenciamiento solo tendrán especificación propia si aparecen requisitos de producto no cubiertos por el contrato de módulos.

El orden puede ajustarse tras la auditoría técnica y el análisis de dependencias.

## Criterio de calidad

No se copiará documentación de Bee Cuore automáticamente. Cada rama debe auditar la rama `agente-dos`, reutilizar los contratos comunes, documentar simplificaciones Lite y excluir solo las capacidades de plataforma que no correspondan.

Toda afirmación técnica relevante debe vincularse a código, pruebas o documentación de referencia. Cuando falte evidencia, se marcará como pendiente.
