# Fase 1 — TODO LIST MAESTRO Bee Cuore V2 + Bee Cuore Lite

> **Documento operativo obligatorio.** Este fichero es la lista de trabajo que debe consultarse antes de iniciar, continuar, auditar o declarar terminado cualquier hito de la Fase 1. No se debe trabajar desde recuerdos, porcentajes antiguos, listas paralelas ni documentación descriptiva sin reconciliar primero este checklist.
>
> **Regla permanente de seguimiento:** cada sesión de trabajo empieza leyendo este fichero y comprobando los HEAD/rutas reales de ambos repositorios. Cada cambio de código actualiza el estado y la evidencia correspondiente en este fichero. Al terminar una sesión se deja el checklist actualizado. Si se descubre que una casilla marcada no tiene código, se desmarca. No se marca HECHO por escribir documentación, crear tipos sin integración, tener un fichero sin uso o por una implementación que solo existe en el otro repositorio.
>
> **Formato de estado obligatorio**
> - **HECHO**: código implementado y conectado estáticamente en el repositorio correspondiente.
> - **PARCIAL**: existe código, pero falta cobertura, integración o una parte del contrato.
> - **NO HECHO**: no se encontró implementación funcional en el árbol inspeccionado.
> - **NO VERIFICADO**: la implementación existe, pero requiere build, tests, navegador, HTTP o despliegue para demostrar su funcionamiento.
>
> Una misma tarea puede estar HECHA estáticamente y NO VERIFICADA en ejecución. Nunca se deben confundir ambos estados.

- **Rama de referencia Cuore:** `alexandre-aparicio/bee-cuore:v2`.
- **Rama de referencia Lite:** `alexandre-aparicio/bee-cuore-lite:main`.
- **Última base de código inspeccionada para la reconciliación CORE/CTR (18-12-2026):** Cuore V2 `912f6e2bdcf51317535dd1c30762ff2c7d90789e` (solo referencia); Lite main tras la implementación CMP-10 fallback `8469438e005487556ec88f26bc54c6caf21632af`.
- **Alcance:** Fase 1 — Core mínimo, Bee UI, Template Runtime, paquetes visuales, CSS, composición y primera experiencia ejecutable.
- **Auditoría estática y diferencias aprobadas:** [paridad estática](./phase-1-static-parity-audit.md) · [diferencias aprobadas](./phase-1-approved-edition-differences.md).
- **Arquitectura:** repositorios y runtimes independientes. Los contratos y comportamientos comunes deben ser equivalentes; Lite no importa ni comparte la implementación Core de Cuore.
- **No incluido sin aprobación:** cambios de modelo de Location, ejecución de GitHub Actions/workflows, tests, builds, typechecks, instalaciones, migraciones o despliegues.

## 0. Gobierno del TODO y reglas de avance

| ID | Requisito | Cuore V2 | Lite |
|---|---|---|---|
| G01 | Leer este TODO antes de cada sesión de Fase 1. | HECHO como regla documental | HECHO como regla documental |
| G02 | Mantener una única lista maestra, enlazada desde los documentos de fase. | HECHO — enlaces añadidos a documentos de fase | HECHO — enlaces añadidos a documentos de fase | Cuore: README y documentos operativos de Fase 1 enlazan el TODO. Lite: README propio y documentos de adopción de Fase 1 enlazan el mismo TODO maestro. |
| G03 | Actualizar casillas y evidencia en el mismo cambio que cierre código. | HECHO — regla operativa establecida | HECHO — regla operativa establecida | Toda modificación futura de código debe incluir su casilla y evidencia en el mismo commit. Esta reconciliación sincroniza ambos TODO; no presume retroactivamente atomicidad de commits anteriores. |
| G04 | No contar documentación, tipos huérfanos ni código no conectado como implementación completa. | HECHO como criterio | HECHO como criterio |
| G05 | No copiar el runtime ni los componentes de Cuore dentro de Lite; replicar independientemente los contratos. | HECHO como decisión | HECHO como decisión |
| G06 | Registrar diferencias aprobadas entre las ediciones; no introducir diferencias por accidente. | HECHO — registro aprobado de diferencias | HECHO — registro aprobado de diferencias | `phase-1-approved-edition-differences.md` en ambos repositorios; separa topología/autoridad/renderers/distribución de los invariantes contractuales. |
| G07 | No ejecutar builds/tests/typechecks/Actions/deploys sin autorización explícita. | HECHO como restricción de trabajo | HECHO como restricción de trabajo |

## 1. Core mínimo y arranque

| ID | Requisito | Cuore V2 | Lite | Evidencia / criterio |
|---|---|---|---|---|
| CORE-01 | Bootstrap mínimo de servidor y configuración validada. | HECHO | HECHO | Cuore: `src/index.ts` carga configuración validada, conecta Mongo, resuelve instalación y registra authorities/rutas antes de escuchar. Lite: `src/index.ts` hace bootstrap autónomo con configuración, instalación y Owner inicial. Auditoría estática; arranque real no verificado. |
| CORE-02 | Conexión de persistencia y cierre ordenado. | HECHO | HECHO | Ambos: `connectMongo` conecta y hace ping; el composition root registra `app.addHook("onClose", () => database.close())`; cierre SIGINT/SIGTERM vía `app.close()`. Pool y timeout están configurados. Auditoría estática; no se probó Mongo ni apagado real. |
| CORE-03 | Contexto de ejecución neutral y edición/instalación. | HECHO | HECHO | Ambos: `ExecutionContext` separa principal, instalación, scope platform/tenant y tenantId; rechaza scopes incoherentes y documenta que no se construye desde body. `EditionProfile`, `InstallationAuthority` y `BootstrapCoordinator` están conectados. Diferencias legítimas: Cuore multitenant/platform identity; Lite standalone con Tenant único y bootstrap Owner propio. |
| CORE-04 | El Core no selecciona templates por nombres ni contiene ramas de presentación por template. | HECHO | HECHO | Cuore: auditoría del árbol `src/core/` completo (24 ficheros) y `src/index.ts`; sin ramas por Aura/Aura Unstyled/Obsidian ni selección por nombre dentro del Core. Usa IDs genéricos y conecta Template Runtime en composition root. Lite: auditoría del árbol `src/core/` completo (16 ficheros) y `src/index.ts`; sin nombres/IDs de templates ni imports de `template-runtime` desde Core. Los dos runtimes se conectan desde sus respectivos entrypoints; implementaciones independientes. |
| CORE-05 | Separación estricta Template Runtime / Module Runtime. | HECHO | HECHO | Cuore: inspeccionados los módulos actuales de `src/template-runtime/` y `src/index.ts`; responsabilidades limitadas a manifests/registry, preferencias visuales, validación y renderizado. Lite: inspeccionados los módulos actuales de `src/template-runtime/`, `assets/template-runtime/browser-runtime.js` y `src/index.ts`; mismo límite funcional con implementación propia. No hay lifecycle, grants/entitlements, instalación de módulos, comandos, queries, jobs, tools ni wiring de Module Runtime. El Module Runtime universal sigue pendiente de Fase 6; CORE-05 acredita separación, no implementación del Module Runtime. |
| CORE-06 | Configuración visual no concede permisos ni altera identidad/Tenant. | HECHO | HECHO | Ambos: manifests y registry solo contienen/validan metadatos visuales; `ExecutionContext` y `SessionAuthority` son fuente de identidad/scope/Tenant. Preferencias se guardan por tenantId del contexto y sus mutaciones requieren sesión válida + Owner/Admin. Rutas Dashboard/renderizado privado requieren sesión Tenant y plantilla seleccionada/habilitada; rutas públicas solo sirven contenido público/publicado y validan composición. En Cuore, identidad del sitio plataforma permanece tras Platform Membership + MFA. Auditoría estática; no se ejecutaron pruebas HTTP/navegador. |

## 2. Contratos y catálogo neutral

| ID | Requisito | Cuore V2 | Lite | Evidencia / criterio |
|---|---|---|---|---|
| CTR-01 | Contrato versionado de Template Manifest. | HECHO | HECHO | `src/template-runtime/contracts/manifest.contract.ts`. |
| CTR-02 | Contrato versionado de componente. | HECHO | HECHO | `src/template-runtime/contracts/component.contract.ts`. |
| CTR-03 | Contrato de composición. | HECHO | HECHO | Contratos de composición y nodos. |
| CTR-04 | Catálogo neutral de componentes `bee-ui-*`. | HECHO — 41 IDs + 41 renderers Angular | HECHO — 41 IDs + 41 renderers SSR | Ambos registran exactamente los 41 IDs del catálogo neutral. Cuore usa registry Angular; Lite usa registry SSR propio. No se comparte implementación. |
| CTR-05 | Validador de manifest, versiones y compatibilidad. | HECHO estáticamente | HECHO estáticamente | Registry y contratos. |
| CTR-06 | Validación de nodos, profundidad, tamaño y propiedades permitidas. | HECHO estáticamente | HECHO estáticamente | `composition-validator.ts`; endpoints limitan el body a 256 KiB. |
| CTR-07 | Contratos tipados para todos los slots reales. | HECHO — 28/28 componentes con slots tipados | HECHO — 28/28 componentes con slots tipados y materializados | Los modos projection/template/part, cardinalidad y ubicación de claves están validados. `slotKey` tiene el mismo contrato en ambos; los templates keyed exigen claves únicas y los templates individuales una única definición sin clave. |
| CTR-08 | Contrato declarativo y seguro de bindings de datos/acciones. | HECHO estáticamente | HECHO estáticamente | Ambos aceptan literales JSON acotados y paths `page-data` con fallback; props limitadas al allowlist público común; intents declarativos sin callbacks. Cuore resuelve bindings en el outlet Angular; Lite resuelve datos en SSR y conserva `componentData` server-owned allowlisted como canal suplementario. |
| CTR-09 | Contrato de eventos/intenciones de UI. | HECHO estáticamente — 11 emisores/15 eventos conectados al outlet Angular | HECHO estáticamente — 11 emisores/15 eventos conectados al bridge SSR | Cuore valida output/payload y `allowedIntents` por página. Lite valida payload tipado, emite `bee:template-intent` y ejecuta solo handlers registrados por `pageId`. Ejecución real en navegador NO VERIFICADA. |
| CTR-10 | Catálogo, allowlists y registro de renderers contienen exactamente el mismo conjunto. | HECHO estáticamente — 41 IDs en catálogo, props y renderers Angular | HECHO estáticamente — 41 IDs en catálogo, props y renderers SSR | Los tres manifests built-in reutilizan `CORE_COMPONENT_CATALOG`; ambos tienen los mismos 41 IDs y las mismas props públicas por componente. Registro de renderer específico por edición. |

## 3. Registry, resolución y lifecycle

| ID | Requisito | Cuore V2 | Lite | Evidencia / criterio |
|---|---|---|---|---|
| REG-01 | Registry de templates integrado en servidor. | HECHO | HECHO | `src/template-runtime/registry/template-registry.ts`. |
| REG-02 | Manifests built-in Aura, Aura Unstyled y Obsidian. | HECHO | HECHO | `builtin-template-manifests.ts`. |
| REG-03 | Registro defensivo, copia y congelación de manifests. | HECHO estáticamente | HECHO estáticamente | Inspeccionar implementación del registry. |
| REG-04 | Descubrimiento por manifest/registry, sin lista condicional en Core. | HECHO estáticamente — rutas y superficies resuelven manifests por TemplateRegistry; no hay catálogo condicional de nombres en Core | HECHO estáticamente — todas las superficies Lite descubren por TemplateRegistry; manifests instalados se restauran desde Mongo y se publican desde el registry | `template-registry.ts`, `template-routes.ts`, `surface-renderer.ts`, `tenant-template-authority.ts`, `template-package-authority.ts`. |
| REG-05 | Resolución por ID y versión y compatibilidad runtime/template. | HECHO estáticamente — semver del paquete y runtimeRange se validan en registro; las rutas resuelven versiones exactas por ID/versión | HECHO estáticamente — versiones SemVer estables y rangos exactos/caret/tilde validados contra `LITE_TEMPLATE_RUNTIME_VERSION`; sintaxis no soportada falla cerrada; resolución exacta ID+versión | `runtime-compatibility.ts`, `template-registry.ts`, rutas de composición/publicación. |
| REG-06 | Estados installed/enabled/disabled/error/uninstalled persistentes y versión activa. | HECHO estáticamente — estados MongoDB, transición CAS y puntero único de versión activa por templateId; gestión de plataforma con PlatformMembership + MFA | HECHO estáticamente — lifecycle persistente de built-ins y paquetes en Mongo; estados installed/enabled/disabled/error/uninstalled; puntero único de versión activa y reparación al arrancar | `template-package-authority.ts`; colecciones `lite_template_package_lifecycle`, `lite_template_package_active_versions`. |
| REG-07 | Selección de template persistente y scoped. | HECHO estáticamente — preferencias persistidas por tenantId único, contexto Tenant verificado y cambios restringidos a Owner/Admin | HECHO estáticamente — preferencias persistidas por el único Tenant Lite; contexto `scope=tenant`, índice único y operaciones Owner/Admin | `tenant-template-authority.ts`, colección `tenant_template_preferences`; tenantId procede de ExecutionContext. |
| REG-08 | Fallback determinista si falta, falla o es incompatible un template. | HECHO estáticamente — default declarado en manifest, fallback por superficie y disponibilidad; SSR público y runtime browser conservan salida controlada | HECHO estáticamente — `defaultFor` por superficie, orden determinista, reconciliación de selección, fallback SSR público/Dashboard y browser al fallar CSS; artefactos corruptos pasan a error | `manifest.contract.ts`, `tenant-template-authority.ts`, `template-package-authority.ts`, `template-routes.ts`, `browser-runtime.js`. |
| REG-09 | Instalar, validar, habilitar, seleccionar, actualizar, deshabilitar y desinstalar. | HECHO estáticamente — bundle manifest+CSS inmutable en Mongo, validación de manifest/componentes, instalación y desinstalación lógica protegidas por MFA; nuevas versiones actualizan y Tenant conserva opt-in/selección | HECHO estáticamente — Owner/Admin instala bundle manifest+CSS inmutable; valida runtime/componentes/estilos; nuevas versiones actualizan; lifecycle global y opt-in/selección Tenant; desinstalación lógica conserva artefacto | `template-package-authority.ts`, `template-routes.ts`, `template-registry.ts`, `browser-package-catalog.ts`; sin JavaScript ni assets ejecutables. |
| REG-10 | Rollback/recuperación de paquete o assets inválidos. | HECHO estáticamente — artefactos inmutables por ID/versión, SHA-256 verificado al restaurar/servir, SRI en navegador, puntero activo atómico y endpoint de rollback; SSR usa fallback si el artefacto falla | HECHO estáticamente — rollback a artefacto inmutable por ID/versión; SHA-256/SRI verificados; puntero activo único, recuperación al arrancar y fallback al detectar CSS inválido | `lite_template_package_artifacts`, `lite_template_package_active_versions`, rutas `/tenant/template-packages/:id/:version/rollback` y `/template-runtime/packages/:id/:version/styles.css`. |

## 4. Paquetes visuales y estilos

