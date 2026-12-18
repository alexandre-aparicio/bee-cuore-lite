# Fase 1 — adopción del contrato de CSS personalizado y Template Runtime


> **Seguimiento obligatorio:** el estado operativo y el orden de trabajo de Fase 1 se rigen por el [TODO maestro de Fase 1](./lite-cuore-parity/phase-1-master-checklist.md). Consulta también la [auditoría estática de paridad](./lite-cuore-parity/phase-1-static-parity-audit.md) y el [registro de diferencias aprobadas](./lite-cuore-parity/phase-1-approved-edition-differences.md).

- Rama: `main`.
- Autoridad normativa: [Bee Cuore V2 — fase 1, paridad del CSS personalizado con V1](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/phase-1-template-css-runtime-parity.md).
- Alcance actualizado: auditoría de la capa CSS/visual Lite. Lite dispone de shell SSR, renderer HTML recursivo con registry de 41 componentes, rutas Dashboard/Public conectadas y browser runtime independiente de CSS/eventos. La implementación estática de QUA y CSS está registrada en el TODO; interactividad y fidelidad visual siguen pendientes de verificación dinámica.

## 1. Decisión arquitectónica

Bee Cuore Lite mantiene una implementación independiente, alineada con los contratos de manifests, catálogo y composición de V2. No comparte core, Angular ni renderer frontend con Cuore. Su shell SSR genera HTML desde composición y carga sus runtimes JS de navegador para CSS y eventos; la integración visual Lite es propia y no depende de una SPA compartida.

La diferencia Lite se expresa mediante Edition Profile, capabilities, entitlements y topología de instalación. No modifica los contratos de componentes, manifests, estilos ni ciclo de vida del runtime. Lite incorpora su propia capa SSR/HTML y bridge de eventos; no comparte Angular ni el renderer frontend de Cuore.

## 2. Contrato de paquete

Cada template package declara explícitamente su hoja CSS mediante el campo `stylesheet` del contrato compartido `BeeTemplatePackage`. Los paquetes de referencia son Aura, Aura Unstyled y Obsidian, con sus respectivos assets independientes.

La hoja del paquete activo es la única fuente de verdad para sus tokens visuales. El runtime no debe duplicar tokens con `element.style.setProperty` ni con estilos inline que impidan overrides CSS.

Los assets se publican bajo `assets/templates/<template-id>/`. El runtime carga una única hoja para la superficie dashboard, con una URL versionada por `manifest.version`; sustituye la hoja al cambiar de paquete y la retira al abandonar dashboard. Cualquier cambio de CSS requiere incrementar la versión del manifest para invalidar caché.

## 3. Aislamiento y composición

