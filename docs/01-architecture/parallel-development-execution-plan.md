# Plan de ejecución paralelo — Bee Cuore Lite

- **Estado:** adopción normativa para Lite.
- **Autoridad de contratos y arquitectura:** Bee Cuore V2.
- **Principio:** un core, los mismos runtimes y contratos; perfil Lite de instalación single-tenant.

## 1. Regla de sincronización

Lite participa en las mismas fases, entregables, criterios de aceptación y auditorías que Bee Cuore V2. Ninguna fase se considera cerrada hasta que ambos productos hayan implementado la capacidad, superado la auditoría y estén desplegados y verificados.

La especificación maestra y los detalles normativos se mantienen en [Bee Cuore V2 — plan maestro](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/parallel-development-execution-plan.md).

## 2. Secuencia adoptada

| Fase | Alcance Lite | Condición de aceptación |
|---|---|---|
| 0 | VPS/Docker, storage, registry, perfiles de despliegue y diseño multi-nodo | Despliegue reproducible, recursos y persistencia auditados |
| 1 | Core mínimo y Template Runtime | Runtime común y templates de referencia operativos |
| 2 | Bootstrap, Edition Profile, identidad y un Tenant | Exactamente un Tenant; múltiples localizaciones |
| 3 | Seguridad y autorización | Policies, ACL y owner enforcement equivalentes |
| 4 | Persistencia y Query Runtime | Contrato común, masking y consultas autorizadas |
| 5 | Eventos y Durable Job Runtime | Idempotencia, fencing, retries y recuperación |
| 6 | Module Runtime | Mismo lifecycle, manifests y compatibilidad |
| 7 | Bee MCP Runtime y AI Providers | Mismo contrato para todos los consumers/providers |
| 8 | Servicios transversales | Mismos contratos/ownership; catálogo Lite según capabilities |
| 9 | APIs y administración local | Sin Control Plane multi-tenant ni Super Organization |
| 10 | Certificación y escalado | Auditoría integral y servicio Lite operativo |

## 3. Especificaciones normativas por fase

