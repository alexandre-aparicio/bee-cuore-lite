# Auditoría e implementación del renderer Bee UI — Lite

Fecha: 17-12-2026  
Rama: `main`  
HEAD de código al cierre de esta auditoría: `6dcd57b14d3366caae52d63f3ed546d2e87441cb`  
Referencia Cuore V2 consultada: `ff1a352ab4c96987756c704987dd04e8dc966d1e` (solo lectura).

## Resultado de la inspección

La afirmación anterior de que Lite no tenía renderizado visual era incorrecta. Antes de este cambio ya existían:

- `src/template-runtime/rendering/composition-renderer.ts`: renderer HTML recursivo, con una tabla de etiquetas para los IDs Bee UI.
- `src/template-runtime/rendering/surface-renderer.ts`: composición del documento HTML y shell SSR de Dashboard/Public.
- `src/template-runtime/http/template-routes.ts`: el Dashboard genera una composición de página y la renderiza; Public valida la composición publicada y la convierte a HTML; existe también `POST /template-runtime/render-composition`.
- `assets/template-runtime/browser-runtime.js`: carga/cambio de stylesheet y preferencias visuales del template.
- `assets/templates/{aura,aura-unstyled,obsidian}`: hojas CSS de paquete.

Por tanto, ya había renderer SSR y wiring a rutas reales. No había evidencia para decir que Lite carecía de renderizado.

## Implementación añadida

1. Nuevo `src/template-runtime/rendering/core-ui-renderer.registry.ts`.
   - Registro independiente de Lite con una definición explícita para cada uno de los 41 IDs de `CORE_COMPONENT_CATALOG`.
   - Define elemento HTML semántico, estrategia de render y elementos void.
   - Comprueba al cargar el módulo que el conjunto del registry coincide exactamente con el catálogo: sin IDs omitidos ni sobrantes.
   - No importa Angular, código de Cuore ni lógica de templates.

2. Reestructuración de `composition-renderer.ts`.
   - Resuelve cada nodo mediante el registry explícito; ya no depende de un mapa local de etiquetas.
   - Mantiene el recorrido recursivo de composición.
   - Renderiza proyecciones tipadas únicamente cuando el contrato declara `mode: "projection"`; no simula slots `template` o `part` como si fueran proyección.
   - Escapa texto/atributos, restringe href a rutas locales y rechaza rutas con barras inversas o caracteres de control.
   - Resuelve bindings literales y rutas `page-data` cuando un consumidor interno proporciona explícitamente `pageData`; no toma datos de request bodies ni de manifests.
   - Añade renderers semánticos SSR para navegación, breadcrumbs, inputs, selects, botones, tablas/listas, tabs, paginación, dialog y notification center. La cobertura de comportamiento queda limitada por las props actualmente declaradas y permitidas en el contrato.
- Serializa en el HTML solo las referencias declarativas de acción cuyo evento existe en el contrato del componente; nunca serializa callbacks.

3. Nuevo `assets/template-runtime/composition-runtime.js`, servido por `/template-runtime/composition-runtime.js` e incluido por `surface-renderer.ts` en Dashboard y Public.
   - Escucha eventos DOM delegados y emite `bee:template-intent` con `actionId`, evento y payload tipado cuando el contrato pide reenviarlo.
   - No ejecuta acciones, no resuelve servicios y no sustituye la allowlist del consumidor de página.

## Qué queda pendiente (no se declara implementado)

- Integración de los eventos `bee:template-intent` con allowlists/handlers concretos de cada página. El bridge emite la intención, pero ninguna acción se ejecuta por sí misma.
- Cableado de eventos `valueChange`, `requested`, tabs, paginación, notificaciones y cierre de dialog a consumidores de página.
- Resolución de slots `template` y `part` (incluidos `form-layout.field`, `data-list.item` y partes internas de paginación); solo se materializan slots `projection`.
- Ampliar de forma coordinada los esquemas de props si se necesitan colecciones de filas, items, estado de tabs/paginación y notificaciones. El allowlist actual de Lite coincide con Cuore y no se amplió unilateralmente para no crear deriva de contrato.
- Conectar `pageData` real desde cada página consumidora; el renderer soporta el contexto, pero las rutas actuales no lo inyectan de forma general.
- Auditoría visual de los tres paquetes, responsive, accesibilidad y comprobación en navegador.
- Build, typecheck, tests y HTTP/browser siguen sin ejecutarse por la restricción permanente de no ejecutar esas verificaciones sin autorización.

## Estado actualizado

| Requisito | Estado Lite | Evidencia |
|---|---|---|
| Registro visual explícito | HECHO estáticamente | `core-ui-renderer.registry.ts`, cobertura exacta del catálogo al cargar |
| Renderizador SSR recursivo | HECHO estáticamente | `composition-renderer.ts` consume el registry |
| Dashboard conectado al renderer | HECHO estáticamente | `template-routes.ts` genera composición Dashboard y llama a `renderCompositionToHtml` |
| Public conectado al renderer | HECHO estáticamente | Ruta Public valida publicación y llama a `renderCompositionToHtml` |
| Bridge de eventos cliente | HECHO estáticamente | `composition-runtime.js` emite `bee:template-intent`; handlers/allowlists por página pendientes |
| Slots projection/template/part | PARCIAL | Projection implementado; template/part pendientes |
| Bindings page-data | PARCIAL | Resolver implementado, falta inyección general desde páginas |
| Verificación visual/ejecución | NO VERIFICADO | No se ejecutó navegador, build, typecheck, tests ni HTTP |

## Commits

- `b19e6ffbc76c44c6872dd4bdec72776e9f3f9f9b` — registro explícito de renderers.
- `fbea18f33089d3d01a7f8d11ef25594040fc36f8` — renderer recursivo conectado al registry y renderers SSR semánticos.
- `f67db1ad9c938734aba2ff28599ea491d21c5620` — endurecimiento de resolución de rutas.
- `60afc52f5027c9bfbc90d7c1b797b3ad65de7685` — bridge delegado de eventos.
- `8463c4254f79a7fd8d6df796f4a4797435789304` — endpoint para servir el bridge.
- `afb5c92281091412c300edba1433c684c688735d` — inclusión del bridge en Dashboard y Public.
- `d6b8739b494f73cad976d3c740065f7a8621233d` — actualización de auditoría.
- `59d8bfbae0e7b845e8eaa851ccc62f8448c43f96` — checklist actualizado.
- `acf16f7f7a46b5b3bf81130eb7eedd8a694ed566` — corregir evento change para selects.
- `6dcd57b14d3366caae52d63f3ed546d2e87441cb` — defaults de inputs y botones loading.