- Los contratos `bee-ui-*` son neutrales y equivalentes entre ediciones; cada repositorio mantiene su propia implementación de renderer.
- Los controles `bee-ui-text-input`, `bee-ui-textarea`, `bee-ui-select` y `bee-ui-checkbox` exponen `id`, `describedBy` e `invalid`; el wrapper de campo genera IDs para hint/error y la página consumidora asocia esos IDs explícitamente mediante `aria-describedby` y `aria-invalid`. No debe asumirse que la proyección `ng-content` conecta el wrapper y el control automáticamente.
- Los templates aportan skin, tokens, assets y composición; no alteran lógica, autorización ni estructura de negocio.
- Aura Unstyled no importa ni hereda las reglas específicas de Aura.
- Aura conserva las reglas personalizadas migradas desde V1, adaptadas a selectores `bee-ui-*` y aisladas bajo su scope, incluidos los overrides de contraste de la tabla para el modo oscuro. La versión actual del paquete Aura en Lite es `1.0.7`; Aura Unstyled `1.0.2` y Obsidian `1.0.2`. La inspección estática de V2 confirma defaultMode light en los tres paquetes. V2 incorpora ahora `BeeUiAppearanceService`, conectado al Template Runtime, que sincroniza los atributos dashboard de modo y paquete siguiendo el contrato V1. Tailwind `dark:` responde al modo seleccionado mediante `@custom-variant`. Aura/Aura Unstyled incluyen paleta oscura y Obsidian paleta clara. Versiones de Lite: Aura `1.0.7`, Aura Unstyled `1.0.2`, Obsidian `1.0.2`; Cuore mantiene su propio versionado de paquetes. La última auditoría también corrigió los selectores de tabla oscura: la clase de paquete vive en `html` y el atributo de modo en `body`, por lo que las reglas ahora respetan esa jerarquía DOM. La persistencia de apariencia y CSS personalizado ya está conectada al scope Tenant autenticado; la ejecución real queda pendiente de VER. La última auditoría de renderers también ajustó `bee-ui-badge` a `rounded-md` y corrigió los anuncios accesibles de `bee-ui-notice` (`status` polite / `alert` assertive); Lite implementa esas correcciones en su renderer SSR independiente; no existe un Core de implementación compartido entre ediciones.
- Tailwind/PostCSS conserva el baseline V1: Tailwind CSS y `@tailwindcss/postcss` 4.3.5, prefijo `tw:`, capas `theme, base, utilities`, sin Preflight.
- Lite no puede introducir estilos globales que contaminen otras superficies o templates.

## 4. Responsabilidades Lite

Al mantener y completar la shell SSR propia de Lite, la implementación deberá:

1. Consumir los mismos contratos y versiones compatibles de Template Runtime y Bee UI.
2. Registrar los mismos paquetes soportados, sujetos únicamente a capabilities/entitlements.
3. Mantener la integración de CSS como assets separados, aplicando el ciclo de vida y cache-busting; la shell SSR ya enlaza el stylesheet y carga los runtimes de navegador.
4. Mantener el aislamiento de cada instalación Lite; no compartir estado, cachés privadas, configuración ni datos entre instalaciones.
5. Conservar el Tenant único por instalación y no confundir Tenant con localizaciones ni con el scope público de plataforma.
6. No bifurcar componentes ni hojas CSS para simular diferencias de edición.

La implementación Lite está localizada en `src/template-runtime/` y `assets/`: incluye manifests, registry, catálogo, validador, rutas HTTP, renderer SSR recursivo de 41 IDs, shell de superficie, tres skins CSS y runtimes de navegador independientes. No hay `apps/web` ni renderer Angular; la integración visual de Lite es SSR/HTML propia y no comparte Core ni renderer con Cuore. Dashboard y Public consumen el renderer. Slots projection/template/part, pageData y handlers allowlisted por pageId ya están conectados estáticamente; queda pendiente la verificación visual y la cobertura completa de comportamiento de los 41 componentes.

## 5. Criterios de aceptación y evidencia

- [x] Adopción documental del contrato compartido `bee-ui-*`.
- [x] Adopción documental del contrato `stylesheet` por template package.
- [x] Adopción documental de assets separados, carga única, retirada al salir de dashboard y cache-busting por versión.
- [x] Adopción documental de tokens CSS como única fuente de verdad.
- [x] Adopción documental del aislamiento Aura / Aura Unstyled / Obsidian y del pipeline Tailwind V1.
- [x] Adoptar el contrato `id`/`describedBy`/`invalid` del checkbox incorporado estáticamente en el Core V2; el build y comportamiento siguen sin verificarse.
- [x] Adoptar el owner compartido `BeeUiAppearanceService`, la sincronización de atributos de modo dashboard y el contrato Tailwind `dark:` incorporados estáticamente en V2.
- [x] Adoptar las paletas light/dark versionadas de Aura, Aura Unstyled y Obsidian.
- [x] Adoptar la corrección del scope Aura para overrides oscuros (`html.bee-template-aura body[data-bee-dashboard-mode="dark"]`).
- [x] Adoptar el criterio geométrico `rounded-md` para badges y el contrato de live regions del notice compartido.
- [ ] Conectar el scope de Tenant de la sesión autenticada con `setTenantScope()`; el runtime ya soporta persistencia local aislada por scope, pero falta conectarlo al contexto de sesión verificado.
- [x] Identificar repositorio y rama del runtime ejecutable Lite: `alexandre-aparicio/bee-cuore-lite/main`; la auditoría histórica de 15-12 queda superada por el código incorporado el 16-12. Véase [auditoría de descubrimiento](./runtime-repository-discovery-audit.md).
- [x] Incorporar en Lite un runtime de navegador independiente, los descriptores de paquete y los tres CSS built-in alineados por contrato, sin compartir implementación con Cuore.
- [ ] Build autorizado y ejecución de `npm run check:tailwind` sobre el CSS generado.
- [ ] Verificación HTTP/navegador en instalación Lite: carga, cambio, retirada, aislamiento y actualización de caché.
- [ ] Auditoría visual, accesibilidad y responsive en los tres paquetes.
- [ ] Verificar el cambio claro/oscuro y la persistencia aislada por Tenant en navegador.
- [ ] Evidencia de despliegue y operación Lite.