| ID | Requisito | Cuore V2 | Lite | Evidencia / criterio |
|---|---|---|---|---|
| PKG-01 | Paquete Aura independiente. | HECHO | HECHO — CSS y descriptor de navegador | Cuore `apps/web/src/app/templates/packages/aura`; Lite `assets/templates/aura`. |
| PKG-02 | Paquete Aura Unstyled independiente y sin herencia de Aura. | HECHO estáticamente | HECHO estáticamente — CSS independiente y sin herencia Aura | `aura-unstyled.css` usa exclusivamente `.bee-template-aura-unstyled`; no importa ni contiene selectores del root Aura; bootstrap valida scope. |
| PKG-03 | Paquete Obsidian independiente. | HECHO | HECHO estáticamente — CSS independiente y scoped | `obsidian.css` usa exclusivamente `.bee-template-obsidian`; no importa CSS de otros paquetes; bootstrap valida scope. |
| PKG-04 | Los tres manifests declaran el mismo contrato base de componentes. | HECHO estáticamente | HECHO estáticamente — 41/41 IDs, props y slots equivalentes | Los tres manifests comparan `components` con `CORE_COMPONENT_CATALOG` y comparten exactamente `slots`; `initializeBuiltins()` lo rechaza si divergen. |
| PKG-05 | Versiones de paquete sincronizadas entre backend y frontend. | HECHO estáticamente | HECHO estáticamente — Aura 1.0.7, Aura Unstyled 1.0.2, Obsidian 1.0.2 | Versión del manifest y descriptor browser se comprueban al arrancar; URL CSS lleva versión para cache-busting. Aura incrementada por cambio de asset. |
| PKG-06 | Assets, namespaces y tokens aislados por paquete. | HECHO estáticamente | HECHO estáticamente — scope CSS validado en los tres built-ins y paquetes instalados | `validateStylesheet()` exige que cada selector quede anclado al root class, bloquea imports/URLs/escapes/constructos ejecutables; `initializeBuiltins()` valida los CSS reales al arrancar. Aura ya no depende de Google Fonts remoto. |
| PKG-07 | Añadir un template de prueba sin modificar Core. | HECHO estáticamente — paquete externo bee-demo | HECHO estáticamente — paquete externo bee-demo | Fixture versionado manifest+CSS, instalación independiente mediante API de paquetes (Platform en Cuore; Owner/Admin en Lite), lifecycle enable y renderer existente; no modifica Core ni agrega JS. Instalación/visualización real NO VERIFICADA. |
| CSS-01 | Cada paquete declara stylesheet como asset versionado. | HECHO | HECHO | Manifests/descriptor de paquetes. |
| CSS-02 | Cargar stylesheet del paquete activo. | HECHO estáticamente | HECHO estáticamente — SSR enlaza CSS inicial y runtime lo gestiona sin duplicarlo | `renderTemplateSurface()` emite el link inicial con `id=bee-lite-template-styles`; `BeeLiteTemplateRuntime` detecta la misma URL si el link tiene una CSSStyleSheet cargada y sustituye solo tras cargar una nueva hoja; un fallo SRI no se considera carga correcta. |
| CSS-03 | Sustituir hoja sin flash ni retirar la anterior antes de cargar la nueva. | HECHO estáticamente | HECHO en el módulo de navegador; integración NO VERIFICADA | Comprobar errores y cargas obsoletas. |
| CSS-04 | Retirar stylesheet al salir de la superficie correspondiente. | HECHO estáticamente | HECHO estáticamente — estilos limitados al documento/superficie y retirados al navegar | Dashboard/Public son documentos SSR independientes; al salir se destruye el documento y su hoja. `#clearStylesheet()` limpia además al salir de una superficie dentro del runtime. |
| CSS-05 | Cache-busting por versión y coherencia de metadata. | HECHO estáticamente | HECHO estáticamente — versión en query/path y cache immutable | Built-ins usan `?v=manifest.version`; paquetes instalados usan URL con `templateId/version`; el endpoint valida versión exacta y publica `Cache-Control: immutable`. |
| CSS-06 | Tokens CSS como fuente única; sin duplicación inline. | HECHO estáticamente | HECHO estáticamente — estructura en CSS compartido, tokens en assets de paquete | Se elimina el `<style>` inline del renderer y se sirve `assets/template-runtime/structural.css`; las hojas de cada paquete conservan sus tokens scoped. No hay `setProperty()` para duplicarlos. |
| CSS-07 | Tailwind con prefijo `tw:` en componentes. | HECHO — pipeline configurado | HECHO estáticamente — Tailwind CSS v4 propio de Lite, prefijo `tw:`, escaneo de `src/` y `assets/`, build CSS integrado, ruta servida y hoja enlazada en SSR | `assets/template-runtime/tailwind.css`, `package.json` (`@tailwindcss/cli`/`tailwindcss` 4.3.5), `/template-runtime/utilities.css`, `surface-renderer.ts` y `composition-renderer.ts` (botón de acción usa clases `tw:` reales). No comparte pipeline ni código con Cuore. Build y resultado visual NO VERIFICADOS por restricción expresa. |
| CSS-08 | Variante `dark:` ligada al modo explícito, no al sistema operativo. | HECHO estáticamente | HECHO estáticamente — modo explícito, sin detección del sistema | `BeeLiteTemplateRuntime` mantiene `light/dark`, persiste el modo y escribe `data-bee-active-mode`; los tres CSS responden a ese atributo y no usan `prefers-color-scheme`. |
| CSS-09 | Modo por defecto de paquete coincide con V1. | HECHO estáticamente — default light | HECHO estáticamente — default light en los tres paquetes | Los tres manifests y descriptores browser declaran `defaultMode: light`; `initializeBuiltins()` valida la coincidencia entre backend y navegador. |
| CSS-10 | CSS personalizado real se aplica y se conserva al cambiar template. | HECHO estáticamente — API, persistencia y runtime | HECHO estáticamente — API, persistencia y runtime | CSS por Tenant y por template guardado en tenant_template_preferences; escritura Owner/Admin; límite 32 KiB; selectores obligatoriamente bajo .bee-template-{id}; sin @rules, URL, expression, JS ni escapes; endpoint privado no-store; runtime lo carga tras activar/cambiar template, descarta respuestas tardías de activaciones anteriores y lo elimina fuera de Dashboard. Servicio/runtime expone get/save. Ejecución real NO VERIFICADA. |

## 5. Bee UI — componentes visuales funcionales

| ID | Requisito | Cuore V2 | Lite | Evidencia / criterio |
|---|---|---|---|---|
| UI-01 | Shell reutilizable: app-shell, topbar, sidebar y navegación neutral. | HECHO estáticamente — componentes Angular conectados a navegación de aplicación | HECHO estáticamente — SSR semántico conectado a navegación de aplicación | El árbol de páginas/enlaces pertenece al registro de la aplicación en ambas ediciones; los renderers neutrales solo lo presentan. Ejecución visual NO VERIFICADA. |
| UI-02 | Page, page-header, page-title, page-description, page-identity y breadcrumbs. | HECHO estáticamente — componentes Angular conectados | HECHO estáticamente — SSR semántico y recursivo | Mismo catálogo neutral y props públicas; renderers independientes. |
| UI-03 | Page-actions y action-button. | HECHO estáticamente | HECHO estáticamente — SSR + intents allowlisted | Eventos `requested` conectados a handlers de página, sin callbacks suministrados por templates. |
| UI-04 | Search-field y filter-select. | HECHO estáticamente | HECHO estáticamente — controles SSR y eventos de valor | Controles y payloads tipados declarados en catálogo. |
| UI-05 | Text-input, textarea, select y checkbox. | HECHO estáticamente | HECHO estáticamente — controles SSR y eventos tipados | Labels/ARIA y comportamiento real de navegador siguen sujetos a verificación dinámica. |
| UI-06 | Form-field, form-layout, form-section y form-actions. | HECHO estáticamente | HECHO estáticamente — projection y template keyed por `slotKey` | `form-layout.rows` repite las plantillas correspondientes a cada campo; renderer SSR y outlet Angular conservan el mismo contrato. |
| UI-07 | Card, panel y catálogo. | HECHO estáticamente | HECHO estáticamente — contenedores SSR semánticos | Renderers neutrales independientes del skin. |
| UI-08 | Catalog-card, catalog-table y data-list. | HECHO estáticamente | HECHO estáticamente — props públicas comunes y template SSR de lista | `columns/rows` son props públicas comunes de tabla; `data-list.itemTemplate` repite una plantilla única con contexto `item/index`. `componentData` puede aportar colecciones server-owned suplementarias. |
| UI-09 | Tabs y paginación. | HECHO estáticamente | HECHO estáticamente — tabs y paginación SSR con eventos | Props comunes `tabs/activeId` y `page/pageCount/totalItems/pageSize`; orden de partes y eventos declarados. |
| UI-10 | Dialog y notification-center. | HECHO estáticamente | HECHO estáticamente — dialog nativo y notificaciones SSR | Escape/backdrop/cierre e intents allowlisted; navegador NO VERIFICADO. |
| UI-11 | Empty-state, loading-state, error-state y notice. | HECHO estáticamente | HECHO estáticamente — HTML semántico y roles status/alert | La semántica estática está implementada; lector de pantalla NO VERIFICADO. |
| UI-12 | Badge, icon, avatar-stack y read-only-field. | HECHO estáticamente | HECHO estáticamente — SSR y catálogo SVG de iconos | Lite dispone de 62 glifos y aliases contrastados con el mapa de Cuore. |
| UI-13 | Registro único de renderers visuales. | HECHO — registry Angular de 41 IDs | HECHO — registry SSR independiente de 41 IDs | Los registros no importan entre sí y cubren exactamente el catálogo neutral. |
| UI-14 | Todos los componentes tienen contrato/props y renderer alineados. | HECHO estáticamente — 41/41 | HECHO estáticamente — 41/41 | Catálogo, allowlists públicas y registro de renderer cubren los mismos 41 IDs; allowlists de props idénticas. Verificación de ejecución NO VERIFICADA. |
| UI-15 | No duplicar componentes por template. | HECHO como arquitectura | HECHO estáticamente — renderer único independiente del skin | Aura, Aura Unstyled y Obsidian cambian presentación, no catálogo ni lógica del renderer. |
| UI-16 | La lógica de negocio permanece en páginas/features, no en componentes neutrales. | HECHO estáticamente — auditoría de los 41 componentes y sus páginas/features | HECHO estáticamente — renderer neutral puro; negocio en rutas/páginas | Cuore: los 41 componentes registrados importan únicamente Angular (y CDK/Forms/NgIcons en los casos necesarios); no inyectan HttpClient, authorities, repositorios ni servicios de negocio. La lógica de membresías, plantillas, autenticación y publicación está en páginas/features y sus servicios/rutas. Lite: renderer neutral y negocio en rutas/páginas. Ejecución de UI NO VERIFICADA. |

**Inventario localizado en Cuore:** `apps/web/src/app/ui/components/` y `apps/web/src/app/ui/registry/core-ui-component.registry.ts`. Catálogo, allowlist de props y registry Angular contienen exactamente 41 IDs.

**Inventario localizado en Lite:** `src/template-runtime/catalog/core-components.ts`, `src/template-runtime/rendering/core-ui-renderer.registry.ts` y `src/template-runtime/rendering/composition-renderer.ts`. Lite implementa un renderer SSR propio de 41 IDs; no usa Angular ni comparte runtime de Cuore.

## 6. Composition Runtime y renderer dinámico

| ID | Requisito | Cuore V2 | Lite | Evidencia / criterio |
|---|---|---|---|---|
| CMP-01 | Composición declarativa versionada. | HECHO | HECHO | Contratos y nodos de composición. |
| CMP-02 | Validación recursiva de árbol y límites. | HECHO estáticamente | HECHO estáticamente | `composition-validator.ts`. |
| CMP-03 | Validar IDs contra catálogo/registry/manifest. | HECHO estáticamente | HECHO estáticamente | Rechazar componentes no registrados. |
| CMP-04 | Validar props y slots contra contrato canónico. | HECHO estáticamente | HECHO estáticamente | Catálogo, allowlists, slots, modos y cardinalidades validados contra contratos tipados; allowlists públicas de props idénticas. |
| CMP-05 | Renderer Angular recursivo de `ComponentCompositionNode`. | HECHO estáticamente — outlet dinámico conectado al root | NO APLICA — Lite no usa Angular | Cuore resuelve los 41 IDs con `CORE_UI_COMPONENT_RENDERERS`, slots projection/template/part, bindings e intents. Browser/build NO VERIFICADOS. |
| CMP-06 | Renderer Lite recursivo que materialice componentes reales. | NO APLICA — Cuore no usa renderer SSR Lite | HECHO estáticamente — registry y renderer SSR de 41 componentes | `composition-renderer.ts` consume `core-ui-renderer.registry.ts`, materializa slots, pageData y componentData. Navegador NO VERIFICADO. |
| CMP-07 | Slots projection/template/part implementados y conectados. | HECHO estáticamente — outlet Angular | HECHO estáticamente — renderer SSR independiente | Projection recursiva; `form-layout.templates` usa mapa keyed por `slotKey`; `data-list.itemTemplate` usa template único sin clave y contexto `item/index`; `part` deriva inputs/orden. Validador común exige cardinalidad, claves únicas y evita colisiones. |
| CMP-08 | Bindings declarativos de datos, valores y acciones. | HECHO estáticamente — outlet resuelve props y payloads | HECHO estáticamente — SSR resuelve pageData y componentData | Datos de página server-owned; props públicas allowlisted; datos estructurados adicionales solo por `componentData` acotado en Lite. |
| CMP-09 | Eventos de componentes retornan intención a la página consumidora. | HECHO estáticamente — outputs Angular y allowlists por página | HECHO estáticamente — bridge DOM y handlers allowlisted por `pageId` | 11 componentes emisores/15 eventos tipados; actionId debe estar declarado y autorizado. No hay callbacks desde composición/manifest. |
| CMP-10 | Estados de error/fallback de composición inválida. | HECHO estáticamente — fallback local en outlet y respuestas HTTP acotadas | HECHO estáticamente — fallback SSR local, intents aislados y respuestas HTTP controladas | Lite: `renderCompositionFallbackToHtml()` genera `role=alert` + reintento; Dashboard/UI Reference mantienen shell con fallback y HTTP 500 genérico; si falla la envoltura responden 500 genérico; Public muestra fallback sin cachear y HTTP 503, o 503 genérico si falla la envoltura; validación inválida devuelve 422; render API devuelve 422/500 genérico; bridge sustituye solo el componente cuyo handler falla, mueve el foco al fallback y limpia el registro de handlers en `pagehide`. Sin stacks ni mensajes internos. Evidencia: `src/template-runtime/rendering/composition-renderer.ts`, `src/template-runtime/http/template-routes.ts`, `assets/template-runtime/composition-runtime.js`, `docs/01-architecture/lite-bee-ui-renderer-audit.md`. HTTP/navegador/build/tests NO VERIFICADOS.
| CMP-11 | Página de referencia renderizada desde composición dinámica. | HECHO estáticamente — referencia monta el outlet dinámico | HECHO estáticamente — `/dashboard/ui-reference` valida y renderiza los 41 componentes | Ambos usan catálogo, registry, bindings y handlers de su propia edición. Navegador NO VERIFICADO. |
| CMP-12 | Misma composición funcional en Aura, Aura Unstyled y Obsidian. | HECHO estáticamente — catálogo y renderer común en los tres paquetes | HECHO estáticamente — catálogo y renderer SSR común en los tres paquetes | Los manifests built-in reutilizan el catálogo canónico de 41 componentes; los renderers no bifurcan lógica por nombre de skin. Los paquetes cambian CSS/presentación, no estructura ni lógica. Verificación visual en navegador NO VERIFICADA. |

## 7. Dashboard, Public y navegación

| ID | Requisito | Cuore V2 | Lite | Evidencia / criterio |
|---|---|---|---|---|
| SUR-01 | Dashboard usa Template Runtime desde su entrada. | HECHO estáticamente — entrada autenticada monta Dashboard en el outlet dinámico y usa el manifest activo; la cobertura de páginas funcionales se evalúa por separado en SUR-07 | HECHO estáticamente — SSR dinámico desde `/dashboard`, composición validada, renderer, shell y browser runtime | Verificar flujo real de entrada y selección. |
| SUR-02 | Menú Dashboard es componente reutilizable y recibe el árbol jerárquico del registro de aplicación. | HECHO estáticamente — `BeeUiNavigationMenuComponent` recibe `BEE_APPLICATION_NAVIGATION` | HECHO estáticamente — renderer SSR recibe `LITE_APPLICATION_NAVIGATION` desde la aplicación | El manifest no decide páginas ni enlaces de producto; el componente admite grupos y subenlaces validados. La variante de shell se mantiene neutral en esta entrega. |
| SUR-03 | Header, breadcrumbs y acciones son reutilizables. | HECHO estáticamente — componentes Angular | HECHO estáticamente — SSR neutral y handlers de Dashboard | `bee-ui-page-header`, `bee-ui-breadcrumbs`, `bee-ui-page-actions`, `bee-ui-action-button`. |
| SUR-04 | Dashboard puede cambiar template sin cambiar lógica, datos ni navegación de producto. | HECHO estáticamente — composición y registro de navegación independientes del skin | HECHO estáticamente — composición SSR y registro de navegación independientes del skin | Cambiar template altera el stylesheet/skin, no las rutas ni el árbol de navegación de la aplicación. Persistencia y transición real en navegador NO VERIFICADAS. |
| SUR-05 | Public utiliza el mismo contrato de presentación aplicable. | HECHO estáticamente — renderer SSR propio con registry explícito de 41 componentes; respeta contratos projection/template/part, templates keyed de form-layout/data-list, bindings pageData/componentData y renderers semánticos de controles, tablas, listas, tabs, paginación, dialog y notificaciones | HECHO estáticamente — renderer SSR propio con la misma semántica contractual | El renderer de Cuore es una implementación independiente en `src/template-runtime/rendering/`; no importa ni comparte runtime con Lite. Renderizado real y fidelidad visual siguen NO VERIFICADOS. |
| SUR-06 | Superficies public y dashboard aíslan assets correctamente. | HECHO estáticamente — shell y assets separados por superficie | HECHO estáticamente — shell SSR separado y stylesheet por superficie | Cada documento carga su stylesheet versionado y scope de skin; Dashboard runtime limpia hoja/clases al abandonar o sustituir paquete. Verificación HTTP/navegador NO VERIFICADA. |
| SUR-07 | Navegación, formularios, catálogos y feedback consumen Bee UI. | HECHO estáticamente — `/dashboard/members` es una página independiente seleccionada por `location.pathname`; el root monta Dashboard o Miembros, nunca ambos. Aura, Aura Unstyled, Obsidian y el registry backend enlazan la misma ruta. La página usa el API autenticado de miembros y muestra feedback de acceso denegado. | HECHO estáticamente — `/dashboard/members` y `/dashboard/public` son páginas SSR enlazadas desde los tres manifests built-in, con formularios, catálogos, acciones/intents y feedback conectados a APIs Lite protegidas | Las dos ediciones tienen páginas de negocio Bee UI conectadas. Verificación HTTP/browser pendiente en ambas; Lite conserva su implementación independiente. |

## 8. Apariencia, accesibilidad, responsive e internacionalización