Los documentos detallados y sus gates están publicados en el [índice normativo de Bee Cuore V2](https://github.com/alexandre-aparicio/bee-cuore/tree/v2/docs/01-architecture/lite-cuore-parity). Lite adopta esos documentos; esta copia no crea una arquitectura alternativa.

- [Fase 0 — Docker y arquitectura descentralizada](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/phase-0-infrastructure-and-docker.md).
- [Fase 1 — Core y Template Runtime](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/phase-1-core-template-runtime.md).
- [Fase 2 — Bootstrap, identidad y tenancy](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/phase-2-bootstrap-identity-tenancy.md).
- [Adopción Lite — Fase 2, bootstrap, identidad y tenancy](./phase-2-bootstrap-identity-tenancy-adoption.md).
- [Fase 3 — Seguridad y autorización](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/phase-3-security-authorization.md).
- [Fase 4 — Persistencia y Query Runtime](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/phase-4-persistence-query-runtime.md).
- [Fase 5 — Eventos y Durable Jobs](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/phase-5-events-durable-jobs.md).
- [Fase 6 — Module Runtime](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/phase-6-module-runtime.md).
- [Fase 7 — Bee MCP Runtime y AI Providers](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/phase-7-bee-mcp-runtime-ai-providers.md).
- [Fase 8 — Servicios transversales](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/phase-8-cross-cutting-domain-services.md).
- [Fase 9 — Plataforma, APIs y Marketplace](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/phase-9-platform-control-plane-apis-marketplace.md).
- [Fase 10 — Certificación y escalado](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/phase-10-certification-scale-operations.md).
- [Gates de auditoría y despliegue](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/phase-audit-and-release-gates.md).

## 4. Restricciones Lite

- Una instalación Lite tiene exactamente un Tenant operativo y puede tener varias localizaciones dentro de él.
- No se crea un segundo Tenant para representar localizaciones.
- No se crea Super Organization ni Tenant ficticio para simular operaciones SaaS.
- Identidad, sesión, autorización, ACL y masking siguen contratos compartidos.
- Template, Query, MCP, Module, Durable Job y Event Delivery runtimes son comunes.
- Datos, credenciales y storage quedan aislados de otras instalaciones.

## 5. Matriz maestra de trazabilidad

Lite adopta la [matriz maestra de requisitos de Bee Cuore V2](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/master-requirements-traceability-matrix.md) como registro normativo de IDs, owners, fases y criterios de aceptación. Los estados de Lite deben completarse con evidencia propia; no se hereda como implementado el estado de V2.

## 6. Adopción y evidencia Lite

- [Registro de adopción de requisitos Lite](./requirements-traceability-adoption.md).
- [Matriz maestra normativa V2](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/master-requirements-traceability-matrix.md).
- [Registro de reconciliación de fuentes V2](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/source-reconciliation-register.md).

## 7. Gate conjunto

Cada fase necesita requisitos trazados, evidencia Lite y V2, auditorías separadas, diferencias justificadas, seguridad/ownership verificados, despliegues y recuperación comprobados y acta de cierre. Si Lite falla, la fase conjunta no avanza aunque V2 esté terminada.

Tests, builds, Actions, workflows, migraciones y despliegues destructivos requieren autorización expresa. El cierre documental no certifica el runtime Lite.


## 8. Compatibilidad tecnológica con V1 y VPS

Lite adopta obligatoriamente el baseline tecnológico funcional de Bee Cuore V1 como punto de partida, igual que Cuore V2. No se actualizarán MongoDB, Node.js, Angular, drivers, Nginx, Docker ni imágenes por el mero hecho de existir versiones posteriores. La referencia inicial documentada en V1 incluye MongoDB Server 9.0.4, MongoDB Node.js Driver 7.9.1, Node.js 22.22.3 para frontend build, Node `22-alpine` para backend, Angular 22.2.7, TypeScript frontend 6.0.3, RxJS 7.8.2, Fastify 5.12.8 y Nginx `nginxinc/nginx-unprivileged:alpine`. Los tags mutables y los digests reales deben contrastarse con el VPS antes de fijar o cambiar imágenes. La Fase 0 no autoriza upgrades: primero se captura el artefacto exacto que ya funciona, después se demuestra compatibilidad y solo entonces puede proponerse un cambio con rollback y autorización expresa.

La especificación detallada y el inventario de versiones están en [Fase 0 de Bee Cuore V2](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/phase-0-infrastructure-and-docker.md); Lite adopta el mismo baseline, sin mantener una matriz tecnológica divergente.


### Recolector compartido de Fase 0

Lite utiliza el mismo recolector de inventario, sin mantener una variante divergente: [Bee Cuore V2 — collect-vps-inventory.sh](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/ops/phase-0/collect-vps-inventory.sh). Se ejecuta desde el checkout V2 con `bash ops/phase-0/collect-vps-inventory.sh` en el host que se esté auditando. Es de solo lectura y no captura variables de entorno ni contenido de datos. El inventario debe recoger por separado el contexto de cada instalación Lite; compartir herramienta no significa compartir datos, credenciales ni volúmenes.


### Snapshot operativo V1 incorporado en Fase 0

La referencia concreta de Compose, Dockerfiles, Nginx y bootstrap MongoDB que debe adoptar Lite está preservada en [Bee Cuore V2 — ops/phase-0/v1-baseline](https://github.com/alexandre-aparicio/bee-cuore/tree/v2/ops/phase-0/v1-baseline). Son snapshots de V1, no un despliegue Lite ejecutable. Lite no debe mantener una copia divergente de esos contratos de infraestructura: su perfil single-tenant se aplicará sobre los mismos servicios y convenciones operativas, con configuración de edición y datos aislados.


## 7. Bloqueo de identificación del runtime ejecutable Lite

La inspección de las 11 ramas de este repositorio y de los repositorios conectados disponibles no ha identificado el runtime de software de Lite. El detalle y los recuentos están en [Auditoría de descubrimiento del repositorio runtime](./runtime-repository-discovery-audit.md). No se debe crear un motor alternativo en este repositorio documental. Antes de continuar la implementación Lite hay que confirmar el repositorio/artefacto oficial que distribuye el Core compartido, fijar rama y commit, y reconciliar contratos.

## 8. Fase 1 — adopción del catálogo común de componentes

Bee Cuore Lite adopta sin bifurcación el contrato y catálogo de componentes reutilizables definido en [Bee Cuore V2 — nomenclatura y reutilización](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/phase-1-component-naming-and-reuse.md).

La nomenclatura pública es `bee-ui-*`; los renderers, contratos, slots y manifests son compartidos. Lite no crea prefijos, componentes ni templates alternativos. Su perfil de edición solo determina disponibilidad/capacidades, nunca cambia el contrato visual.

Estado: adopción documental registrada. El runtime Lite no se considera implementado ni ejecutable hasta que se incorpore el runtime compartido y exista evidencia de ejecución en una instalación Lite.


### Evidencia de implementación compartida — Fase 1

Bee Cuore V2 ya contiene una implementación ampliada del catálogo `bee-ui-*` con 40 contratos/renderers, el Template Runtime frontend, validación backend, y tres paquetes visuales iniciales. Lite adopta esos mismos componentes y manifests; no debe crear copias ni cambiar sus identificadores.

Esta evidencia es únicamente de código en V2. No acredita todavía instalación, compilación, ejecución o despliegue en Lite. La auditoría de descubrimiento de repositorio Lite sigue siendo un bloqueo para demostrar su runtime ejecutable; hasta resolverlo, Lite mantiene la adopción normativa y no crea un runtime alternativo.


### Accesibilidad de formularios Bee UI

Lite adopta el contrato explícito `describedBy`/`invalid` de text input, textarea y select, con asociación de hints/errores desde cada página consumidora. La auditoría ha registrado que el renderer checkbox todavía no expone ese contrato ni un `id` público; debe cerrarse una sola vez en el Core compartido antes de declarar completa la accesibilidad de formularios. Véase [adopción de auditoría de accesibilidad Bee UI](./phase-1-bee-ui-accessibility-adoption.md).

### Contrato UI compartido — inventario actualizado

La adopción Lite incluye los 40 componentes reutilizables definidos por Bee Cuore V2 bajo el prefijo `bee-ui-*`: shell, topbar, sidebar, page/header/breadcrumb/title/description, search/filter/actions, form field/section/layout/actions, card/catalogue/table/list, empty/loading/error/notice/badge, dialog, pagination y notification center.

Los manifests de template deciden los componentes admitidos y la composición por página (cabecera, toolbar, vistas de catálogo y paginación). Los componentes, contratos, renderers y runtime son compartidos; Lite no crea una segunda implementación ni una nomenclatura propia.

Referencia normativa: [Bee UI component inventory](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/apps/web/src/app/ui/COMPONENTS.md) y [auditoría estática de calidad de renderers](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/phase-1-renderer-quality-audit.md).

Estado: adopción documental y contractual. No se afirma todavía build, ejecución, visualización ni despliegue en una instalación Lite.


### Actualización de catálogo — 40 componentes

El catálogo canónico se ha ampliado a 40 componentes, incluyendo controles de formulario (text input, textarea, select, checkbox), campo de solo lectura, panel, identidad de página y de tarjeta de catálogo, iconos Lucide compartidos, tabs accesibles por teclado y avatar stack. Los tres manifests de template declaran exactamente los mismos 40 IDs. Lite adopta este catálogo íntegro sin copias ni variantes.

La auditoría estática de V2 confirma 40/40 IDs en contratos, renderer registry, archivos y manifests. Esto no equivale a ejecución Lite. La instalación Lite debe consumir el mismo paquete/runtime compartido una vez que se identifique e incorpore el runtime real; sigue prohibido crear un runtime paralelo.


### Estado de adopción Fase 1 — migración de estilos de renderers (15-12-2026)

Bee Cuore V2 ha migrado en su rama normativa los 39 renderers que contenían arrays CSS locales a utilidades Tailwind con prefijo `tw:`; el renderer de iconos ya utilizaba ese estándar. Lite adopta el mismo código fuente y no debe mantener estilos ni renderers alternativos.

Este avance es evidencia de modificación de código en V2, no de ejecución Lite ni de conformidad visual certificada. Siguen pendientes la comprobación del CSS generado por Tailwind, la auditoría visual/accesibilidad/responsive en los tres paquetes, el build autorizado y la incorporación del runtime compartido en el repositorio de runtime Lite correcto. No se debe crear un motor alternativo para resolver la ausencia actual de fuentes ejecutables en este repositorio.


La auditoría estática V2 también confirma que los 40 archivos de renderer carecen de arrays CSS locales y de referencias a radios CSS variables: los elementos de superficie/control usan el radio compartido `tw:rounded-md`, reservando `rounded-full` para elementos circulares. Esta es una regla de adopción común, no una variante visual propia de Lite. El resultado visual y el CSS realmente generado siguen pendientes de validación.


### Paridad del CSS de templates con V1 (15-12-2026)

La rama normativa Bee Cuore V2 ha restaurado el ciclo de vida CSS de V1: cada paquete declara una hoja CSS, Angular la publica como asset independiente, el runtime carga solo la hoja del template activo en dashboard, la sustituye al cambiar de paquete y la retira al salir de dashboard. La URL incorpora la versión del manifest para invalidación de caché. Los tokens del skin proceden exclusivamente de la hoja CSS activa; no deben duplicarse con estilos inline.

Lite debe consumir exactamente el mismo contrato/runtime y no implementar un cargador CSS alternativo. La hoja Aura también ha recuperado las reglas personalizadas V1 de tipografía, cabecera, breadcrumbs, título, descripción y tabla, adaptadas a los selectores `bee-ui-*`; Aura Unstyled permanece aislada. La referencia y los criterios de aceptación están en [paridad del CSS personalizado con V1](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/phase-1-template-css-runtime-parity.md).

La comprobación de funcionamiento sigue pendiente de build autorizado, ejecución de `npm run check:tailwind` y verificación HTTP/navegador de carga, cambio, retirada y caché. No se considera validación de runtime hasta disponer de esa evidencia.


### Auditoría adicional de CSS Aura — adopción Lite

La auditoría del DOM de V2 corrigió los selectores de la tabla Aura para que apunten al elemento real `<bee-ui-catalog-table>`. Posteriormente se recuperaron los overrides de tabla oscura de V1 dentro del scope Aura y se incrementó el paquete a versión `1.0.3` para invalidar caché. Lite adopta esta versión y el mismo CSS/runtime compartido; no debe crear selectores ni cargadores propios.

Obsidian no sustituye el modo oscuro de Aura: son paquetes distintos. Esta adopción documental no acredita ejecución en Lite; el repositorio sigue sin runtime ejecutable identificado. Build, comprobación del CSS emitido y validación visual requieren autorización.


### Fase 1 — adopción del CSS personalizado de templates

Lite adopta el mismo contrato de CSS personalizado y Template Runtime que Bee Cuore V2, sin crear un loader alternativo ni duplicar paquetes. Cada template declara su stylesheet; el runtime publica assets separados, carga una sola hoja para dashboard, la sustituye al cambiar de paquete y la retira al salir. La versión del manifest gobierna el cache-busting y el CSS del paquete es la única fuente de tokens. Aura mantiene sus reglas personalizadas migradas desde V1 y Aura Unstyled permanece aislada.

La adopción y sus gates Lite están detallados en [Fase 1 — adopción del contrato de CSS personalizado y Template Runtime](./phase-1-template-css-runtime-parity.md). El contrato normativo y la implementación de referencia están en [Bee Cuore V2](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/phase-1-template-css-runtime-parity.md).

Estado Lite: adopción documental completada; implementación, build, verificación de CSS generado, navegador y despliegue pendientes de identificar e incorporar el runtime ejecutable Lite y de autorización de validaciones. No se hereda evidencia de runtime desde V2.
