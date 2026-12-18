# Auditoría e implementación del renderer Bee UI — Lite

Fecha: 17-12-2026  
Rama: main  
HEAD Lite al cierre de código previo a CMP-10: `d7193447096e56095a1c45a2ac1e85c481692ee4`; implementación CMP-10: `8469438e005487556ec88f26bc54c6caf21632af`.  
Referencia Cuore V2 consultada, solo lectura: 674d836d4cb8710748eb1e3d580a0605bdc6d048.

## Dictamen corregido

Lite no contiene Angular ni comparte la implementación frontend de Cuore. Eso no significa que carezca de UI o de renderer: Lite tiene una implementación propia SSR/HTML, conectada a Dashboard y Public. El renderer se amplió para materializar el catálogo neutral y sus contratos de slots, bindings y eventos.

## Implementación comprobada estáticamente

### 1. Registro y renderer de 41 componentes

- src/template-runtime/rendering/core-ui-renderer.registry.ts registra explícitamente los 41 IDs de CORE_COMPONENT_CATALOG.
- El módulo comprueba igualdad exacta del conjunto y rechaza duplicados, faltantes o sobrantes.
- composition-renderer.ts recorre recursivamente la composición y genera HTML semántico para navegación, página, cabeceras, acciones, formularios, controles, tarjetas, catálogos, listas, tabs, paginación, diálogo, notificaciones y estados.
- Los componentes que no necesitan controles especializados conservan una representación semántica HTML definida por su entrada de registry. Se revisó el allowlist de los 41 componentes: las props declaradas se consumen en el renderer o se aplican como metadatos estructurales; los datos de colección se reciben por `componentData` server-owned con claves permitidas por componente.
- Texto, atributos, opciones y destinos se escapan/limitan; los enlaces solo aceptan rutas locales seguras.

### 2. Slots tipados

- projection: proyecta los nodos declarados en el slot.
- template: `form-layout.templates` selecciona una composición hija por `slotKey` y la aplica a cada campo de `rows`; `data-list.itemTemplate` usa una única composición sin clave, repetida sobre `items` con `item` e `index` en el contexto de página. El validador exige claves únicas para mapas template y una única definición sin clave para el template individual.
- part: consulta el input declarado por el contrato y materializa la parte solo cuando está activa. La paginación respeta componentOrder y permite reemplazar sus partes size, info y controls.
- composition-validator.ts valida hijos, cardinalidad y colisiones en slots projection/template/part. En templates keyed exige slotKey válido y único; en itemTemplate exige una sola composición sin clave.

### 3. Datos y bindings

- Los bindings literal y path desde page-data se resuelven durante el render.
- Dashboard y Public inyectan contexto desde datos construidos por el servidor; Public expone únicamente site y publication derivados de la publicación.
- `CompositionRenderContext.componentData` permite aportar datos estructurados por ruta estable del nodo. Solo se aceptan claves de datos expresamente allowlisted por tipo de componente y valores JSON acotados; cuando se proporciona, es server-owned y prevalece sobre la entrada declarativa del mismo dato de colección.
- Esta vía complementa los allowlists públicos comunes: tabla, tabs, paginación y notificaciones admiten sus props de colección compartidas; data-list recibe items server-owned por componentData.
- No se acepta pageData desde el body del endpoint público de renderizado.

### 4. Eventos e intents

- composition-runtime.js escucha eventos DOM delegados y mapea los 15 eventos tipados declarados por los componentes emisores.
- El payload se extrae del control/elemento correspondiente y se comprueba como none/string/number/boolean.
- Se emite bee:template-intent con actionId, nombre de evento y payload opcional.
- BeeTemplateIntentRegistry ejecuta únicamente handlers registrados explícitamente por pageId; un intent sin handler no ejecuta nada.
- Dashboard registra navigate-public-site y navigate-template-settings.
- La página de referencia registra handlers de ejemplo para inputs, checkbox, tabs, paginación, notificaciones y botones.
- No se serializan callbacks ni se permite que el manifest/composición suministre funciones.

### 5. Componentes interactivos y referencia

- Dialog usa el elemento nativo dialog, showModal(), cierre por Escape/backdrop según contrato, botón de cierre y evento closed.
- Tabs incorporan navegación de teclado con flechas, Home y End.
- Paginación y notificaciones renderizan controles con atributos de evento.
- /dashboard/ui-reference es una ruta autenticada. Genera una composición con los 41 IDs del catálogo, añade datos de muestra server-owned, cubre slots template/part y valida la composición antes de renderizarla.
- surface-renderer.ts añade estilos estructurales responsive y carga el runtime de composición en Dashboard/Public.