| ID | Requisito | Cuore V2 | Lite | Evidencia / criterio |
|---|---|---|---|---|
| QUA-01 | Owner único de modo claro/oscuro. | HECHO estáticamente — BeeUiAppearanceService con scope autenticado por sesión | HECHO estáticamente — runtime único con control visible | El único BeeLiteTemplateRuntime posee el modo; el topbar expone toggle con label y aria-pressed; la preferencia del usuario se recupera del servidor y se conserva al cambiar de template. |
| QUA-02 | Atributos DOM de template y modo sincronizados. | HECHO estáticamente | HECHO estáticamente — atributos HTML/body sincronizados | #syncAppearance() mantiene data-bee-active-template, data-bee-active-mode, data-bee-dashboard-template y data-bee-dashboard-mode; SSR establece el modo antes de cargar el skin. |
| QUA-03 | Persistencia de preferencia aislada por usuario/Tenant/instalación. | HECHO estáticamente — scope opaco SHA-256 derivado de host+Tenant+principal autenticados; localStorage separado por template | HECHO estáticamente — persistencia Mongo por Tenant + principal autenticado | tenant_appearance_preferences usa índice único {tenantId, principalId}; GET/PUT autenticados resuelven ambos valores desde ExecutionContext, nunca desde el body. SSR aplica el modo antes del CSS; el navegador sincroniza y conserva localStorage solo como fallback. Lite es standalone de un Tenant, por lo que no necesita partición por host. |
| QUA-04 | Defaults light/dark respetan manifest. | HECHO estáticamente | HECHO estáticamente — runtime respeta defaultMode | Si el principal no tiene preferencia persistida, getAppearanceMode() recupera el defaultMode del template seleccionado; los paquetes solo aceptan light o dark. |
| QUA-05 | Formularios con label, hint, error y ARIA. | HECHO estáticamente — label/hint/error conectados automáticamente a id, describedBy e invalid en renderer de composición y form-field | HECHO estáticamente — renderer enlaza label/hint/error con el control | bee-ui-form-field detecta el control real, alinea su ID con forId, fusiona aria-describedby, asigna IDs a hint/error y activa aria-invalid; checkbox evita labels anidados. |
| QUA-06 | Navegación por teclado y gestión de foco. | HECHO estáticamente — skip link, focus-visible global, tabs con flechas/Home/End y dialog con focus trap/Escape | HECHO estáticamente — skip link, focus-visible, tabs y dialog | Shell Dashboard incluye skip link a #bee-main-content; controles nativos conservan teclado; tabs usan flechas/Home/End; dialog restaura foco, enfoca primer control y mantiene focus trap nativo o fallback. |
| QUA-07 | Lector de pantalla y semántica ARIA. | HECHO estáticamente — landmarks, labels, describedBy, invalid, dialog modal, tabs, status/alert y notificaciones etiquetadas | HECHO estáticamente — landmarks, labels y estados accesibles | Main/nav/header semánticos; form-field asocia descripciones y errores; notice valida status/alert/note; empty/loading/error y notificaciones usan roles/live regions; avatar stack es group etiquetado. Lector real queda en VER-08. |
| QUA-08 | Responsive móvil/tablet/escritorio. | HECHO estáticamente — breakpoints 760/480 px para shell, topbar, sidebar, dialog y tablas | HECHO estáticamente — breakpoints 1024/760/480 px | CSS estructural adapta shell, sidebar, navegación, topbar, tablas, formularios, diálogos, paginación y notificaciones; se mantienen reglas específicas de Aura. Viewports reales quedan en VER-08. |
| QUA-09 | Locale BCP47 y atributo lang. | HECHO estáticamente — html[lang] establecido a es-ES en el root autenticado | HECHO estáticamente — locale configurable y validado | BEE_LITE_DEFAULT_LOCALE define el locale de instalación con fallback es-ES; SurfaceRenderOptions.locale permite override explícito para el sitio publicado. Dashboard y login emiten html[lang] con validación BCP47 básica; no se infiere del navegador. |
| QUA-10 | Contraste, foco visible y reduced motion. | HECHO estáticamente — tokens de contraste corregidos, focus-visible global, forced-colors y reduced-motion | HECHO estáticamente — tokens corregidos, focus-visible, forced-colors y reduced-motion | Aura light: texto 14.29:1, muted 5.03:1, foco 6.16:1; Aura dark: 16.63/7.55/10.11. Aura Unstyled: foco mínimo 4.83; Obsidian light: muted 4.55 y foco 6.29; Obsidian dark: foco 10.21. Structural y skins cubren forced-colors y prefers-reduced-motion. Auditoría estática de tokens. |
| QUA-11 | Estados loading/empty/error consistentes. | HECHO estáticamente — estados compartidos usados en Dashboard y Members | HECHO estáticamente — estados compartidos en renderers y superficies | Renderers comunes para empty/loading/error/notice; tablas, listas y notificaciones anuncian empty state; Members usa emptyLabel, error-state y status; sitio público usa notice/loading y los fallbacks usan error-state. |

## 9. Seguridad, aislamiento y rendimiento del renderer

| ID | Requisito | Cuore V2 | Lite | Evidencia / criterio |
|---|---|---|---|---|
| SEC-01 | Manifest/template no puede decidir autorización ni Tenant. | HECHO estáticamente — auditoría completa de rutas y authorities | HECHO estáticamente — manifest visual sin autoridad ni tenant | Manifest/registry solo admiten campos visuales; las rutas resuelven sesión/Tenant y revalidan Owner/Admin desde authorities del Core Lite. Navigation href solo acepta rutas locales. |
| SEC-02 | Renderer no recibe DB, secretos ni contexto privado. | HECHO estáticamente — CompositionRenderContext y outlet limitados a datos de página y handlers permitidos | HECHO estáticamente | Cuore: outlet recibe composición, pageData y handlers allowlisted; Lite: CompositionRenderContext recibe pageData/pageId/componentData acotado. Ningún renderer recibe DB, secretos, SessionAuthority ni autoridad de permisos. |
| SEC-03 | No evaluar código arbitrario desde paquetes/composiciones. | HECHO estáticamente — lifecycle, bundles, registry, bindings y renderers auditados | HECHO estáticamente — paquetes/composiciones no ejecutan código arbitrario | Instalación acepta manifest+CSS, rechaza assets ejecutables/imports/URLs/escapes; composition validator admite solo bindings declarativos e intents, sin callbacks; no eval/Function/innerHTML. |
| SEC-04 | CSS y assets de templates aislados. | HECHO estáticamente; ejecución NO VERIFICADA | HECHO estáticamente — CSS por root class y assets versionados | Built-ins se validan al arrancar y CSS de paquetes al instalar; todos los selectores deben anclarse al root class exacto; assets se resuelven por ID/versión y no se comparten hojas entre skins. |
| SEC-05 | Fallback seguro ante errores de manifest, assets o renderer. | HECHO estáticamente — fallback HTML/fragmento seguro ante errores SSR y renderer | HECHO estáticamente — fallback SSR/browser y respuestas fail-closed | Browser prueba paquetes habilitados y cambia a alternativa; SSR usa composición error-state, fallback public por defaultFor y 500/503 genéricos si falla el shell; miembros/configuración también capturan errores del renderer. |
| SEC-06 | Límites de tamaño, profundidad, nodos y props. | HECHO estáticamente — límites HTTP y validator reconciliados | HECHO estáticamente | Confirmar límites efectivos y coherencia entre HTTP/validador. |
| PERF-01 | Carga diferida de assets cuando proceda. | HECHO estáticamente — bootstrap espera sesión y preferencia Tenant antes de activar una única hoja | HECHO estáticamente — solo se entrega CSS de la superficie/plantilla activa | SSR enlaza solo structural.css y stylesheet activo; browser runtime recibe catálogo metadata y carga CSS únicamente al activar la plantilla, con fallback secuencial. |
| PERF-02 | Render determinista para misma versión/configuración. | HECHO estáticamente — renderers puros sobre inputs explícitos; sin fuentes temporales/aleatorias | HECHO estáticamente — renderers puros y sin fuentes temporales/aleatorias | `composition-renderer.ts` y `surface-renderer.ts` dependen solo de inputs explícitos; no usan Date/Math.random/UUID/timers. Orden de fallback es explícito y estable. |
| PERF-03 | Rendimiento de carga/cambio de template medido. | HECHO estáticamente — instrumentación browser integrada; valores reales y presupuestos NO VERIFICADOS | PARCIAL — instrumentación de tiempo/bytes integrada; mediciones y presupuestos pendientes | `BeeLiteTemplateRuntime` emite `bee:template-performance` y entradas de Performance Timeline para inicialización, selección y carga de CSS; informa duración, cache hit, bytes y memoria de heap cuando el navegador los expone. No se han recogido valores reales ni presupuestos por no ejecutar navegador. |
| PERF-04 | No hay flash de template anterior ni de tema. | HECHO estáticamente — CSS cargado antes del commit atómico de root class/tema | HECHO estáticamente — SSR fija el modo inicial y el runtime conserva la hoja anterior hasta cargar la nueva antes de cambiar clase y tema en una misma tarea | `renderTemplateSurface()` emite la clase/tema inicial y el link CSS de SSR; `BeeLiteTemplateRuntime` confirma `link.sheet` antes de reutilizar la hoja y solo sustituye la anterior en `onload`, actualizando clase y modo sin ceder el control entre cambios. Verificación visual pendiente en VER-05/VER-07. |

## 10. Verificación, evidencia y cierre de fase

| ID | Requisito | Cuore V2 | Lite | Evidencia / criterio |
|---|---|---|---|---|
| VER-01 | Build de producción. | NO VERIFICADO — no ejecutado | NO VERIFICADO — no ejecutado | Solo tras autorización expresa. |
| VER-02 | Typecheck/tests relevantes. | NO VERIFICADO — no ejecutados | NO VERIFICADO — no ejecutados | Solo tras autorización expresa. |
| VER-03 | Verificador Tailwind sobre CSS generado. | NO VERIFICADO — no ejecutado | NO VERIFICADO — pipeline Tailwind 4 conectado, CSS generado y verificador no ejecutados | No validar solo CSS fuente. |
| VER-04 | Pruebas HTTP de catálogo, manifests y assets. | NO VERIFICADO | NO VERIFICADO | Status, cache headers, versiones y errores. |
| VER-05 | Prueba navegador de carga/cambio/retirada de CSS. | NO VERIFICADO | NO VERIFICADO | Las implementaciones estáticas no son prueba de ejecución. |
| VER-06 | Prueba de renderer dinámico y slots. | NO HECHO | NO VERIFICADO — renderer SSR y slots implementados; prueba dinámica no ejecutada | Requiere ejecutar la matriz dinámica tras autorización. |
| VER-07 | Matriz visual de tres templates y dos ediciones. | NO HECHO | NO VERIFICADO — skins y renderer estáticos; matriz visual no ejecutada | 3 templates × 2 ediciones, misma composición. |
| VER-08 | Accesibilidad y responsive comprobados. | NO VERIFICADO | NO VERIFICADO | Evidencia de teclado, lector de pantalla y viewports. |
| VER-09 | Evidencia de despliegue/health. | NO VERIFICADO | NO VERIFICADO | Solo tras autorización expresa. |
| VER-10 | Auditoría final de paridad contractual y funcional. | PARCIAL — auditoría contractual estática registrada; funcional dinámica pendiente | PARCIAL — auditoría contractual estática registrada; funcional dinámica pendiente | `phase-1-static-parity-audit.md`: contratos/catálogo/props/validator comparados estáticamente y diferencias aprobadas registradas. No se certifica paridad funcional ejecutada sin VER-01–VER-09. |

## 11. Bloqueos y decisiones explícitas

1. **CORE:** CORE-01..06 están HECHOS estáticamente en ambas ediciones. Cuore es multitenant; Lite es standalone/single-tenant. Mantener sus autoridades, persistencia y bootstraps independientes.
2. **CTR:** CTR-01..10 están HECHOS estáticamente en ambas ediciones. Catálogo, contrato de composición, validador y allowlists públicas de props están alineados; cada edición mantiene su propio renderer.
3. **Renderer:** Cuore Dashboard materializa composición mediante Angular y Public mediante un renderer SSR semántico propio; Lite usa SSR/HTML independiente en Dashboard y Public. Ambos renderers cubren el contrato Bee UI, incluidos slots projection/template/part. No existe dependencia de runtime entre repositorios.
4. **Slots:** `slotKey` está presente en ambos contratos. `form-layout.templates` requiere claves únicas; `data-list.itemTemplate` requiere una única definición sin clave. La semántica y las reglas de validación son comunes.
5. **Datos de colecciones:** las props públicas comunes incluyen `columns/rows`, `tabs/activeId`, paginación y `notification-center.items`. Lite conserva `componentData` como canal adicional server-owned, allowlisted y acotado; no sustituye el contrato público.
6. **Verificación:** build, typecheck, tests, HTTP, navegador, accesibilidad efectiva y fidelidad visual siguen NO VERIFICADOS. No se ejecutan sin autorización explícita.
7. **Lifecycle y otros hitos:** la instalación/actualización/rollback persistente de paquetes y Module Runtime universal no forman parte del cierre CORE/CTR; Module Runtime continúa en Fase 6.
8. **Location:** no implementar ni alterar el modelo de Location durante esta fase sin aprobación explícita.
9. **Independencia:** Lite es monoinquilino y autónomo; no importa el Core de Cuore ni depende de su implementación Angular.
## 12. Orden obligatorio de ejecución

1. Consultar este TODO maestro y revalidar HEAD/rutas de ambas ramas antes de cada trabajo de Fase 1.
2. Mantener CORE-01..06 y CTR-01..10 alineados en contratos, documentación y código; actualizar evidencia en el mismo cambio.
3. Preservar el contrato común de slots, bindings, props e intents; no introducir diferencias accidentales entre ediciones.
4. Mantener los renderers independientes: outlet Angular en Cuore y SSR/HTML en Lite. Cualquier cambio debe cubrir la misma semántica observable.
5. Auditar adopción de Bee UI en páginas reales, lifecycle de paquetes, CSS, accesibilidad, responsive y locale según sus hitos específicos.
6. Ejecutar build, typecheck, tests, HTTP, navegador o despliegue únicamente con autorización expresa y registrar evidencia.
7. No declarar Fase 1 cerrada mientras existan requisitos críticos NO HECHOS o verificaciones obligatorias NO VERIFICADAS.
## 13. Historial de auditoría

| Fecha | Cuore V2 | Lite | Resultado |
|---|---|---|---|
| 16-12-2026 | HEAD `15db68a743ee957abef40cac79eb91ac23448806` | HEAD `19b60657e9807adcb9835f241768fd0a2eb752a9` | Inspección estática. Backend Template Runtime presente en ambos; Cuore tiene frontend Angular Bee UI y paquetes; Lite tiene backend, assets CSS y browser runtime, pero no shell/capa visual equivalente; renderer dinámico completo ausente en ambos. |
| 17-12-2026 | Pendiente nueva auditoría tras cambios | HEAD `2de60c509d356c6f435cc06cb270a39fedef7a74`: CORE-04 HECHO tras inspección estática de 16 módulos `src/core/` + `src/index.ts`; cero referencias a nombres/IDs de templates o ramas visuales dentro de Core y cero imports de `template-runtime` desde Core. | CORE-04 cerrado estáticamente en Lite. No se ejecutaron builds/tests/typechecks. |
| 17-12-2026 | Pendiente nueva auditoría tras cambios | HEAD `84b044a3b4bc846f65cd6d392605815d05fe23e6`: CORE-05 HECHO como separación de responsabilidades tras inspección de `src/index.ts`, 13 módulos `src/template-runtime/**/*.ts`, `assets/template-runtime/browser-runtime.js` y contrato de Module Runtime. Sin lifecycle/wiring de módulos en Template Runtime; no existe `src/module-runtime/`. Module Runtime universal sigue sin implementar. | CORE-05 cerrado estáticamente en Lite; no se ejecutaron builds/tests/typechecks. |
| 17-12-2026 | Pendiente nueva auditoría tras cambios | HEAD `4c620a0be35920b1f90745a3f7dddcb23be0bdc1`: CORE-06 HECHO tras inspección estática de `TemplateManifest`, `TemplateRegistry`, `TenantTemplateAuthority`, `SessionAuthority`, `ExecutionContext`, `MembershipAuthority`, `TenantAuthority` y rutas de Template Runtime. La configuración visual no concede permisos ni modifica identidad/Tenant; las superficies privadas y mutaciones siguen protegidas por sesión y rol. Los endpoints públicos de validación/render solo procesan composición registrada. | CORE-06 cerrado estáticamente en Lite. No se ejecutaron builds/tests/typechecks ni pruebas dinámicas. |

**Regla de cierre:** la Fase 1 solo se declara terminada cuando el checklist aplicable esté HECHO en ambos repositorios, las diferencias aprobadas estén identificadas, y las verificaciones autorizadas tengan evidencia. Los estados PARCIAL, NO HECHO y NO VERIFICADO no se convierten en HECHO por antigüedad ni por porcentaje estimado.


### Reauditoría completa CORE — 17-12-2026

- HEAD Cuore V2: `a45527e494468ca26aed80017f7f8ece3954e8b7`.
- HEAD Lite main: `1faa8db8fb3e1bc4005901a28a09a05c2efe47eb`.
- Se reconciliaron CORE-01 a CORE-06 contra los árboles actuales de ambos repositorios. Resultado estático: los seis requisitos están HECHOS en Cuore y Lite.
- CORE-04: se revisó el árbol completo de `src/core/` y el entrypoint de cada edición; no se encontraron referencias/ramas de presentación por nombre de template en Core. Lite mantiene su Core autónomo.
- CORE-05: se revisó el wiring y los módulos actuales de Template Runtime; no hay implementación ni wiring de Module Runtime. Su construcción universal sigue pendiente de Fase 6 y no se contabiliza como completada.
- CORE-06: se contrastaron manifests, registry, authorities de preferencias, contexto, sesiones y rutas de renderizado. La configuración visual no concede autorización ni altera identidad/scope Tenant.
- CORE-01 a CORE-03: configuración/bootstrap, persistencia/cierre ordenado, ExecutionContext, EditionProfile, InstallationAuthority y BootstrapCoordinator están presentes y conectados en ambas ediciones.
- **Alcance de verificación:** auditoría estática de código y wiring. No se ejecutaron builds, tests, typechecks, GitHub Actions, pruebas HTTP/navegador ni despliegues.