## 6. Estado

**Estado actualizado al 17-12-2026:** Lite dispone de renderer SSR recursivo con registry de 41 componentes, slots tipados projection/template/part, resolución de pageData, datos estructurados allowlisted, bridge de eventos y handlers por pageId. Dashboard/Public cargan los runtimes y la ruta autenticada `/dashboard/ui-reference` permite inspeccionar la composición de los 41 componentes. La cobertura de comportamiento no es completa y la verificación visual/browser sigue NO VERIFICADA. No se ejecutaron build, check Tailwind, tests, typecheck ni navegador. La Fase 1 permanece abierta.

La evidencia estática de V2 no se hereda como evidencia de ejecución Lite. No se han ejecutado builds, tests, GitHub Actions, workflows, migraciones ni despliegues. Esas comprobaciones requieren autorización expresa.


## 7. Corrección de paridad V1 incorporada en Core V2

La inspección de los manifests V1 confirmó `defaultMode: "light"` en Aura, Aura Unstyled y Obsidian. La primera versión de V2 había introducido oscuro como fallback global y no transportaba el default del paquete. V2 ya corrige este desvío mediante `defaultMode` en el contrato, validación en el runtime y declaración explícita de modo claro en los tres paquetes. Las versiones actuales son Aura `1.0.6`, Aura Unstyled `1.0.2` y Obsidian `1.0.2`.

Lite adopta el mismo contrato compartido; no debe implementar su propio default ni un owner alternativo. La evidencia es estática en V2. La conexión del scope autenticado, persistencia y comprobación visual siguen pendientes.


## 8. Paridad de metadatos backend/frontend

V2 ha alineado también los manifests publicados por el Core con los paquetes frontend: version y `defaultMode` coinciden para Aura (`1.0.6`, light), Aura Unstyled (`1.0.2`, light) y Obsidian (`1.0.2`, light). El contrato backend valida el modo por defecto. Lite debe consumir este mismo descriptor; no debe mantener versiones ni defaults independientes. La evidencia es inspección estática, no prueba de endpoint en ejecución.

## 9. Estado real de implementación Lite — 16-12-2026

El árbol de bee-cuore-lite/main contiene una implementación backend propia del Template Runtime:

- src/template-runtime/registry/template-registry.ts: registry de manifests y estado de registro.
- src/template-runtime/registry/builtin-template-manifests.ts: manifests built-in Aura, Aura Unstyled y Obsidian.
- src/template-runtime/catalog/core-components.ts y contratos de componente/manifest.
- src/template-runtime/composition/composition-validator.ts: validación recursiva y acotada de composición declarativa, slots y props.
- src/template-runtime/http/template-routes.ts: GET /template-runtime/catalog, GET /template-runtime/templates y POST /template-runtime/validate-composition; el POST limita el cuerpo a 262144 bytes.