## Cinco frentes solicitados: resultado

| Frente | Estado | Evidencia / límite |
|---|---|---|
| Handlers de intents | HECHO estáticamente para Dashboard y showcase | Registro allowlisted por pageId; no hay ejecución de handlers no registrados. |
| Slots template/part | HECHO estáticamente | Renderer y validator conectados; form-layout.field keyed por slotKey, data-list.item con template único sin clave y partes de paginación. |
| Inyección de pageData | HECHO estáticamente | Dashboard/Public pasan contexto server-owned; componentData por ruta de nodo. |
| Comportamiento/props SSR de los 41 | HECHO estáticamente | 41/41 IDs, 41/41 esquemas y allowlists públicas exactamente iguales a Cuore. Tabla, tabs, paginación y notificaciones consumen las props públicas comunes; data-list y datos suplementarios usan `componentData` server-owned. Iconos: 62 glifos SVG y aliases completos respecto al mapa de nombres de Cuore. La interactividad y el resultado visual en navegador siguen sin verificar. |
| Verificación visual en navegador | NO VERIFICADO | La ruta /dashboard/ui-reference está preparada, pero no se ha abierto en navegador ni se han capturado resultados. |

## Límites explícitos

- No se ha modificado código de Cuore V2 en esta implementación. El contrato público de props de Lite coincide exactamente con el de Cuore; cualquier cambio futuro deberá actualizar ambos contratos en el mismo ciclo, manteniendo runtimes independientes.
- No se afirma paridad Angular: Lite es SSR/HTML independiente.
- No se afirma accesibilidad completa ni fidelidad visual de los tres skins hasta verificarlo en navegador.
- No se ejecutaron build, typecheck, tests, HTTP, navegador, GitHub Actions, workflows ni despliegues.
- Los estados HECHO de esta auditoría significan implementación y conexión estática, no prueba de ejecución.

## Referencias de código

- src/template-runtime/rendering/core-ui-renderer.registry.ts
- src/template-runtime/rendering/composition-renderer.ts
- src/template-runtime/composition/composition-validator.ts
- src/template-runtime/http/template-routes.ts
- src/template-runtime/rendering/surface-renderer.ts
- assets/template-runtime/composition-runtime.js
- TODO maestro: docs/01-architecture/lite-cuore-parity/phase-1-master-checklist.md

## Commits de implementación de esta tanda

- 81062cd369697211f403b14e71fab9513239450e — render semántico y slots.
- ac4a9c4d1bc8438793f9233a2bd3929ceff085a6 — registro de handlers allowlisted por página.
- 7a8d8e6657c12d356ebb1ef4e6d91eb550f824ca — pageId de superficie.
- 96009115789c918f2becf93de4d3c710abeb5935 / 1750dfae5b8d3045233dd951defed9d32a1d6bf0 — handlers Dashboard y pageData Dashboard/Public.
- a5d75e3f357ebc87df6f796af5c0298dac0fe162 — acciones Bee UI Dashboard conectadas.
- 33a4158561afa55315bd6adb5ac679760373c298 — componentData estructurado y acotado.
- f92ba28e8820b46adb3d454c6a74d6372ff33747 — notificaciones y paginación.
- 94793d5112cb9148f5251c5bffeebd5ceb3ac901 / 0bbe884a665ce14f5a3eb4b21388c1d78e71b26e — diálogo y lifecycle de navegador.
- 2b217392747c39649985a69d796d30c42fa2ca5b — slots part y orden de paginación.
- 795ec354a4d6e9f9a7931666808e49a77cde1f37 — validación de slots template/part.
- b6a409d5582ee44cc4788b477e805224ece2de8a — item templates de data-list.
- 4b3eb882fa842a1373ce27e752e10c191357ff59 / faa136b8673794d4d73cbd8a68158c90a3fd6f2c — referencia visual autenticada de los 41 componentes.
- 95a631320962d0b34e95ecebdecdbdb258670631 — estilos estructurales.
- cc65f70b35a703ea0c2d00288ba4ac3014b7cc0f / 3e246116d18bac57f6dd38a491c90104b67d5a58 — eventos y handlers de referencia.
- a1a26e162acc82d807f4e40d40f560db0d6571a8 — navegación por teclado de tabs.


### Revisión final de cobertura estática — b8d3f08eb2e86b83049c7fae58e9b7121e5976fd