### Cierre estático CTR-07 — Bee Cuore Lite (17-12-2026)

- HEAD de partida auditado: `4a7137211441c311e8d5843f68adc684dcff657d`.
- Se contrastó el catálogo neutral Lite con el contrato CTR-07 completado en Cuore V2. El catálogo Lite conserva sus 41 IDs y declara semántica tipada para todos los slots: proyección con selector/cardinalidad, template con input/keyProp o part interno con input/value.
- Inventario: 28 componentes declaran slots y 28 grupos de contratos tipados cubren esos componentes; la cobertura de componentes con slots es completa (28/28). Los componentes sin slots no requieren contratos de slots.
- Se endureció `TemplateRegistry`: cualquier componente que declare slots debe declarar `slotContracts`; la validación comprueba que cada slot esté cubierto exactamente una vez y que modo, selector/input y cardinalidad sean coherentes. Para componentes `bee-ui-*`, los contratos también se comparan con el catálogo canónico.
- Los cambios se implementan en los ficheros propios de Lite; no hay imports ni dependencias de runtime desde Cuore. La igualdad contractual no convierte a Lite en dependiente de la implementación de Cuore.
- **Límite:** Lite sigue sin renderers visuales interactivos propios. CTR-07 acredita el contrato neutral estático, no la proyección/renderizado en navegador; UI-01..UI-13 y CMP-06/CMP-07 conservan sus estados pendientes/parciales correspondientes.
- Auditoría estática únicamente. No se ejecutaron builds, tests, typechecks, Actions, HTTP, navegador ni despliegues.


### Cierre estático CTR-08 — Bee Cuore Lite (17-12-2026)

- Se incorporó en Lite, de forma independiente, el contrato de bindings ya definido en Cuore V2: valores `literal` JSON acotados y rutas `path` exclusivamente desde `page-data`, con segmentos limitados y fallback JSON opcional.
- Los bindings de props se limitan a `CORE_COMPONENT_PROP_KEYS` para componentes Core o a `bindingProps` explícitos para componentes custom; un prop no puede recibir valor literal y binding a la vez.
- Las acciones solo aceptan `kind: intent`, un `actionId` validado y payload formado por bindings declarativos; el evento debe existir en el contrato del componente. No se admiten callbacks/funciones ni referencias a servicios, base de datos, secretos o contexto de autorización.
- El renderer de composición no resuelve ni ejecuta estos bindings/intents. El contrato solo valida y describe; la resolución de datos y el dispatch autorizado quedan fuera del Template Runtime.
- Cuore y Lite mantienen el mismo contrato tipado, validación de composición y validación de registry, con implementaciones independientes y sin imports cruzados. Se corrigió además el tipo `TemplateActionIntentBinding` para declarar `forwardEventPayload`, que ya era validado por el validador.
- Auditoría estática únicamente. No se ejecutaron builds, tests, typechecks, Actions, HTTP, navegador ni despliegues.


### Auditoría e implementación Bee UI Renderer — Lite (17-12-2026)

- HEAD Cuore V2 consultado: ff1a352ab4c96987756c704987dd04e8dc966d1e (solo referencia).
- HEAD Lite de código al cierre: 6dcd57b14d3366caae52d63f3ed546d2e87441cb.
- Se corrigió el diagnóstico previo: Lite ya tenía renderer HTML SSR recursivo en composition-renderer.ts, shell SSR en surface-renderer.ts, rutas Dashboard/Public conectadas y browser runtime para CSS. No era correcto afirmar que Lite carecía de renderizado visual.
- Se añadió src/template-runtime/rendering/core-ui-renderer.registry.ts: 41 definiciones explícitas, una por cada ID del catálogo neutral, con guard de igualdad exacta al cargar.
- composition-renderer.ts consume el registry y renderiza HTML semántico; incorpora manejo SSR para navegación, breadcrumbs, inputs/selects/botones, tablas/listas, tabs, paginación, dialog y notification center. Los slots solo se materializan como projection cuando el contrato así lo declara; template/part no se fingen como proyección.
- Dashboard genera una composición y la pasa al renderer; Public valida la composición publicada y utiliza el mismo renderer. Existe también el endpoint POST /template-runtime/render-composition.
- Los bindings literales y paths page-data se resuelven cuando se entrega explícitamente contexto al renderer; no se ha conectado pageData de forma general. El bridge cliente emite `bee:template-intent` para intents declarados, pero no ejecuta acciones ni tiene allowlists/handlers de página conectados.
- Pendiente: conectar `bee:template-intent` con allowlists/handlers de página; slots template/part; props de colecciones coordinadas con Cuore; página showcase integral; auditoría visual/accesibilidad/responsive y verificación de ejecución.
- Commits: b19e6ffbc76c44c6872dd4bdec72776e9f3f9f9b (registry), fbea18f33089d3d01a7f8d11ef25594040fc36f8 (renderer), f67db1ad9c938734aba2ff28599ea491d21c5620 (hardening), b246b4697e9cea53732e1778331db7a814d18abe (auditoría), 60afc52f5027c9bfbc90d7c1b797b3ad65de7685 (event bridge), 8463c4254f79a7fd8d6df796f4a4797435789304 (serve bridge), afb5c92281091412c300edba1433c684c688735d (surface integration), d6b8739b494f73cad976d3c740065f7a8621233d (audit update), 59d8bfbae0e7b845e8eaa851ccc62f8448c43f96 (checklist update), acf16f7f7a46b5b3bf81130eb7eedd8a694ed566 (select event routing), 6dcd57b14d3366caae52d63f3ed546d2e87441cb (input/loading refinement).
- No se ejecutaron builds, tests, typechecks, GitHub Actions, pruebas HTTP/browser ni despliegues.


### Cierre estático del renderer Bee UI Lite — 17-12-2026

- Referencia Cuore V2 consultada, solo lectura: `c2c5bae89e133f0d4c12fce61313b034f793d0e8`.
- Lite main antes de esta actualización: `a1a26e162acc82d807f4e40d40f560db0d6571a8`.
- CMP-06/07/08/09/11 se han actualizado contra código: renderer SSR de 41 IDs, slots projection/template/part, pageData/componentData con allowlist, bridge de eventos con handlers por pageId y página de referencia autenticada.
- La página `/dashboard/ui-reference` genera una composición a partir de los 41 IDs canónicos, la valida con `validateComposition` y la renderiza con datos de muestra server-owned. Incluye muestras de slots template y part y handlers para inputs, checkbox, tabs, paginación y notificaciones.
- El Dashboard registra handlers de navegación allowlisted; Public recibe únicamente pageData construido desde la publicación del servidor.
- La cobertura completa de comportamiento de cada prop no queda cerrada: el contrato público de props sigue alineado con Cuore y no declara colecciones públicas en tabla/lista; los datos de muestra se inyectan por `componentData` server-owned. El renderer de icono aún no tiene catálogo gráfico equivalente. UI-14/UI-08/UI-12 permanecen PARCIAL.
- Estado de navegador/HTTP/build/typecheck/tests: NO VERIFICADO / no ejecutado. No se declara paridad visual ejecutada ni se cambia el estado de VER-05..VER-08.
- No se modificó Cuore ni se ejecutaron Actions, workflows, builds, tests, typechecks o despliegues.


### Nota de vigencia de auditorías históricas

Las auditorías anteriores que describían a Lite como carente de renderer visual, slots template/part o handlers se conservan como historial, pero han quedado superadas por el cierre estático del 17-12-2026. El estado vigente está en las filas UI/CMP/SUR actualizadas y en `lite-bee-ui-renderer-audit.md`. La verificación de navegador continúa NO VERIFICADA.


### Cierre estático de los cinco frentes del renderer Bee UI — Lite (17-12-2026)

- HEAD de referencia Cuore V2 (solo lectura): `674d836d4cb8710748eb1e3d580a0605bdc6d048`.
- Los frentes de handlers allowlisted, slots `template/part` y pageData server-owned ya estaban conectados estáticamente en el HEAD concurrente `6847ee108c0690f87ec0d93a76565bec408520e0`.
- Se completó la cobertura SSR de props del catálogo: page-actions start/end flex, form-layout rows, catalog view/rowKey, data-list trackKey, tabs idPrefix, action-button variant/icon/iconOnly y page-identity headingLevel.
- Se incorporó catálogo de 62 glifos SVG y aliases que cubren todos los nombres del mapa de iconos de Cuore V2. Se compararon estáticamente ambos mapas sin nombres faltantes.
- Auditoría estática final: 41 IDs únicos en catálogo, 41 entradas de renderer, 41 esquemas de props; sin faltantes ni sobrantes. Todas las props allowlisted tienen consumo en el renderer; datos de colecciones se aportan mediante `componentData` server-owned y allowlisted.
- Estado de los cinco frentes: handlers HECHO estáticamente; slots template/part HECHO estáticamente; pageData HECHO estáticamente; cobertura SSR/props de 41 componentes HECHO estáticamente; verificación real de navegador NO VERIFICADO.
- No se ejecutaron build/typecheck/tests/HTTP/browser/Actions/deploy. No hay evidencia de ejecución visual ni accesibilidad real; el último frente no se puede marcar HECHO sin abrir la aplicación en un navegador.


- HEAD Lite main al cierre documental de la reauditoría de los cinco frentes Bee UI: `f0d23487f437c1b679c9f3bd353e3962a1741459` (la actualización de referencia de Cuore queda en el commit documental posterior de esta línea).
- Referencia Cuore V2 consultada en solo lectura en esta sesión: `674d836d4cb8710748eb1e3d580a0605bdc6d048`.


### Reauditoría SUR-01/SUR-02 — Lite y contraste con Cuore V2 (17-12-2026)

- Se inspeccionaron las rutas reales de `/dashboard`, `surface-renderer.ts`, `composition-renderer.ts`, `core-ui-renderer.registry.ts`, `browser-runtime.js`, `composition-runtime.js` y manifests built-in.
- **Lite SUR-01: HECHO estáticamente.** La ruta `/dashboard` exige contexto Tenant, carga las preferencias, verifica template seleccionado/habilitado, construye y valida composición declarativa, renderiza el árbol mediante el registry de renderers y entrega la página a `renderTemplateSurface`. El shell integra CSS versionado y runtime de navegador.
- **Lite SUR-02: HECHO estáticamente.** El menú se genera desde `manifest.navigation` y `manifest.navigationVariant` usando `bee-ui-navigation-menu`; el browser runtime sustituye sus enlaces y variante al activar otro paquete. No depende de markup de menú duplicado por template.
- **Hallazgo histórico superado — contraste Cuore SUR-01:** la entrada Dashboard y el outlet dinámico ya están conectados; el estado actual de SUR-01 es HECHO estáticamente. SUR-02 dispone de componente reutilizable conectado a la navegación del manifest.
- No se ejecutaron builds, tests, typechecks, HTTP, navegador, Actions ni despliegues. La verificación de ejecución queda pendiente.


### Corrección SUR-01 — entrada real del Dashboard Cuore V2 (17-12-2026)

- Se revalidó el orden obligatorio y los dos TODO maestros antes de intervenir. HEAD inicial Cuore V2: `1f2f0e8d3f9f821e002a0764b0ff04f05d5770f5`; Lite main se consultó como referencia independiente y no se modificó.
- La auditoría del árbol Angular confirmó que no existen páginas funcionales de módulos registradas en `apps/web/src/app`: solo había un root y una página de referencia. El root autenticado montaba indebidamente el catálogo de referencia como si fuese el Dashboard. Las opciones de navegación de catálogo y configuración tampoco tenían páginas funcionales conectadas.
- Se creó `apps/web/src/app/ui/dashboard/bee-ui-dashboard-page.component.ts`. Es la entrada de Dashboard y construye una composición declarativa `bee-ui-page` con el header y estado vacío de Bee UI; entrega la composición al `BeeUiCompositionOutletComponent` y obtiene los IDs del manifest del template activo. La página de referencia permanece separada y ya no se muestra como Dashboard.
- `BeeUiRootComponent` monta ahora `bee-ui-dashboard-page` tras autenticación, conservando el shell, preferencias Tenant, selección de template, apariencia y menú. Los tres manifests built-in limitan por ahora la navegación a la ruta realmente implementada `/dashboard`; se retiraron enlaces muertos a catálogo/configuración, sin inventar páginas de módulos.
- **SUR-01 Cuore V2: HECHO estáticamente en el alcance de entrada/renderizado.** El Dashboard autenticado usa el Template Runtime y el outlet dinámico desde su entrada. La integración incompleta de la página de miembros es un hallazgo independiente de SUR-07 y no reabre SUR-01.
- Lite mantiene su implementación SSR independiente y SUR-01 HECHO estáticamente. No se copiaron componentes ni runtime entre repositorios.
- Commits Cuore: `2f238499814b22e7587b552596a40a84f27c09b9` (composición de Dashboard), `d8fae9cc9a6d7281ca0065fd4422a70a0b8d46de` (root autenticado), `f49e14361d45067f090829353edf2af2101d03c7`, `9306ee2a3c0920bab031591c4bc052cfd13639cf` y `49edf8dcde1d397a00dd8747f1d0426aee4618e2` (navegación de Aura, Aura Unstyled y Obsidian).
- Verificación estática de código y commits; no se ejecutaron build, tests, typecheck, GitHub Actions, navegador, HTTP ni despliegues. El renderizado en ejecución queda NO VERIFICADO.


### Auditoría consolidada CORE/CTR — 18-12-2026

- Ramas auditadas: Cuore V2 (v2) y Bee Cuore Lite (main). Lite mantiene Core, renderer SSR y browser runtime propios; Cuore conserva su implementación multitenant y renderer Angular. No se introducen imports cruzados ni dependencia de Angular en Lite.
- CORE: CORE-01..CORE-06 se mantienen HECHOS estáticamente en ambas ediciones. CORE-05 significa separación de Template Runtime y Module Runtime; no declara implementado el Module Runtime universal, que sigue en Fase 6.
- CTR: CTR-01..CTR-10 quedan HECHOS estáticamente en ambos repositorios. El catálogo neutral, manifest.contract.ts, component.contract.ts, composition-validator.ts y core-component-props.validator.ts son byte-identical. Los 41 allowlists públicos de props coinciden exactamente, sin diferencias de claves ni orden. Cuore registra 41 renderers Angular y Lite 41 renderers SSR independientes. Ambos catálogos declaran 28 componentes con slots.
- Correcciones Lite: se añadió slotKey al tipo de composición y se adoptó la misma validación de Cuore; se alinearon las props públicas columns/rows, tabs/activeId, page/pageCount/totalItems/pageSize y notification-center.items; el renderer SSR ahora selecciona templates keyed de form-layout por campo, repite el template único de data-list con item/index, consume tabs/activeId y replica el rango de paginación de Cuore. Se añadió responsive para filas de formulario.
- Auditoría automática: scripts/audit-template-component-parity.mjs ahora compara contrato de manifest/composición, catálogo, validadores byte-identical, allowlists exactas, semántica SSR y registros de renderer. El script se actualizó, pero no se ejecutó.
- Documentación sincronizada: filas CORE/CTR/UI/CMP/SUR-03/SUR-05/SUR-07, inventarios, bloqueos y orden de trabajo se reconciliaron en ambos TODO maestros. Se actualizaron lite-bee-ui-renderer-audit.md y phase-1-template-css-runtime-parity.md en Lite. Los registros históricos que describen a Lite sin renderer, sin slots template/part o sin handlers quedan superados y no representan el estado vigente.
- Verificación: auditoría estática de código y documentación. No se ejecutaron builds, typechecks, tests, scripts, HTTP, navegador, GitHub Actions, workflows ni despliegues. El funcionamiento en ejecución, accesibilidad efectiva y fidelidad visual siguen NO VERIFICADOS.
- Pendiente fuera del cierre CORE/CTR/SUR: CMP-10 está HECHO estáticamente en ambas ediciones. SUR-05 y SUR-07 están HECHOS estáticamente en ambas ediciones tras los cierres del 18-12-2026. La verificación visual, accesibilidad efectiva y ejecución HTTP/browser siguen NO VERIFICADAS.

### Evidencia cruzada SUR-07 — Cuore V2 (18-12-2026)

La columna Cuore se rectificó a PARCIAL tras inspeccionar el árbol completo `apps/web/src/app/`: el root integra shell/menú y Dashboard usa el composition outlet, pero la única composición extensa de formularios, catálogos, notificaciones y feedback está en `BeeUiReferencePageComponent`, con datos ficticios locales. No hay páginas funcionales de módulos conectadas que demuestren consumo de Bee UI. El detalle y la decisión están registrados en el TODO maestro de Cuore V2, commit `d72dbc0c3ff0af8b8f969555bd7e0199b1686af1`. La columna propia de Lite permanece PARCIAL; esta rectificación no implica paridad completada ni cambios en el código de Lite.


### Evidencia cruzada SUR-07 — avance de Cuore (18-12-2026)

Cuore migró el formulario real de login al outlet Bee UI dinámico: campos, acciones y error usan componentes del catálogo con datos de página e intents allowlisted. El formulario conserva el POST de autenticación y validación nativa. Referencias: commits `eaeb29d6272118df39125afb8beb1501378e8358` y `22be5660502f9478a314161dcefd9a6c02513a83`; evidencia y estado en TODO Cuore commit `86ae613c986a569cda28c2d789b3d3238fd0e3e1`. Hallazgo histórico: en esa auditoría SUR-07 seguía PARCIAL en ambas ediciones. La revisión del 18-12-2026 confirma Lite HECHO estáticamente y reabre Cuore como PARCIAL por falta de ruta/enlace de la página de miembros.


### Evidencia cruzada SUR-07 — Cuore V2 (18-12-2026)