El runtime Lite entrega CSS versionado mediante `/assets/templates/:templateId/:stylesheet?v=...` y publica `/template-runtime/packages`, `/template-runtime/browser-runtime.js` y `/template-runtime/composition-runtime.js`. La shell SSR carga la hoja activa y el bridge de composición en Dashboard/Public; el renderer SSR materializa componentes Bee UI desde composición y el bridge gestiona intents allowlisted. El lifecycle de paquetes sigue siendo independiente y no se debe confundir con el renderer visual.

**Resultado histórico de la auditoría inicial:** el porcentaje 6/12 (50%) y la afirmación de ausencia de renderer describían un estado anterior y han quedado superados por la implementación SSR independiente. No deben utilizarse como porcentaje actual. El renderer, sus límites y el wiring real se auditan en `lite-bee-ui-renderer-audit.md`; lifecycle persistente, interactividad completa y verificación visual/ejecución siguen pendientes. No se ejecutaron builds, tests, Actions, workflows ni despliegues.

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

**Resultado histórico de la auditoría inicial (16-12-2026):** los porcentajes V2 9/12 (75%) y Lite 6/12 (50%) y la afirmación de que Lite no estaba integrado en una aplicación frontend describen una fase anterior. Quedaron superados por la integración SSR/HTML independiente de Lite en Dashboard/Public, el renderer de 41 componentes, el bridge de intents y la referencia autenticada. No deben utilizarse como porcentajes ni como estado actual.

**Límite de evidencia:** esta auditoría no certifica calidad visual, build, tests ni funcionamiento en navegador. El estado actual por requisito se encuentra en el TODO maestro y en `lite-bee-ui-renderer-audit.md`. La ejecución visual y las verificaciones dinámicas continúan NO VERIFICADAS. No se ejecutaron builds, tests, typechecks, Actions, workflows ni despliegues.

**Criterio de paridad:** mantener runtimes independientes, pero contratos públicos, catálogo, props, slots, bindings, eventos y comportamiento visible equivalentes. El shell SSR, renderer y browser runtime de Lite ya están conectados; quedan pendientes fuera de CORE/CTR el lifecycle persistente completo y las verificaciones dinámicas/visuales.


## Reauditoría de renderer Lite (17-12-2026)

La auditoría inicial de este documento quedó desactualizada: Lite dispone de renderer SSR recursivo, handlers allowlisted por pageId, slots template/part y bindings pageData conectados estáticamente. La ruta `/dashboard/ui-reference` valida y renderiza los 41 IDs con datos de muestra. La cobertura de comportamiento completa y la verificación de navegador permanecen pendientes. Ver `lite-bee-ui-renderer-audit.md` y el TODO maestro.


## Reauditoría de implementación Bee UI Lite — 17-12-2026

La auditoría inicial de este documento quedó desactualizada respecto al renderer. Lite ya tiene renderer SSR independiente, shell integrada y bridge cliente; la ruta `/dashboard/ui-reference` genera y valida una composición de los 41 IDs. Slots template/part y bindings pageData están implementados estáticamente. La cobertura de props/funciones no es completa y no se ha verificado en navegador. El estado operativo exacto está en el TODO maestro y en `lite-bee-ui-renderer-audit.md`.


## Reconciliación documental CORE/CTR — 18-12-2026

Las cifras y recomendaciones históricas anteriores que pedían construir un frontend Lite o un renderer dinámico se consideran superadas. Lite ya dispone de shell SSR, renderer recursivo de 41 componentes, slots projection/template/part, bindings `page-data`, `componentData` acotado y bridge de eventos con handlers allowlisted. El contrato de composición, el validador y las allowlists públicas se han alineado con Cuore sin compartir implementación Core ni Angular. La verificación de navegador, accesibilidad efectiva y fidelidad visual sigue pendiente; no se ejecutaron builds, tests, typechecks ni workflows.