- Se completó la representación de props declaradas: `startFlex/endFlex`, `rows`, `view`, `rowKey`, `trackKey`, `idPrefix`, `icon`, `iconOnly`, `variant`, `headingLevel`.
- Catálogo de iconos: 62 definiciones SVG; se contrastaron los 49 nombres declarados en el mapa de Cuore V2 y no quedó ninguno sin resolver en Lite. Los nombres desconocidos usan el icono de ayuda como fallback, igual que Cuore.
- Comprobación estática final: catálogo 41 IDs únicos; renderer 41 IDs únicos; schemas 41 IDs únicos; sin faltantes ni sobrantes. Slots template/part, inyección pageData/componentData y handlers allowlisted se mantienen conectados.
- Los cuatro frentes de implementación quedan HECHOS estáticamente. El quinto, verificación visual en navegador, continúa NO VERIFICADO: no existe evidencia de apertura de la ruta autenticada ni de capturas/acciones reales. No se simula esa verificación.
- Cambios finales de código: `d1952917432b881d42e0208bb9e116c7caed2c14`, `e1964b36079f766e84f0d5040b9bce6fa6e571ad`, `c4e55a8804132aa95f02852814399a716cedd70a`, `3aa36b664d8ce568c6dec7369d85a518ddc6817`, `f0008a7d376e8e08e34ed91bf2e340561b97c7f9`, `93631b9f766221f66d68b72bfff1cc379d803fb3`, `1bafb71434104adb5700934d32c7176664b1483a`.


## Reconciliación de paridad CORE/CTR — 18-12-2026

- `ComponentCompositionNode` es byte-identical al contrato de Cuore e incluye `slotKey` con la misma semántica: solo se permite en hijos de slots `template`; para `templates` se exige una clave válida y única, mientras que `itemTemplate` acepta exactamente una definición sin clave.
- `composition-validator.ts` se alinea con el validador de Cuore: ubicación de `slotKey`, unicidad, cardinalidad, contratos de slots y prevención de colisiones entre inputs de slots y props/bindings.
- `CORE_COMPONENT_PROP_KEYS` contiene los mismos 41 IDs y exactamente las mismas props, en el mismo orden, que Cuore. Se incorporaron a la API pública Lite `columns/rows`, `tabs/activeId`, `page/pageCount/totalItems/pageSize` y `items` para notificaciones.
- El renderer SSR interpreta `form-layout` con filas y templates seleccionados por `slotKey`; `data-list` repite su template único sobre `items` con contexto `item/index`. Tabs consumen `tabs/activeId` y paginación consume `page/pageCount/totalItems/pageSize` con los mismos valores por defecto y el mismo resumen de rango que el componente Angular.
- `componentData` sigue disponible para datos de colección server-owned y allowlisted; no sustituye ni cambia los contratos públicos compartidos.
- La auditoría estructural compara ahora catálogo byte-identical, contrato de composición, validador, allowlists exactas y los 41 IDs de ambos registros de renderers. El script de auditoría se ha ampliado, pero no se ha ejecutado. Último commit de código Lite de esta reconciliación: Último commit de código Lite de esta reconciliación: d7193447096e56095a1c45a2ac1e85c481692ee4..
- Todo lo anterior es evidencia estática de código. Build, typecheck, tests, HTTP, navegador, accesibilidad efectiva y fidelidad visual continúan NO VERIFICADOS y no se ejecutaron.


## CMP-10 — fallback local y contención de fallos (18-12-2026)

Estado: **HECHO estáticamente en Lite**. La ejecución HTTP y navegador permanece **NO VERIFICADA**.

- `renderCompositionFallbackToHtml()` genera un fallback SSR local, fijo y accesible con `role="alert"`, foco programático y botón Reintentar. No inserta mensajes de excepción ni stacks en el HTML.
- `GET /dashboard` y `GET /dashboard/ui-reference` contienen los fallos de validación/renderizado y mantienen el shell de la superficie con el fallback local. Devuelven HTTP 500 sin filtrar detalles internos.
- Si falla la propia envoltura SSR de Dashboard o UI Reference, la ruta responde con un error JSON genérico 500. Si falla también la envoltura de Public, responde 503 genérico en texto plano; ninguna de estas rutas devuelve la excepción ni el stack.
- `GET /public` muestra el fallback dentro de la superficie pública si la composición publicada es inválida o el render falla; responde HTTP 503 y `Cache-Control: no-store`, evitando cachear una página de error como publicación válida.
- `POST /template-runtime/validate-composition` devuelve HTTP 422 para composiciones inválidas. `POST /template-runtime/render-composition` devuelve 422 para validación fallida y un 500 genérico si el renderer falla; no expone stacks.
- El bridge de intents captura excepciones síncronas y rechazos asíncronos de handlers. Sustituye solo el componente afectado por un fallback `role="alert"` con reintento; el error no rompe el resto del shell.
- El botón de reintento recarga la superficie, por lo que vuelve a solicitar la composición al servidor y no intenta reutilizar un árbol potencialmente corrupto.
- El bridge mueve el foco al fallback tanto cuando este ya viene en el HTML SSR como cuando sustituye un componente después de un error de intent. Los handlers registrados se liberan al recibir `pagehide`; el registro también devuelve un disposer idempotente por página.
- Los mensajes de fallback son constantes y se insertan con DOM/textContent en cliente; no se reflejan excepciones ni HTML no confiable.
- Lite mantiene un renderer SSR independiente; no incorpora el outlet Angular de Cuore.