Evidencia histórica de implementación de miembros en Cuore: el componente usa Bee UI y consume el Core API autenticado; el backend usa referencias efímeras enmascaradas y same-origin en mutaciones cookie. Sin embargo, la auditoría actual confirma que el componente no está enlazado desde los manifests ni seleccionado por ruta. El commit documental `2195607dd88e2463e6b8ab8c59ccf16ca570707d` no demuestra por sí solo esa integración.


### Cierre estático SUR-05 — Cuore V2 (18-12-2026)

- Se incorporó en Cuore V2 un registry SSR explícito e independiente de los 41 componentes del catálogo Bee UI: `src/template-runtime/rendering/core-ui-renderer.registry.ts`.
- `src/template-runtime/rendering/composition-renderer.ts` se completó para resolver bindings desde pageData, datos server-owned allowlisted, renderers semánticos de controles/tablas/listas/tabs/paginación/dialog/notificaciones y los tres modos tipados de slots.
- Los slots template materializan las plantillas keyed de `bee-ui-form-layout` y la repetición de `bee-ui-data-list`; los slots part se muestran solo cuando el input declarado habilita la parte. Los slots projection conservan su proyección declarada.
- La ruta Public y el endpoint de renderizado consumen este renderer. No hay imports cruzados ni dependencia del runtime Lite: es código propio del repositorio Cuore.
- Commits: registry `8ba891e59b1d9044ba3c5ef542248bbb3903fc15`; renderer `29e498b7c9717b18db391e6f166df8e0303a84ea`.
- **SUR-05 Cuore: HECHO estáticamente.** No se ejecutaron builds, typechecks, tests, HTTP, navegador, Actions ni despliegues; la fidelidad visual y ejecución siguen NO VERIFICADAS.

### Cierre estático SUR-07 — Lite (18-12-2026)

- La ruta autenticada `GET /dashboard/public` genera una composición validada Bee UI con page identity, form section, form fields, selects, text inputs, action buttons, notice y catálogo de plantillas reales del registry.
- La composición usa los slots contractuales `page/header/default`, `page-header/default/actions`, `form-section/default`, `form-actions/end` y `catalog/table`.
- El bridge registra handlers por `pageId=dashboard-public-site`. Los intents guardan borrador (`PUT /tenant/public-site/draft`), publican (`POST /tenant/public-site/publish`), retiran publicación (`DELETE /tenant/public-site/publication`) y abren el sitio público. El estado se carga desde `GET /tenant/public-site`.
- La autoridad Lite mantiene autorización Owner/Admin y validación same-origin para mutaciones cookie; la pantalla no introduce endpoints ni permisos alternativos. El feedback se actualiza mediante `bee-ui-notice` y errores de autorización pasan a modo solo lectura.
- Lite conserva SSR, bridge, authority y rutas propias; no importa componentes ni runtime de Cuore.
- Commits: ruta `60dcd0db3467fecea249fe377d1ef61b85d83aa7`, ajuste de slots `a27a06654d77eac216879c82cc663541f1ea34c3`, handlers `8f0e9d2b04d4084faa1933393a926095f696ebfe`; correcciones de allowlist/feedback `95ae05e92ad0f5b109dd87b7337578448919df83` y `f1ef91e12e26ef3f89346ca3901df0a899510a8d`.
- **SUR-07 Lite: HECHO estáticamente.** No se ejecutaron builds, typechecks, tests, HTTP, navegador, Actions ni despliegues; ejecución y fidelidad visual siguen NO VERIFICADAS.


### Evidencia ampliada SUR-07 — administración de miembros y sitio público en Lite (18-12-2026)

- `GET /dashboard/members` está conectado desde la navegación de los tres manifests built-in. Renderiza mediante composición Bee UI SSR el directorio real del Tenant, selector de miembro, controles de rol/estado, feedback y paginación.
- La ruta recibe `MembershipAuthority` y `AccountAuthority` desde el composition root; `src/index.ts` registra además las rutas API protegidas de miembros. Las operaciones de cambio de rol/estado se conectan mediante intents declarativos a `PATCH /tenant/members/:memberMask/role` y `PATCH /tenant/members/:memberMask/status`.
- Los identificadores y cursores expuestos son referencias efímeras enmascaradas, vinculadas a principal y tenant, con expiración; las rutas resuelven la máscara en servidor y validan same-origin para mutaciones cookie. Las operaciones de administración exigen permisos de Owner/Admin; no se ofrecen cambios para Owner ni roles personalizados protegidos.
- La paginación usa cursores enmascarados y carga incremental; no expone IDs internos ni cursores Mongo al navegador.
- `GET /dashboard/public` aporta una segunda página de negocio Bee UI para editar el sitio público, mostrar el catálogo real de plantillas y guardar/publicar/retirar la publicación mediante la autoridad Lite existente.
- Commits de la página de miembros: `2c628b563cdc0065256294daf1bc9dbad65b2207`, navegación `bfb16b75f5d7b7d7d8ecab439e4737e356dcee9d`, intents `f940c4bafb23f7fadd69f8e327506a22072aadbb`, máscaras `87f365297bad7623aebbb63005f46e39e2420340` y `f7a5746ccfe3c66de8d31d7d8054e983dc3df7a8`, paginación `58b404ce85f56ce39d665a1accb13d657c639dd0` / `3a6ea6b24a629dc75ee9bb77b46c4c78a1ea1667`.
- **SUR-07 Lite: HECHO estáticamente.** No se ejecutaron builds, typechecks, tests, HTTP, navegador, Actions ni despliegues; la ejecución visual y el comportamiento real siguen NO VERIFICADOS.

### Cierre estático SUR-07 — Bee Cuore Lite (18-12-2026)

- Se conectó `/dashboard/public` como composición Bee UI SSR validada con el manifest activo: identidad de página, formulario con selectores/campos, catálogo de plantillas, notice y acciones declarativas para guardar borrador, publicar y retirar publicación. Los intents se registran por `pageId` y llaman a las APIs `/tenant/public-site/*`; las rutas requieren sesión Tenant y Owner/Admin, y las mutaciones con cookie exigen same-origin.
- Se añadió además `/dashboard/members` con renderer SSR propio de Lite: formulario de selección/rol/estado, catálogo tabular, feedback y carga paginada. Consume las authorities de membresía y cuentas del Core Lite; el servidor revalida rol y Tenant en cada operación. Owner y roles personalizados quedan protegidos en la UI y en MembershipAuthority.
- Las referencias de miembro y cursor son UUID efímeros en memoria, con TTL de 10 minutos, límite global y scope por principal/Tenant/tipo. La API no devuelve `userId`, `tenantId` ni el ID persistido de membresía; los PATCH reciben `memberMask`, exigen same-origin cuando usan cookie e invalidan la referencia tras el cambio. Los cursores también se enmascaran.
- Lite conserva su implementación SSR/browser independiente; no importa componentes Angular ni runtime de Cuore. Cuore mantiene su página Angular de administración de miembros.
- Referencias principales de implementación Lite: `457e2ff13c08d391a64d1784ebd9f94abeb9e7c6` (página pública Bee UI), `8189a6a43b90d5de0aa5af9af2997c00abc273ac` y `b64a273a198fbaad4476a8386a318a69e2ad4f88` (contrato de composición pública), `2c628b563cdc0065256294daf1bc9dbad65b2207` (página SSR de miembros), `87f365297bad7623aebbb63005f46e39e2420340` y `f7a5746ccfe3c66de8d31d7d8054e983dc3df7a8` (referencias opacas y API de miembros), `3a6ea6b24a629dc75ee9bb77b46c4c78a1ea1667` (paginación/intents). `e8a334fbc3ec3a0d84ae92c66b83e92a191c21d7` (validación explícita de referencias UUIDv4). Wiring: `ed3f6f8a0f558d8faceadaeddd657039246548f4`; navegación: `bfb16b75f5d7b7d7d8ecab439e4737e356dcee9d`.
- Estado: **SUR-07 HECHO estáticamente en Cuore V2 y Lite**. La verificación en navegador/HTTP, accesibilidad efectiva y funcionamiento en ejecución siguen NO VERIFICADOS. No se ejecutaron builds, tests, typechecks, scripts, Actions ni despliegues.

### Auditoría SUR — revisión de integración (18-12-2026)

**Resultado:** SUR-01 a SUR-07 HECHOS estáticamente en Lite. No se ha detectado una carencia estática que impida cerrar el bloque en esta edición.

- SUR-01: `/dashboard` y sus superficies se generan mediante SSR con composición validada y `renderTemplateSurface`; el renderer y el browser runtime se sirven desde rutas/activos Lite.
- SUR-02: los tres manifests built-in declaran navegación y `surface-renderer.ts` la materializa con Bee UI; el browser runtime actualiza el menú al cambiar de template.
- SUR-03: el renderer SSR usa componentes Bee UI de header, identidad, acciones, navegación y página; las páginas funcionales los reutilizan.
- SUR-04: `BeeLiteTemplateRuntime` carga el paquete/hoja versionada, mantiene la hoja activa hasta que carga la nueva, actualiza clase raíz/navegación y persiste selección Tenant por API.
- SUR-05: registry SSR de 41 componentes y renderer semántico para slots projection/template/part, bindings y controles/tablas/listas/tabs/paginación/dialog/notificaciones.
- SUR-06: Dashboard y Public se renderizan como superficies diferenciadas, con `data-bee-surface`, metadatos SEO/noindex apropiados y stylesheet versionada por template.
- SUR-07: `/dashboard/members` y `/dashboard/public` están enlazadas en los tres manifests built-in. Las rutas SSR renderizan composiciones Bee UI; sus intents consumen APIs autenticadas de miembros y sitio público con permisos/feedback. Lite mantiene implementación independiente.
- No se ejecutaron builds, typechecks, tests, HTTP, navegador, GitHub Actions ni despliegues. La verificación visual y las transiciones reales de template siguen pendientes.


### Auditoría REG-04 — columna Cuore V2 (18-12-2026)

- Se revisaron las rutas del Template Runtime, el registry, la autoridad de preferencias por Tenant, el renderer de superficies, las rutas de publicación pública, el composition root y el árbol TypeScript de Core/Template Runtime.
- `TemplateRegistry` registra manifests validados y expone `get(id, version)` / `list()`. El endpoint `GET /template-runtime/templates` descubre los paquetes desde `registry.list()`; la validación y renderizado de composición resuelven el manifest mediante ID/versión del mismo registry.
- Las rutas de sitio público resuelven la versión publicada mediante `templates.get(publication.templateId, publication.templateVersion)`. El renderer de superficies recibe un `TemplateManifest` y obtiene navegación, variante, layouts y assets desde él. La autoridad Tenant calcula las plantillas disponibles desde `registry.list()` y filtra por capacidades/layout, no por una lista de IDs.
- No se encontró una lista condicional de nombres de plantilla en Core ni una rama de renderizado por Aura/Obsidian. La lista `BUILTIN_TEMPLATE_MANIFESTS` es el punto explícito de registro de paquetes built-in, no una selección condicional dentro de Core.
- Se mantienen localizados para REG-08 los fallbacks nominales actuales (`aura` como fallback en preferencias Tenant y en `GET /public`); no se consideran una carencia del mecanismo de descubrimiento y no se modifican en REG-04.
- **REG-04 Cuore: HECHO estáticamente.** No se ejecutaron builds, typechecks, tests, scripts, HTTP, navegador, GitHub Actions ni despliegues. La implementación Lite no se modificó; su columna propia REG-04 sigue PARCIAL.

### Sincronización cruzada SUR-07 — cierre de Cuore V2 (18-12-2026)

- El TODO maestro de Cuore V2 registra ahora el cierre estático de la ruta `/dashboard/members`: selección exclusiva por pathname, navegación común en los tres paquetes y registry backend, y feedback Bee UI para 403.
- Se sincroniza únicamente la columna Cuore de esta tabla. No se modifica la implementación de Lite: su SSR, navegación, authorities y página de miembros continúan siendo independientes y HECHOS estáticamente.
- Referencia de implementación Cuore V2: commits `db5032a3e57c79616fe986de5aec43e732571890`, `33b5f20e3c6725204742a8d23aacfe76aa0ec12f`, `5a5f7ad616ad69cfbc0df360f15adaf260e3f4c1`, `07a9419dba22fd230d202bf04b4f4d271feca99e`, `288f2f59acff5d775a43109b48ad4abc83a2db61` y `0e6eed790394c6223b34d3ccf9ae3b8fdd885e90`.
- La ejecución HTTP/browser, el deep-link directo, la accesibilidad efectiva y la fidelidad visual no se han probado. No se ejecutaron builds, typechecks, tests, scripts, Actions ni despliegues.


### Auditoría REG-05–REG-10 — columna Cuore V2 (18-12-2026)

- **REG-05 — HECHO estáticamente.** Se añadió `TEMPLATE_RUNTIME_VERSION` y `satisfiesRuntimeRange` con validación de versión semántica y rangos exactos/caret/tilde. El registry rechaza manifests incompatibles y sintaxis no soportada; la resolución pública conserva ID + versión exacta.
- **REG-06 — HECHO estáticamente.** Los estados de paquete viven en MongoDB (`template_package_lifecycle`), con índice único por ID/versión, inicialización idempotente de built-ins y transiciones controladas mediante compare-and-set. La plataforma puede consultar y cambiar estados mediante rutas protegidas por PlatformMembership, MFA y auditoría.
- **REG-07 — HECHO estáticamente.** Preferencias separadas por `tenantId` con índice único; el Tenant se obtiene de ExecutionContext validado. Owner/Admin seleccionan y habilitan/deshabilitan; no se aceptan IDs de Tenant desde el cliente. La selección inválida se reconcilia contra plantillas globalmente habilitadas.
- **REG-08 — HECHO estáticamente.** Se elimina el fallback nominal a Aura. `defaultFor` se declara en manifest y se valida; servidor y navegador eligen un default por superficie, ordenado y disponible. SSR público puede renderizar con el fallback solo si la composición también valida; de lo contrario devuelve error controlado.
- **REG-09 — PARCIAL.** Ya existe gestión persistente de estados, enable/disable y selección por Tenant. No se implementa una instalación/actualización/desinstalación ficticia basada solo en registrar manifests: el repositorio aún no define un bundle instalable que contenga y distribuya manifest, CSS/assets y metadatos de integridad; el runtime Angular consume paquetes compilados.
- **REG-10 — NO HECHO.** Sin bundles inmutables, checksums, historial de artefactos y puntero de versión activa no se puede ofrecer rollback real de paquete/assets. Depende de definir e implementar el formato/almacenamiento de REG-09.
- No se ejecutaron builds, typechecks, tests, scripts, HTTP, navegador, GitHub Actions ni despliegues. La verificación realizada es estática mediante lectura de código y confirmación de wiring/rutas.
- Commits principales de implementación Cuore: `14ec296`, `48aa79f`, `6035b65`, `b26d32f`, `276d7fc`, `a932703`, `850f846`, `d920c08`, `4faeecd`, `71b25fa`, `ec1d513`, `2b0103c`, `d6b74d2`, `5a381d9`, `7308c4c`, `0c33d39`, `833ab4b`, `082950e`, `e153641`, `9951786`, `7cdaf91`.

- Commits complementarios Cuore tras la auditoría inicial: `a20d1a3` (compatibilidad también en runtime browser), `5dbc5e1` (patrón SemVer corregido), `5f206cd`/`082950e` (wiring de rutas de ciclo de vida/publicación), `e153641` (guardia de composición por estado global) y `7cdaf91` (reconciliación segura de preferencias Tenant).
- Fallback browser Cuore ampliado para probar secuencialmente las plantillas restantes y limitado a las habilitadas para el Tenant cuando sus preferencias ya están cargadas: commits `cc481cd` y `9b983f9`.

### Seguimiento de REG-09/REG-10 en Cuore V2 (18-12-2026)

- Se sincroniza únicamente la columna de Cuore: bundle manifest+CSS inmutable, validación, almacenamiento MongoDB, SHA-256/SRI, instalación/actualización/desinstalación lógica, puntero de versión activa y rollback con MFA.
- Cuore REG-09 y REG-10 quedan HECHOS estáticamente. Commits de referencia: `cb10be0`, `bd5bf1b`, `e340c09`, `2237c16`, `ca5209b`, `13c32fe`, `1c68a1b`, `5a72828`, `8c50402`, `d103feb`.
- **Lite no se modifica**: su implementación independiente mantiene REG-09 y REG-10 NO HECHO hasta implementar y auditar su propio flujo SSR/paquetes.
- No se ejecutaron builds, typechecks, tests, HTTP, navegador, GitHub Actions ni despliegues.


### Cierre estático REG-01–REG-10 — Bee Cuore Lite (18-12-2026)

- Se releyó el TODO maestro de Cuore V2 y el de Lite antes de intervenir. HEAD auditado al cierre: `42904c23b191470552db24559b434207f44bc8e5` en `main`. Lite conserva su propio Core, registry, persistencia MongoDB, rutas Fastify, renderer SSR y browser runtime; no importa código de Cuore ni Angular.
- REG-01/02/03 se reauditaron y permanecen HECHOS: registry de servidor, tres manifests built-in, copia profunda/congelación y validación defensiva.
- REG-04: las rutas SSR, catálogo de componentes, composiciones, preferencias y sitio público descubren por TemplateRegistry. Los paquetes instalados se restauran en el mismo registry; no hay selección por nombre de template en Core.
- REG-05: `LITE_TEMPLATE_RUNTIME_VERSION` y `satisfiesRuntimeRange` validan SemVer estable y rangos exactos, caret y tilde. El registry rechaza versiones/rangos inválidos o incompatibles; las rutas resuelven ID y versión exactos.
- REG-06: lifecycle persistente de built-ins y paquetes en `lite_template_package_lifecycle`; estados installed/enabled/disabled/error/uninstalled. `lite_template_package_active_versions` mantiene un puntero único por templateId y `reconcileActiveVersions` repara estados/punteros tras reinicio.
- REG-07: `tenant_template_preferences` conserva enabledTemplateIds y selectedTemplateId bajo índice único tenantId. El Tenant se toma de ExecutionContext verificado; solo Owner/Admin pueden seleccionar o cambiar opt-in. Lite sigue siendo una instalación con un Tenant.
- REG-08: manifests declaran `defaultFor`; fallback determinista por superficie y orden estable. SSR y browser eligen alternativa habilitada si la selección no existe, es incompatible o el CSS falla. Un artefacto alterado se marca error y se excluye; el sitio público prueba fallback compatible.
- REG-09: `lite_template_package_artifacts` guarda manifest+CSS inmutables por ID/versión, SHA-256 del manifest+CSS y SRI del CSS. Límite CSS 1 MiB; validación de runtime, SemVer, componentes Bee UI existentes, scope CSS y rechazo de imports/URLs/escapes/constructos ejecutables. No admite JavaScript ni assets ejecutables. Rutas Owner/Admin protegidas por sesión Tenant y same-origin para cookies permiten inventario, instalación, activación, actualización por nueva versión, desactivación y desinstalación lógica.
- REG-10: rollback restaura una versión inmutable, verifica SHA-256/SRI y cambia el puntero activo. El endpoint de CSS solo sirve la versión habilitada y activa; SSR/browser mantienen fallback si el artefacto no está disponible o falla integridad.
- Evidencia de código principal: `runtime-compatibility.ts`, `template-registry.ts`, `tenant-template-authority.ts`, `template-package-authority.ts`, `browser-package-catalog.ts`, `template-routes.ts`, `surface-renderer.ts`, `assets/template-runtime/browser-runtime.js`, `src/index.ts`.
- **REG-01–REG-10 Lite: HECHOS estáticamente.** No se ejecutaron builds, typechecks, tests, scripts, HTTP, navegador, GitHub Actions, workflows ni despliegues. La ejecución y fidelidad visual siguen NO VERIFICADAS.


### Cierre estático PKG-04–PKG-06 — Bee Cuore Lite (18-12-2026)

- PKG-04: `initializeBuiltins()` comprueba que cada manifest usa exactamente `CORE_COMPONENT_CATALOG` y que los tres manifests declaran el mismo contrato de slots. Una divergencia impide registrar los paquetes built-in.
- PKG-05: se alinea el descriptor de navegador con el manifest; Aura pasa de `1.0.6` a `1.0.7` por la modificación de su hoja CSS. Aura Unstyled y Obsidian permanecen en `1.0.2`. El arranque valida versión, modo y root class entre ambos catálogos; el runtime sirve el CSS con versión en la URL.
- PKG-06: se aplica la misma validación de aislamiento a los tres CSS built-in al iniciar y a los paquetes instalados. Cada selector debe estar anclado al root class de la plantilla; se bloquean `@import`, `url()`, escapes CSS y constructos ejecutables. Aura deja de descargar una fuente desde Google Fonts; conserva una pila tipográfica local con fallback.
- Se mantiene el aislamiento de repositorios: Lite valida y carga sus assets desde su propio `assets/templates/`, sin imports de Cuore.
- Auditoría estática únicamente. No se ejecutaron builds, typechecks, tests, scripts, HTTP, navegador, GitHub Actions ni despliegues; la ejecución visual sigue NO VERIFICADA.


### Cierre estático CSS-02/04/05/06 — Bee Cuore Lite (18-12-2026)

- CSS-02: el SSR publica el stylesheet del paquete activo y le asigna el mismo ID que espera el runtime de navegador. Al inicializar, el runtime reconoce la hoja ya cargada y no descarga una segunda copia; al cambiar de paquete conserva la hoja anterior hasta que la nueva termina de cargar.
- CSS-04: cada superficie es un documento SSR completo; navegar a otra ruta destruye el documento anterior y su stylesheet. Dentro de la misma página, `#clearStylesheet()` elimina hojas activas/pendientes cuando se abandona una superficie de template.
- CSS-05: built-ins usan la versión del manifest en `?v=`; los paquetes instalados incluyen ID y versión en la ruta. El endpoint resuelve versión exacta y aplica caché `immutable`.
- CSS-06: se extrae el CSS estructural del string `<style>` inline a `assets/template-runtime/structural.css`, servido por una ruta estática version-neutral. El stylesheet del paquete sigue siendo la fuente de tokens scoped; los estilos inline restantes del renderer solo representan valores de layout dinámicos, no duplican tokens.
- Lite mantiene renderer SSR y browser runtime propios; no comparte implementación con Cuore.
- Auditoría estática únicamente. No se ejecutaron builds, typechecks, tests, scripts, HTTP, navegador, GitHub Actions ni despliegues. La carga real, la retirada y el cache siguen NO VERIFICADOS en ejecución.


### Cierre estático CSS-08/CSS-09 — Bee Cuore Lite (18-12-2026)

- CSS-08: el modo se determina por estado explícito del runtime (`light`/`dark`) y preferencia local scoped; el runtime publica `data-bee-active-mode` y los tres CSS seleccionan la paleta mediante ese atributo. No se encontró uso de `prefers-color-scheme` ni detección automática del sistema.
- CSS-09: Aura, Aura Unstyled y Obsidian declaran `defaultMode: light` en manifest y descriptor de navegador. El arranque compara ambos metadatos y falla cerrado si divergen.
- Auditoría estática de manifests, runtime y tres hojas CSS. No se ejecutaron builds, typechecks, tests, HTTP, navegador ni despliegues; la persistencia visual sigue NO VERIFICADA en ejecución.


### Cierre estático UI-16 — Bee Cuore Lite (18-12-2026)

- Auditoría de `src/template-runtime/rendering/core-ui-renderer.registry.ts` y `composition-renderer.ts`: el registry define los 41 renderers semánticos; el renderer recursivo recibe manifest/composición/pageData/componentData acotado y no importa MongoDB, Core authorities, sesión, request, APIs ni acceso al entorno.
- Las operaciones de negocio permanecen en las rutas/páginas de `src/template-runtime/http/template-routes.ts`, que invocan explícitamente `MembershipAuthority`, `AccountAuthority`, `TenantTemplateAuthority`, `LitePublicSiteAuthority` y `LiteTemplatePackageAuthority`. Los componentes neutrales no consultan repositorios ni deciden permisos.
- **UI-16 Lite: HECHO estáticamente.** No se ejecutaron builds, typechecks, tests, HTTP ni navegador; la verificación dinámica sigue NO VERIFICADA.


### Cierre estático SEC-01/SEC-03/SEC-04 — Bee Cuore Lite (18-12-2026)

- SEC-01: `TemplateManifest` y allowlist de `TemplateRegistry` solo contienen metadatos visuales; no pueden definir permisos, roles, identidad ni Tenant. Navegación solo admite rutas locales. Cada ruta sensible resuelve sesión desde `SessionAuthority` y las operaciones de gestión consultan las authorities del Core Lite.
- SEC-03: los paquetes instalables son manifest+CSS; no admiten JavaScript ni assets adicionales. CSS bloquea imports, URLs, escapes y constructos ejecutables. Las composiciones solo aceptan valores declarativos y action intents ligados a eventos declarados; no aceptan callbacks. Auditoría de renderer/bridge sin `eval`, `Function`, `innerHTML` ni `outerHTML`.
- SEC-04: las hojas built-in se validan al arrancar y las hojas custom al instalar; cada selector debe quedar anclado al token exacto del root class del paquete. Los assets se sirven mediante rutas específicas/versionadas. `structural.css` es el CSS neutral compartido del shell, no una hoja de skin.
- **SEC-01, SEC-03 y SEC-04 Lite: HECHOS estáticamente.** No se ejecutaron builds, typechecks, tests, HTTP, navegador ni despliegues; la comprobación dinámica sigue NO VERIFICADA.


### Cierre estático SEC-05 — Bee Cuore Lite (18-12-2026)

- Browser runtime intenta la selección, y ante fallo de carga CSS prueba secuencialmente otras plantillas habilitadas; SRI fallido no se considera carga correcta. Si no queda ninguna, falla de forma explícita.
- Dashboard, Miembros, Configuración, Referencia y gestión Public convierten errores de composición/renderizado en estados controlados o HTTP 500 genérico. Se añadieron capturas explícitas alrededor del renderizado de Miembros y Configuración para evitar errores sin manejar.
- El sitio público resuelve fallback compatible por `defaultFor`, renderiza un estado accesible `role=alert` si la composición no es válida y devuelve 503 sin cache ante fallo de shell. Artefactos custom con hash/SRI inválido se marcan `error` y se excluyen del catálogo.
- No se exponen stacks ni detalles internos en respuestas controladas. **SEC-05 Lite: HECHO estáticamente.** No se ejecutaron builds, typechecks, tests, HTTP, navegador ni despliegues; la ejecución sigue NO VERIFICADA.


### Cierre estático PERF-01/PERF-02 — Bee Cuore Lite (18-12-2026)

- PERF-01: las superficies SSR enlazan el CSS estructural común y únicamente la hoja de la plantilla activa. El catálogo browser publica metadata; no descarga hojas de paquetes inactivos. Al cambiar, el runtime carga la hoja solicitada y solo recurre a otras hojas si la activa falla.
- PERF-02: `composition-renderer.ts` y `surface-renderer.ts` son funciones deterministas sobre sus argumentos; no usan reloj, aleatoriedad, UUID ni temporizadores. El orden de fallback por `defaultFor` e ID es estable. Persistencia/lifecycle usan timestamps, pero estos no participan en el HTML generado.
- **PERF-01 y PERF-02 Lite: HECHOS estáticamente.** No se ejecutaron mediciones, builds, tests ni navegador; latencia, memoria, bytes y determinismo observado siguen NO VERIFICADOS en ejecución.


### Cierre estático PKG-02/PKG-03 y QUA-02/QUA-04 — Bee Cuore Lite (18-12-2026)

- PKG-02: Aura Unstyled tiene su propio archivo CSS, todos sus selectores están anclados a `.bee-template-aura-unstyled`, no importa ni referencia reglas del root Aura. El validador de arranque comprueba el scope.
- PKG-03: Obsidian tiene su propio archivo CSS, anclado a `.bee-template-obsidian`, sin imports ni referencias a los otros roots. El validador de arranque comprueba el scope.
- QUA-02: `#syncAppearance()` mantiene sincronizados los atributos de template/modo en `html` y `body`; los CSS consultan el atributo de modo explícito.
- QUA-04: el modo inicial se obtiene de `template.defaultMode`; el registry limita los valores a `light` o `dark`, y la versión de navegador conserva ese default. Los tres built-ins parten de `light`.
- Auditoría estática; aislamiento visual y comportamiento de apariencia en navegador siguen NO VERIFICADOS.


### Cierre estático QUA-01 — Bee Cuore Lite (18-12-2026)

- Se añade un control visible de tema al topbar Dashboard. El control consulta y cambia el único estado de `BeeLiteTemplateRuntime`, actualiza `aria-pressed`/label y se resincroniza al cambiar de template.
- El modo pasa a ser único por scope de instalación, no por template; al cambiar de Aura a Aura Unstyled u Obsidian conserva el modo seleccionado. Se migra la clave localStorage anterior por template a la nueva clave global de instalación.
- El SSR publica el defaultMode del manifest en `data-bee-active-mode` y ejecuta un bootstrap pequeño antes de cargar CSS para aplicar la preferencia local guardada y reducir el flash inicial.
- QUA-03 sigue PARCIAL: la preferencia permanece en localStorage de cada navegador, con scope fijo `lite`; falta conectarla al contexto autenticado y persistirla server-side para sincronización entre dispositivos.
- Auditoría estática; no se ejecutaron builds, typechecks, tests, HTTP ni navegador.


### Cierre estático CSS-07 — Bee Cuore Lite (18-12-2026)

- Se incorpora un pipeline Tailwind CSS v4 propio de Lite, sin importar ni compartir código del workspace Cuore.
- `assets/template-runtime/tailwind.css` importa únicamente theme/utilities, configura el prefijo `tw:` y liga la variante `dark:` al atributo explícito `data-bee-active-mode="dark"`; no introduce Preflight/reset global.
- Las fuentes de escaneo quedan limitadas a `src/` y `assets/` del repositorio Lite.
- `package.json` declara `tailwindcss` y `@tailwindcss/cli` en versión 4.3.5. El script `build:css` genera `dist/template-runtime-utilities.css` y el build principal lo ejecuta antes de TypeScript.
- La ruta `GET /template-runtime/utilities.css` sirve el CSS generado; SSR enlaza esa hoja en las superficies Dashboard y Public entre el CSS estructural y el CSS del template.
- El pipeline está conectado estáticamente. No se instalaron dependencias ni se ejecutaron build, typecheck, tests, HTTP, navegador, Actions o despliegues. La generación real y las utilidades aplicadas visualmente quedan NO VERIFICADAS.
- Commits de implementación: `88b13aa`, `317af81`, `1d70158`, `1c89fea`, `432a69d`.


### Auditoría y cierre estático UI-16 — Bee Cuore V2 + Bee Cuore Lite (18-12-2026)

- Cuore: se inspeccionaron los 41 ficheros de componentes Angular registrados por `CORE_UI_COMPONENT_RENDERERS`. Sus imports están limitados a Angular y dependencias de presentación (Angular CDK, Forms y NgIcons); no se detectaron inyecciones de HttpClient, authorities, repositorios ni servicios de negocio.
- Cuore: los componentes con outputs exponen eventos tipados; no ejecutan operaciones de negocio ni acceden a sesión, Tenant o persistencia. La composición dinámica los conecta a handlers declarados/allowlisted en el outlet. Las operaciones de miembros, preferencias de templates y publicación se resuelven desde páginas/features y servicios/rutas.
- Lite: se conserva la auditoría previa de `core-ui-renderer.registry.ts` y `composition-renderer.ts`; los renderers permanecen neutrales y las rutas/páginas invocan explícitamente sus authorities.
- **UI-16: HECHO estáticamente en ambas ediciones.** No se ejecutaron builds, typechecks, tests, HTTP ni navegador; el comportamiento visual/interactivo sigue NO VERIFICADO en ejecución.


### Reconciliación de bloques 4, 5 y 6 — 18-12-2026

- **Bloque 4 — Paquetes visuales:** PKG-01–PKG-06 permanecen HECHOS estáticamente. PKG-07 sigue NO VERIFICADO en ambas ediciones: el código de instalación/registro de paquetes existe, pero no se ha añadido ni ejecutado un paquete de prueba externo que demuestre que un template nuevo se incorpora sin tocar Core. No se cierra por inferencia.
- **Bloque 5 — CSS:** CSS-01–CSS-09 permanecen HECHOS estáticamente. CSS-10 no se cierra: falta el flujo completo de CSS personalizado por Tenant (persistencia, autorización Owner/Admin, validación/aislamiento por template, aplicación efectiva, precedencia y conservación al cambiar de template). Estado mantenido: Cuore PARCIAL; Lite NO VERIFICADO.
- **Bloque 6 — Bee UI:** UI-01–UI-16 quedan HECHOS estáticamente en ambas ediciones. UI-16 se cierra tras la auditoría de los 41 componentes Angular de Cuore y del renderer neutral de Lite. La verificación en navegador y la interacción real continúan NO VERIFICADAS.
- **Resultado:** bloque 6 cerrado estáticamente; bloques 4 y 5 permanecen abiertos únicamente por PKG-07 y CSS-10. No se ejecutaron builds, typechecks, tests, HTTP, navegador, Actions ni despliegues.


### Cierre estático PKG-07 y CSS-10 — 18-12-2026

#### PKG-07 — Extensibilidad sin cambios en Core

- Añadido `examples/template-packages/bee-demo/manifest.json`, `styles.css` y `README.md` en ambos repositorios, como paquete de demostración externo e independiente.
- El manifest declara únicamente el contrato canónico `bee-ui-page`; el CSS está limitado a la raíz `.bee-template-bee-demo`. No incorpora código ejecutable ni exige cambios en catálogo, registry, Core o renderers.
- Cuore documenta instalación mediante `POST /platform/template-packages/install` y activación mediante `PATCH /platform/template-packages/bee-demo/1.0.0/status`.
- Lite documenta instalación mediante `POST /tenant/template-packages` y activación mediante `PATCH /tenant/template-packages/bee-demo/1.0.0/status`.
- **PKG-07: HECHO estáticamente en ambas ediciones.** No se ejecutó la instalación ni la prueba de visualización.

#### CSS-10 — CSS personalizado del Tenant

- Añadida persistencia independiente por Tenant y por template en `tenant_template_preferences.customCssByTemplate`; el CSS de un template no se pierde al seleccionar otro.
- Añadidos `GET` y `PUT /tenant/template-preferences/:templateId/custom.css`, con sesión Tenant, autorización Owner/Admin para escritura, respuesta privada `no-store` y borrado al guardar cadena vacía.
- Validador dedicado limita el contenido a 32 KiB, reglas CSS planas y selectores bajo `.bee-template-{templateId}`; bloquea at-rules, URL, expresiones, JavaScript, behavior, binding y escapes.
- Runtime Cuore y Lite obtiene el CSS del template activo, lo aplica en un elemento `style` separado después del skin base y lo vuelve a cargar al cambiar template; lo retira fuera del Dashboard. Los runtimes exponen operaciones `getTenantCustomCss` y `saveTenantCustomCss`.
- **CSS-10: HECHO estáticamente en ambas ediciones.** No se ejecutaron peticiones HTTP ni se comprobó el resultado en navegador.