### Evidencia de código

- `src/template-runtime/rendering/composition-renderer.ts`: `renderCompositionFallbackToHtml`.
- `src/template-runtime/http/template-routes.ts`: fallback y respuestas controladas en Dashboard, UI Reference, Public y endpoint de renderizado.
- `assets/template-runtime/composition-runtime.js`: contención de errores síncronos/asíncronos de intents y retry local.
- TODO maestro: fila CMP-10 actualizada a HECHO estáticamente para Lite.

No se ejecutaron builds, typechecks, tests, peticiones HTTP, navegador, GitHub Actions ni despliegues. El cierre es de implementación y conexión estática, no de ejecución verificada.


### SUR-07 — página funcional de gestión del sitio público (18-12-2026)

- `GET /dashboard/public` construye una composición Bee UI SSR validada en vez de emitir un formulario HTML manual.
- La página muestra la selección de template, título, descripción e idioma mediante `bee-ui-select`, `bee-ui-text-input`, `bee-ui-form-field` y `bee-ui-form-section`; el catálogo usa `bee-ui-catalog` + `bee-ui-catalog-table` con los paquetes públicos reales del registry.
- Guardar, publicar y retirar publicación son intents declarativos conectados por `composition-runtime.js` a los endpoints ya existentes de Lite. El endpoint de negocio mantiene Owner/Admin, validación de composición y protección same-origin.
- El estado de borrador/publicación y los errores se muestran con `bee-ui-notice`; si el usuario carece de permiso de gestión, la pantalla queda en modo solo lectura.
- No se ha añadido dependencia de Cuore ni se ha compartido su runtime.
- Commits: `60dcd0db3467fecea249fe377d1ef61b85d83aa7`, `a27a06654d77eac216879c82cc663541f1ea34c3`, `8f0e9d2b04d4084faa1933393a926095f696ebfe`, `95ae05e92ad0f5b109dd87b7337578448919df83` y `f1ef91e12e26ef3f89346ca3901df0a899510a8d`.
- Auditoría estática únicamente. No se ejecutaron builds, typechecks, tests, HTTP, navegador, Actions ni despliegues.


### SUR-07 — administración funcional de miembros del Tenant (18-12-2026)

- Se añadió `GET /dashboard/members`, enlazada desde los tres manifests built-in. La página construye una composición Bee UI SSR con identidad, tabla de miembros, selección, controles de rol/estado, acciones e información de paginación.
- La ruta está conectada a `MembershipAuthority` y `AccountAuthority`; el composition root registra la página y las rutas API de miembros. Los handlers por `pageId=dashboard-members` llaman a las APIs protegidas para cargar más miembros, actualizar rol y actualizar estado.
- Las referencias de miembro y cursor son UUID efímeros enmascarados, con TTL y scope principal/Tenant. La API los resuelve en servidor; no expone IDs persistentes ni cursores Mongo. Las mutaciones requieren same-origin cuando usan cookie y las autoridades aplican permisos.
- La paginación carga páginas adicionales sin devolver el cursor interno. Los controles Owner y roles personalizados protegidos quedan deshabilitados.
- Referencias de commits: página `2c628b563cdc0065256294daf1bc9dbad65b2207`, navegación `bfb16b75f5d7b7d7d8ecab439e4737e356dcee9d`, handlers `f940c4bafb23f7fadd69f8e327506a22072aadbb`, referencias enmascaradas `87f365297bad7623aebbb63005f46e39e2420340` / `f7a5746ccfe3c66de8d31d7d8054e983dc3df7a8`, paginación `58b404ce85f56ce39d665a1accb13d657c639dd0` / `3a6ea6b24a629dc75ee9bb77b46c4c78a1ea1667`.
- La gestión del sitio público también consume Bee UI y queda documentada en el apartado SUR-07 anterior.
- Auditoría estática únicamente. No se ejecutaron builds, typechecks, tests, HTTP, navegador, Actions ni despliegues.