#### Sincronización de bloques 4, 5 y 6

- Bloque 4: PKG-01–PKG-07 HECHOS estáticamente.
- Bloque 5: CSS-01–CSS-10 HECHOS estáticamente.
- Bloque 6: UI-01–UI-16 HECHOS estáticamente.
- Se mantiene la distinción entre cierre estático y verificación de ejecución: esta última sigue pendiente de autorización para builds/tests/typechecks/HTTP/navegador. No se han ejecutado esas operaciones.


### Sincronización final tras hardening del runtime CSS — 18-12-2026

- Cuore V2: el runtime invalida peticiones de CSS personalizadas anteriores cuando cambia el template o la superficie; solo aplica la respuesta si sigue activa la misma plantilla. Guardar CSS vuelve a sincronizar desde el servidor.
- Lite: aplica el mismo control de secuencia en su runtime independiente y refresca el CSS al navegar/cambiar de template. Guardar CSS vuelve a sincronizar desde el servidor.
- Se vuelve a confirmar que PKG-07 y CSS-10 están cerrados por implementación y revisión estática en ambas ediciones. No se ejecutaron builds, typechecks, tests, HTTP, navegador, Actions ni despliegues; la comprobación dinámica sigue pendiente.


### Cierre estático QUA-01–QUA-11 — Bee Cuore Lite (18-12-2026)

- Se releyeron los TODO maestros de Cuore V2 y Lite antes de intervenir. Lite mantiene su implementación independiente y su modelo standalone de un Tenant; no se copiaron componentes ni Core de Cuore.
- QUA-01/02/04: el runtime conserva un único modo, sincroniza atributos HTML/body y usa el defaultMode del template seleccionado cuando el usuario no tiene preferencia guardada.
- QUA-03: se añadió tenant_appearance_preferences, con índice único por Tenant + principal. Las rutas GET/PUT exigen sesión Tenant y resuelven identidad desde ExecutionContext; la preferencia se recupera en SSR y se aplica antes de servir el CSS. El runtime del navegador la sincroniza y persiste cambios; localStorage queda como fallback.
- QUA-05: bee-ui-form-field enlaza label/control, mantiene IDs consistentes, fusiona aria-describedby, publica hint/error y aplica aria-invalid. Checkbox dentro de form-field evita anidamiento de etiquetas.
- QUA-06: skip link al main landmark, foco visible global, navegación de tabs con flechas/Home/End y dialog con foco inicial/restauración y focus trap nativo/fallback.
- QUA-07: se normalizan roles/live regions de notice, empty/loading/error y notificaciones; landmarks y controles con etiquetas/descripciones semánticas.
- QUA-08: CSS estructural con breakpoints 1024/760/480 px y adaptaciones de shell, navegación, formularios, tablas, notificaciones y diálogos.
- QUA-09: BEE_LITE_DEFAULT_LOCALE con validación BCP47 básica y fallback es-ES; se aplica a Dashboard/login, manteniendo el locale explícito de publicaciones públicas.
- QUA-10: se corrigieron los tokens de foco de Aura y Obsidian en modo claro y el muted de Aura. Contrastes estáticos revisados en los seis modos: contraste mínimo de muted 4.55:1 y de foco 4.83:1. Structural y skins cubren forced-colors y prefers-reduced-motion.
- QUA-11: los renderers comunes anuncian estados vacíos de tabla/lista/notificaciones y los estados compartidos se conectan a superficies Members, UI reference y sitio público.
- QUA-01–QUA-11 Lite: HECHOS estáticamente. Las comprobaciones con navegador, lector de pantalla y viewports reales permanecen NO VERIFICADAS en VER-08. No se ejecutaron builds, typechecks, tests, scripts, HTTP, navegador, GitHub Actions ni despliegues.
- HEAD de código auditado antes de sincronizar este registro: 8f56e2cc5481d21588c12439a925cdb124988f78. Los cambios de esta intervención incluyen persistencia por principal, rutas de preferencia, SSR, renderer de composición, browser runtime, dialog focus, skip navigation, estilos responsive/contraste y locale configurable también en login.


### Nota cruzada — navegación de plataforma en Bee Cuore V2 (19-12-2026)

- Cuore V2 corrigió la integración de su ámbito de plataforma para que Super Admin, administrador de la empresa raíz y Tenant compartan la misma shell y Template Runtime. **Nota histórica superada (19-12-2026):** el árbol de navegación de producto se trasladó a `BEE_APPLICATION_NAVIGATION`, fuera de los manifests; esta decisión no cambia la independencia del renderer SSR de Lite.
- Bee Cuore Lite no incorpora scope de plataforma ni modifica su implementación standalone. Conserva sus propios manifests, renderer SSR y browser runtime independientes; esta diferencia es intencional y no constituye una divergencia de templates o de contrato visual.
- Esta nota no marca tareas de código Lite como completadas ni cambia los estados de implementación Lite.


## NAV — Catálogo inicial de páginas y navegación de aplicación (19-12-2026)

> **Nota de precedencia:** las evidencias históricas anteriores que describen las entradas del menú como datos procedentes de manifests reflejan el diseño anterior y quedan supersedidas por NAV-01/NAV-02. El menú actual se genera desde el registro de páginas de la aplicación.

| ID | Requisito | Cuore V2 | Lite | Evidencia / criterio |
|---|---|---|---|---|
| NAV-01 | Mantener la navegación de producto fuera de los manifests de templates. | HECHO | HECHO | Cuore: `apps/web/src/app/navigation/application-navigation.ts`. Lite: `src/application/application-navigation.ts`. El runtime de presentación recibe el árbol de navegación de la aplicación; los manifests no deciden qué páginas de negocio aparecen. |
| NAV-02 | Admitir grupos y subenlaces en el contrato neutral `bee-ui-navigation-menu`. | HECHO | HECHO | Contrato Bee UI `navigation-menu.props.v2`; tipo jerárquico, validación recursiva con IDs únicos, rutas internas seguras, límite de profundidad y cantidad, renderer Angular y renderer SSR Lite independientes. |
| NAV-03 | Mantener `/dashboard` como página vacía compuesta mediante `bee-ui-page`. | HECHO | HECHO | Cuore: `BeeUiDashboardPageComponent` usa `BeeUiCompositionOutlet` con raíz `bee-ui-page` sin hijos. Lite: la ruta Dashboard renderiza la misma raíz neutral sin cabecera, texto, tarjetas ni datos de ejemplo. |
| NAV-04 | Crear General e Idiomas como páginas vacías, reales y protegidas por sesión. | HECHO | HECHO | Rutas `/dashboard/settings/general` y `/dashboard/settings/languages`, IDs estables `settings-general` y `settings-languages`, ambas compuestas solo por `bee-ui-page`. Cuore resuelve las páginas en su root autenticado; Lite registra rutas SSR con sesión Tenant. |
| NAV-05 | Mostrar exclusivamente Dashboard y Settings → General/Idiomas en el menú inicial. | HECHO | HECHO | Grupo Settings sin ruta propia; enlaces General e Idiomas. El grupo no concede permisos. Entradas provisionales o de otras funciones no forman parte del mapa inicial. |
| NAV-06 | Resolver ruta activa y destino de `/dashboard/settings`. | HECHO | HECHO | Cuore canonicaliza Settings a General y marca el enlace activo. Lite redirige el grupo Settings a General y marca el enlace activo en SSR. La antigua pantalla de gestión de templates Lite se conserva fuera del menú en `/dashboard/settings/templates`. |
| NAV-07 | Verificar navegación, render y accesibilidad en ejecución. | NO VERIFICADO | NO VERIFICADO | No se han ejecutado build, typecheck, tests, HTTP ni navegador. La revisión de este cambio es estática; no declarar validación visual o dinámica. |
| NAV-08 | Navegar entre páginas del menú sin recarga completa, preservando shell y runtime. | HECHO estáticamente | HECHO estáticamente | Cuore: el componente Angular intercepta clics primarios internos, actualiza History API y emite popstate para sincronizar la ruta sin destruir la aplicación. Lite: el browser runtime obtiene la superficie SSR y sustituye solo el main, actualiza título/activo/History API y conserva shell, skin y runtime. Fallback a navegación completa solo ante destinos/respuestas no válidos o error. Verificación dinámica incluida en NAV-07 y pendiente. |
| NAV-09 | Dropdown de usuario como componente neutral; visibilidad por template y skin CSS independiente en Aura, Aura Unstyled y Obsidian. | NO HECHO — adopción independiente pendiente | NO HECHO | La implementación Angular de Cuore no se comparte con Lite. Lite requiere componente/renderer SSR y browser runtime propios, con el mismo contrato e integración independiente. |
| NAV-10 | Control claro/oscuro como componente neutral reutilizable; visibilidad por template y skin propio. | HECHO estáticamente | NO HECHO | Cuore: `bee-ui-theme-toggle` registrado en catálogo/renderer, conectado al host y habilitado solo por Aura con CSS scoped. Lite requiere componente y renderer SSR/browser propios; no se copia implementación Angular. |

**Límite de alcance:** esta entrega no implementa opciones de General ni gestión de idiomas, selector de idioma, traducciones de contenido ni configuración persistida. Tampoco crea variantes por Aura, Aura Unstyled u Obsidian ni modifica sus skins. La shell conserva el ciclo de vida visual existente; las páginas y el árbol de navegación no dependen del manifest activo.



### Corrección de navegación SPA — 19-12-2026

- Cuore V2: los enlaces del menú usan el handler del componente neutral Angular; la navegación interna actualiza URL/estado mediante History API y el listener `popstate` del root actualiza página y enlace activo sin reload.
- Lite: `assets/template-runtime/composition-runtime.js` intercepta únicamente enlaces internos del menú Dashboard, solicita la página SSR y reemplaza el main manteniendo el documento, la shell, la hoja del template y el runtime; soporta atrás/adelante.
- Ambas implementaciones son independientes. No se modifica la selección de template, el contrato de composición ni las rutas/autorización del servidor.
- NAV-08 queda HECHO por inspección estática. NAV-07 permanece NO VERIFICADO hasta validación autorizada en navegador/HTTP; no se ejecutaron builds, typechecks, tests, Actions ni despliegues.


## Dependencia de navegación — Fase 6 Module Runtime (19-12-2026)

| ID | Entrega | Lite | Evidencia |
|---|---|---|---|
| MOD-A1 | Contrato versionado y validador estricto de Module Manifest v1. | PARCIAL | `src/module-runtime/contracts/module-manifest.contract.ts` implementa `ModuleManifestV1` y `validateModuleManifestV1`. Falta integración con Package Intake/Module Registry y fixtures; build/typecheck/tests no ejecutados. |
| NAV-13 dependency | Proveer snapshots de módulos/rutas validados al Navigation Resolver. | NO HECHO | No existe todavía Module Registry, Capability Registry, route registry, lifecycle ni entitlement resolver. MOD-A1 no se presenta como runtime operativo. |

## Fase 6 — Module Runtime universal (plan operativo ampliado, 19-12-2026)

> Esta fase construye el runtime de módulos de negocio; no es parte del Template Runtime. Cuore V2 y Lite deben implementar los mismos contratos y garantías con código, persistencia y composición independientes. La documentación de esta sección no equivale a implementación.
>
> Estados iniciales reconciliados con el código inspeccionado: MOD-A1 PARCIAL en ambas ediciones; el resto de entregables de esta fase NO HECHO salvo que una evidencia posterior, concreta y auditada actualice su estado. Build, typecheck, tests, HTTP, navegador y despliegue permanecen NO VERIFICADOS y no se ejecutan sin autorización explícita.

### F6-A — Contratos, catálogos y resolución (base del runtime)

| ID | Entrega / criterio de aceptación | Cuore V2 | Lite | Evidencia / dependencia |
|---|---|---|---|---|
| MOD-A1 | Manifest v1 versionado y validador estricto: identidad, SemVer, compatibilidad, capacidades, dependencias, permisos, transports, rutas, assets, datos y migraciones; rechazar campos desconocidos. | PARCIAL | PARCIAL | Existe src/module-runtime/contracts/module-manifest.contract.ts en ambos repositorios, con ModuleManifestV1 y validateModuleManifestV1. Falta integración y fixtures. No concede permisos ni ejecuta entrypoints. |
| MOD-A2 | Catálogo/Module Registry persistente: registrar paquetes y versiones, identidad estable, estados y versión activa; unicidad y concurrencia protegidas. | NO HECHO | NO HECHO | Debe implementarse sobre persistencia propia de cada edición; no confundir con Template Registry. |
| MOD-A3 | Capability Registry: catálogo de capacidades del host, contratos/versiones, disponibilidad y resolución fail-closed. | NO HECHO | NO HECHO | Debe distinguir capacidades declaradas por módulos de capacidades realmente ofrecidas por el host. |
| MOD-A4 | Dependency Resolver: validar dependencias, rangos de versión, ciclos, conflictos, orden de activación y dependencias ausentes. | NO HECHO | NO HECHO | Debe resolver contra paquetes/versiones registrados y capacidades del host; rechazar grafos inválidos sin mutaciones parciales. |
| MOD-A5 | Registro de contribuciones y snapshots tipados para rutas/navegación y otros puntos de extensión. | NO HECHO | NO HECHO | Fuente confiable derivada del Registry y del estado efectivo; no aceptar contribuciones directamente desde manifests o UI. Desbloquea NAV-13. |
| MOD-A6 | Fixtures de contrato y casos negativos/versionados para manifests, capacidades, dependencias y snapshots. | NO HECHO | NO HECHO | Criterios: válidos, inválidos, campos extra, incompatibilidad, ciclos, capacidades no disponibles y aislamiento entre módulos. No ejecutar tests hasta autorización. |

### F6-B — Package Intake, integridad y confianza

| ID | Entrega / criterio de aceptación | Cuore V2 | Lite | Evidencia / dependencia |
|---|---|---|---|---|
| MOD-B1 | Ingesta de paquetes: formato/versionado definido, límites de tamaño/archivos y rechazo de entradas malformadas. | NO HECHO | NO HECHO | Depende de MOD-A1 y del formato de distribución aprobado. |
| MOD-B2 | Extracción ZIP segura: bloquear path traversal, symlinks, rutas duplicadas, bombas ZIP, archivos especiales y límites excedidos. | NO HECHO | NO HECHO | Extracción aislada y validación antes de escribir en el almacén definitivo. |
| MOD-B3 | Digest criptográfico del paquete y de sus artefactos; almacenamiento inmutable por identidad y versión. | NO HECHO | NO HECHO | El digest debe recalcularse al ingresar y verificarse al recuperar/ejecutar. |
| MOD-B4 | Verificación de firma, identidad del publicador y cadena de confianza. | NO HECHO | NO HECHO | Definir formato de firma, claves admitidas, rotación y política de confianza; no confiar en metadata autodeclarada. |
| MOD-B5 | Estados de confianza, revocación y política de instalación/activación. | NO HECHO | NO HECHO | Revocación debe impedir nuevas activaciones y definir tratamiento de módulos ya activos. |
| MOD-B6 | Package Intake integrado con Module Registry; transacción/compensación ante fallos. | NO HECHO | NO HECHO | No publicar paquetes parcialmente validados ni crear registros huérfanos. |

### F6-C — Loader, SDK, permisos y extensiones

| ID | Entrega / criterio de aceptación | Cuore V2 | Lite | Evidencia / dependencia |
|---|---|---|---|---|
| MOD-C1 | Modelo de ejecución y loader por tipo de módulo, con límites explícitos entre backend y frontend. | NO HECHO | NO HECHO | No ejecutar código arbitrario por el mero hecho de validar un manifest. Documentar el modelo de aislamiento real y sus límites. |
| MOD-C2 | SDK estable y versionado para módulos; contratos host↔módulo y compatibilidad. | NO HECHO | NO HECHO | API mínima, capacidades explícitas, errores tipados y sin acceso directo a internals del Core. |
| MOD-C3 | Permission/Capability Grant Resolver: grants efectivos por principal, scope, módulo y capability. | NO HECHO | NO HECHO | Denegar por defecto; separar declaración, disponibilidad, entitlement y concesión; autorización backend obligatoria. |
| MOD-C4 | Registro de rutas y páginas de módulos; validación de IDs, paths, colisiones y destino permitido. | NO HECHO | NO HECHO | Rutas internas registradas, sin href arbitrario ni rutas externas; integración con snapshots MOD-A5. |
| MOD-C5 | Integración de navegación con contribuciones validadas del runtime. | NO HECHO | NO HECHO | NAV-13 solo puede cerrarse cuando el resolver consume snapshots reales y filtrados por estado/grants/entitlements. |
| MOD-C6 | Carga/descarga y aislamiento de assets frontend; compatibilidad con el mecanismo de frontend elegido. | NO HECHO | NO HECHO | Registrar assets con integridad y scope; no introducir dependencias globales ni código no confiable en el contexto privilegiado. |

### F6-D — Lifecycle durable, persistencia y recuperación

| ID | Entrega / criterio de aceptación | Cuore V2 | Lite | Evidencia / dependencia |
|---|---|---|---|---|
| MOD-D1 | Máquina de estados persistente y transiciones válidas para instalación, habilitación, deshabilitación, error y retirada. | NO HECHO | NO HECHO | Estados y transiciones auditables; concurrencia protegida y recuperación tras reinicio. |
| MOD-D2 | Instalación/activación transaccional y reconciliación al arrancar. | NO HECHO | NO HECHO | No dejar módulos parcialmente activos; idempotencia y recuperación documentadas. |
| MOD-D3 | Migraciones de datos versionadas, ordenadas y con precondiciones/postcondiciones. | NO HECHO | NO HECHO | Migraciones ligadas a versión del módulo; control de ejecución única, locks y fallos. |
| MOD-D4 | Actualización de módulos con resolución de dependencias y estrategia segura de cambio de versión. | NO HECHO | NO HECHO | Preservar datos y grants compatibles; bloquear actualización si rompe dependencias/compatibilidad. |
| MOD-D5 | Rollback y recuperación tras actualización o migración fallida. | NO HECHO | NO HECHO | Definir reversibilidad, snapshots/backup cuando proceda y estados de recuperación; no prometer rollback imposible. |
| MOD-D6 | Desinstalación/retirada con política explícita de datos, dependencias y referencias. | NO HECHO | NO HECHO | Evitar borrar datos de negocio implícitamente; detectar dependientes y ofrecer política segura. |

### F6-E — Operación, extensiones y administración

| ID | Entrega / criterio de aceptación | Cuore V2 | Lite | Evidencia / dependencia |
|---|---|---|---|---|
| MOD-E1 | Auditoría de ciclo de vida, cambios de estado, grants, confianza y acciones administrativas. | NO HECHO | NO HECHO | Actor, scope, módulo/versión, acción, resultado y correlación; no registrar secretos. |
| MOD-E2 | Diagnóstico de módulos: estado, compatibilidad, dependencias, capacidades y errores seguros. | NO HECHO | NO HECHO | Exponer información administrativa mínima sin filtrar secretos ni detalles internos a usuarios no autorizados. |
| MOD-E3 | Recuperación administrativa de módulos bloqueados/error y reconciliación controlada. | NO HECHO | NO HECHO | Operaciones explícitas, autorizadas, idempotentes y auditadas. |
| MOD-E4 | Contrato de extensiones para módulos: contribuciones permitidas, validación y retirada. | NO HECHO | NO HECHO | No permitir extensiones arbitrarias; cada punto de extensión requiere contrato y política. |
| MOD-E5 | Documentación de instalación, confianza, permisos, actualización, rollback y soporte operativo. | NO HECHO | NO HECHO | Guías independientes para Cuore y Lite, manteniendo equivalencia conceptual y diferencias de edición. |

### Integración y cierre de Fase 6

| ID | Entrega / criterio de aceptación | Cuore V2 | Lite | Evidencia / dependencia |
|---|---|---|---|---|
| MOD-F1 | Integración end-to-end: intake → validación → confianza → registry → dependencias → grants → loader → lifecycle. | NO HECHO | NO HECHO | Solo se cierra con flujo conectado en cada repositorio, no por módulos aislados o documentación. |
| MOD-F2 | NAV-13: resolver páginas del host y contribuciones reales del Module Runtime. | PARCIAL | NO HECHO | Cuore conserva resolver Core conectado; faltan snapshots reales de módulos. Lite no tiene adopción del resolver. La integración depende de MOD-A5, MOD-C3 y MOD-C4. |
| MOD-F3 | NAV-14: filtrado efectivo por principal, scope, grants, estado del módulo y entitlement. | PARCIAL | NO HECHO | Cuore aplica sesión/scope/políticas básicas, pero no Permission/Entitlement Resolver ni estado del runtime. Lite pendiente. |
| MOD-F4 | NAV-15: destinos de módulos resueltos desde route IDs registrados y validados. | PARCIAL | NO HECHO | Cuore reconstruye destinos Core desde el registro; falta route registry extensible. Lite pendiente. |
| MOD-F5 | NAV-19: altas/retiradas de contribuciones ligadas a disponibilidad, deshabilitación, desinstalación y pérdida de entitlement. | NO HECHO | NO HECHO | No simular lifecycle con filtros visuales. Depende de registry, grants y lifecycle. |
| MOD-F6 | Auditoría estática completa de ambos repositorios y verificación dinámica autorizada. | NO VERIFICADO | NO VERIFICADO | Builds/typechecks/tests/HTTP/navegador/deploy requieren autorización explícita. Registrar comandos, resultados y HEAD exactos cuando se autoricen. |

### Reglas de avance de Fase 6

1. Implementar cada entrega en Cuore y Lite de forma independiente; compartir especificación y contratos, nunca imports ni runtime Core.
2. Seguir el orden A → B → C → D → E → integración. Resolver primero dependencias bloqueantes; no implementar NAV-13 con snapshots simulados.
3. En el mismo cambio que implemente código, actualizar este TODO y la documentación de arquitectura de la fase con estado y evidencia por repositorio.
4. Un contrato o tipo sin consumidores no cierra una entrega de runtime. Un registro sin persistencia/validación/consumidores tampoco.
5. Mantener separación entre estado estático y verificación dinámica. No ejecutar builds, tests, typechecks, Actions, HTTP, navegador o despliegues sin autorización explícita.
6. Una fase solo se declara HECHA cuando todos sus entregables obligatorios están HECHOS en el repositorio correspondiente y sus criterios de aceptación están acreditados. No inferir paridad de una edición a partir de la otra.

### Dependencias de bloqueo

- MOD-A2/MOD-A3/MOD-A4/MOD-A5 bloquean la disponibilidad real de contribuciones de módulos y NAV-13.
- MOD-B1–MOD-B6 bloquean la admisión confiable de paquetes externos.
- MOD-C3 bloquea la concesión efectiva de permisos; MOD-C4 bloquea rutas aportadas por módulos.
- MOD-D1–MOD-D6 bloquean un lifecycle durable y recuperación segura.
- MOD-E1–MOD-E5 bloquean la operación y administración completa.
- NAV-13 no se marca HECHO hasta que el resolver consuma snapshots originados por el runtime real; NAV-14/NAV-15/NAV-19 conservan sus propios criterios.

### NAV-09 — Dropdown de usuario neutral (19-12-2026)

- NO HECHO en Lite. Cuore V2 incorpora un componente Angular independiente; no se reutiliza su implementación.
- Pendiente: definir el contrato SSR propio de Lite, renderizar el dropdown desde su registry y conectar el browser runtime para apertura/cierre, Escape, clic exterior y emisión de la acción al host.
- La visibilidad y el skin deberán configurarse en los paquetes Lite Aura, Aura Unstyled y Obsidian sin mover autorización ni lógica de navegación a los templates.
- No se ejecutan builds, typechecks, tests, HTTP ni navegador.

| NAV-11 | Plegado compacto del menú lateral desde la cabecera de Aura; conservar iconos y submenús accesibles. | NO HECHO — implementación independiente pendiente | NO APLICA — feature visual solicitada solo para Aura Cuore en esta entrega | Cuore implementa `bee-ui-sidebar-toggle`, estado del host y modo compacto de navegación con flyout; Aura lo habilita y define el skin. Lite no importa componentes Angular de Cuore y aún no implementa el equivalente SSR/browser. |


## Auditoría de alineación global — 21-12-2026

- HEAD Lite main inspeccionado: `031ae839f9f3f52675437a8192c76d0bb8289df3`.
- El inventario confirma implementación independiente de Core, Template Runtime SSR/browser y Module Manifest Validator.
- No se ha adoptado en Lite la instalación ZIP de templates de Cuore; los requisitos TPL-EXT permanecen NO HECHO donde el checklist así lo indica.
- MOD-A1 permanece PARCIAL: contrato/validador aislado sin Package Intake ni Module Registry.
- Los gates de build, typecheck, tests, HTTP, navegador y despliegue permanecen NO VERIFICADOS y no se ejecutaron.


## Corrección de aislamiento del root CSS en Lite — 21-12-2026

- **Hallazgo:** el renderer SSR colocaba `.bee-template-{id}` en `<html>` y el runtime browser también gestionaba la clase en `document.documentElement`. Esto permitía que un stylesheet del paquete afectara al elemento raíz global del documento, aunque los selectores contuvieran el prefijo.
- **Corrección:** el renderer inicializa la clase y el modo en `<body>`; el runtime añade/retira la clase en `document.body` y sincroniza allí los atributos de modo. Los tres CSS built-in cambian sus selectores dark/light que apuntaban a `html` para anclarse en `body`.
- **Validador:** los selectores de paquetes instalados solo pueden estar anclados al root class o a un selector del propio `body`; se elimina la excepción que permitía prefijos `html` o un ancestro global antes del root class.
- **Alcance:** no cambia la arquitectura de Lite ni importa código de Cuore. El CSS sigue limitado a reglas de estilos; los assets adicionales y el instalador ZIP de Lite siguen pendientes. CSS-10 de Tenant conserva su validación independiente y requiere una auditoría de runtime posterior.
- **Estado:** corrección conectada estáticamente en Lite. Build, typecheck, SSR, navegador y aislamiento visual NO VERIFICADOS; no se ejecutaron.


## Backlog de extensibilidad de templates ZIP — Lite (21-12-2026)

La instalación actual de paquetes Lite acepta manifest + CSS por API y ZIP data-only mediante parser/endpoint propios. El ZIP v1 exige manifest + CSS + registry JSON vacío; componentes propios, assets y locales siguen pendientes. La implementación debe ser independiente de Cuore.

| ID | Requisito | Estado Lite | Evidencia / brecha |
|---|---|---|---|
| TPL-EXT-01 | Auditoría de capacidad real de paquetes y componentes externos. | HECHO — auditoría estática | `LiteTemplatePackageAuthority.install()` admite manifest + CSS y limita los componentes al catálogo Bee UI instalado. No existe ZIP ni renderer de componentes propios. |
| TPL-EXT-02 | Contrato versionado de componente propio namespaced, props, slots, eventos, accesibilidad y renderer declarativo. | NO HECHO | No existe contrato propio equivalente conectado en Lite. |
| TPL-EXT-03 | Registro dinámico de componentes de paquete, validación de referencias, profundidad y ciclos. | NO HECHO | No existe registry de componentes propios en Lite. |
| TPL-EXT-04 | Definición declarativa segura de componentes propios compuestos con Bee UI. | NO HECHO | El paquete Lite solo puede referenciar IDs existentes del catálogo Core Bee UI. |
| TPL-EXT-05 | Renderer Angular de componentes propios. | NO APLICA | Lite no usa Angular; su renderer propio es SSR/browser. |
| TPL-EXT-06 | Renderer SSR de componentes propios desde registry dinámico. | NO HECHO | `composition-renderer.ts` solo resuelve Bee UI Core; no expande definiciones propias instaladas. |
| TPL-EXT-07 | Formato ZIP versionado y extracción segura. | HECHO estáticamente — parser ZIP v1 acotado | `template-package-zip.parser.ts`: central directory/EOCD, límites de tamaño/ratio, rutas seguras, CRC32, STORE/DEFLATE, comparación de cabeceras local/central, rechaza ZIP64, multidisco, cifrado, data descriptors, symlinks y entradas extra. Fuzzing/ejecución NO VERIFICADOS. |
| TPL-EXT-08 | Validación integral de manifest, componentes, slots, composición, CSS, assets, locales y rutas del ZIP. | PARCIAL | Parser exige exactamente manifest, CSS y registry JSON vacío; `LiteTemplatePackageAuthority.install()` valida manifest/componentes Bee UI y CSS scoped. Custom components, assets y locales no se admiten. |
| TPL-EXT-09 | Almacenamiento inmutable del paquete completo, hashes, firma, publisher y rollback. | PARCIAL | Manifest+CSS se persisten inmutables con SHA-256/SRI y lifecycle/rollback; se calcula y conserva archiveSha256 al instalar ZIP, pero no se almacena el ZIP original ni hay firma/publisher verificable. |
| TPL-EXT-10 | Assets/locales aislados, CSS scoped y URLs versionadas con integridad. | PARCIAL | CSS de paquete tiene hash/SRI y URL por ID/versión. Se corrigió el scope del root desde `html` a `body` y el validador ya no permite un ancestro global `html`; assets/locales y SRI por asset pendientes. |
| TPL-EXT-11 | Endpoints y UI de administración para subir ZIP, validar, instalar, activar, desactivar, actualizar, rollback y retirar. | PARCIAL | `POST /tenant/template-packages/install-zip` requiere Tenant session, Owner/Admin y same-origin en mutaciones. UI integrada en Settings → General, reporte de validación, actualización y rollback UI pendientes. |
| TPL-EXT-12 | Fixture ZIP externo con componente propio que se renderice en Aura, Aura Unstyled y Obsidian. | NO HECHO | No existe fixture ZIP Lite ni componente propio registrable/renderizable. |
| TPL-EXT-13 | Canal separado para componentes con lógica ejecutable, si se autoriza. | NO HECHO | Mantener prohibición de JS arbitrario en ZIP; cualquier futura ejecución requiere diseño de aislamiento y aprobación. |
| TPL-EXT-14 | Paridad contractual independiente con Cuore. | PARCIAL | Hay contratos visuales equivalentes y package lifecycle propio; falta ZIP, componentes propios y assets/locales. No copiar código Cuore. |
| TPL-EXT-15 | Verificación de seguridad, build, tests, HTTP, SSR, navegador, accesibilidad y rendimiento. | NO VERIFICADO | No se han ejecutado gates dinámicos; autorización explícita necesaria. |

### Orden de cierre Lite

1. Parser ZIP independiente y límites/validación del archivo — implementado estáticamente; fuzzing pendiente.
2. Contrato declarativo y registry de componentes propios.
3. Expansión SSR y catálogo browser/runtime.
4. Persistencia inmutable del ZIP/artefactos y lifecycle/rollback coherentes.
5. API Owner/Admin ZIP — endpoint implementado; sección integrada en Settings → General pendiente.
6. Fixture ZIP y matriz estática de los tres templates.
7. Gates dinámicos solo tras autorización explícita.


## ZIP v1 Lite — implementación estática — 21-12-2026

- HEAD previo: `bd894cf62f818cb58f1c2b4088834eeec538bedb`.
- Nuevo parser independiente: `src/template-runtime/packages/template-package-zip.parser.ts`.
- Nuevo endpoint: `POST /tenant/template-packages/install-zip`, con verificación de same-origin para cookies, sesión Tenant, autorización Owner/Admin, límite HTTP, base64 canónico y validación estricta del archivo.
- Formato admitido: exactamente `bee-template.json`, `styles/template.css` y `components/registry.json` (array vacío en esta versión). Se acepta STORE/DEFLATE; se rechazan ZIP64, multidisco, cifrado, data descriptors, rutas ambiguas/traversal, symlinks/archivos especiales, entradas duplicadas, tamaños/ratios excedidos y CRC incorrecto.
- Se conserva `archiveSha256` como metadata del artefacto; el ZIP original no se almacena. Firma/publisher y assets/locales no están implementados.
- **No declarar paquete externo con custom components:** la registry JSON debe estar vacía hasta implementar contrato, registro y renderer SSR/browser propios de Lite.
- No se ejecutaron builds, typechecks, tests, fuzzing, HTTP ni navegador.


## Estado del backlog global — actualización 21-12-2026

- Fase 1 continúa **PARCIAL** en ambas ediciones. Esta rama Lite ya incluye scope CSS al body, parser ZIP data-only v1 y endpoint Owner/Admin; todavía no permite componentes propios dentro del ZIP, no almacena el archivo ZIP original, y no incluye UI ZIP en Settings → General, assets ni locales.
- Estados de Fases 0–8: consultar el [TODO maestro global](https://github.com/alexandre-aparicio/Bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/phase-0-8-master-checklist.md). Los estados se mantienen: 0 PARCIAL, 1 PARCIAL, 2 PARCIAL, 3 PARCIAL, 4 NO HECHO, 5 NO HECHO, 6 PARCIAL, 7 NO HECHO, 8 NO HECHO.
- Gates dinámicos NO VERIFICADOS. Location BLOQUEADA.

## Seguimiento de Platform Integrations + Module Runtime — Cuore V2 (21-12-2026)

- Esta sección registra la evolución del trabajo transversal, **no traslada implementación a Lite**.
- **Decisión mantenida:** Bee Cuore Lite es standalone y conserva su propio Core, Integration Runtime y Module Runtime. No importa ni comparte código de Cuore.
- **HEAD Lite consultado:** `9311a7023f1975ebe27f0fe08b6667791fc25590`.
- **HEAD Cuore V2 de referencia:** `2c83151d5b20c2aca8711d3a59e939926fa9c245`.
- Documento de arquitectura de la implementación Cuore: `docs/01-architecture/platform-module-integration-implementation.md` en el repositorio Bee Cuore.

| Entregable | Estado Lite | Motivo |
|---|---|---|
| Platform OAuth independiente | **NO HECHO** | Lite no tiene identidad Platform/Super Admin ni conexiones de instalación Platform. No se debe simular un tenant. |
| Grants Platform→module | **NO HECHO** | No existe ámbito Platform en Lite; cualquier futuro modelo debe respetar el Tenant único/Owner y el lifecycle propio. |
| Delegación Platform→Tenant y cuotas | **NO HECHO** | No existe la topología multitenant Platform→Tenant en Lite. No aplica copiar la delegación de Cuore. |
| Loader/sandbox de módulos | **NO HECHO** | Lite no comparte Module Runtime de Cuore. Requiere diseño e implementación independiente si se aprueba su runtime de módulos. |
| Módulo demo firmado con provider | **NO HECHO** | No existe en Lite el flujo Platform grant/delegation ni el executor de Cuore; no se copia el fixture como runtime funcional. |

**Regla:** estos estados no son un defecto de paridad: reflejan la diferencia aprobada entre SaaS multitenant Cuore y Lite standalone. Si se decide habilitar integraciones/módulos en Lite, se definirá un flujo propio con Tenant único, Owner y aislamiento independiente. No se ejecutan builds/tests/typechecks/deploys ni se modifica el Core Lite como parte de esta intervención.
