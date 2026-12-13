# Motor de templates — arquitectura funcional de Bee Cuore Lite

## Estado y alcance

- **Rama de trabajo:** `feat/template-engine`.
- **Tipo:** auditoría de referencia y especificación funcional para Lite.
- **Referencia inspeccionada:** `alexandre-aparicio/bee-cuore`, rama `agente-dos`.
- **Fecha de referencia:** 13 de diciembre de 2026.
- **Estado Lite:** documentación; el motor no se considera implementado por este documento.
- **Alcance:** templates de interfaz para superficies públicas y dashboard, selección, configuración, apariencia, componentes compartidos, integración de páginas y plugins.
- **Fuera de alcance:** templates como plugins de negocio, CMS completo, editor visual libre, ejecución arbitraria de ZIPs de templates o sincronización multidispositivo no demostrada.

Este documento separa tres cosas:
1. comportamiento y código observados en Bee Cuore;
2. decisiones que Lite debe conservar como contrato;
3. adaptaciones que Lite necesita por ser una edición limitada y de una sola organización.

No se afirma que todas las capacidades descritas estén presentes en Lite.

---

## 1. Qué es una template

Una template es un paquete de presentación de confianza que modifica la composición visual de una superficie, sin apropiarse del comportamiento funcional de la aplicación.

Una template puede decidir:
- estructura visual y composición del shell;
- elementos de cabecera y menú lateral que se muestran;
- orden de elementos y grupos;
- presentación de páginas, secciones, columnas y campos;
- variantes visuales de componentes nativos;
- paleta semántica y modo claro/oscuro;
- slots de presentación y puntos de extensión autorizados.

Una template no puede decidir:
- qué usuario está autenticado;
- qué organización o datos puede consultar;
- permisos efectivos ni autorización;
- reglas de negocio, validaciones de dominio o persistencia;
- contratos de API, rutas funcionales, IDs estables, atributos de automatización o claves i18n;
- operaciones de instalación de módulos o ejecución de jobs.

**Regla de propiedad:** la página/feature es propietaria de los datos, acciones, validaciones y permisos; el motor ofrece estructura y componentes neutrales; la template declara cómo presentar esa estructura.

## 2. Modelo mental y capas

| Capa | Responsabilidad | No debe asumir |
|---|---|---|
| Host / aplicación | Sesión, navegación funcional, identidad, contexto y bootstrap | Decisiones visuales específicas de una template |
| Template Engine | Registro, selección, preferencias, resolución de configuración y activación | Reglas de negocio de páginas |
| Template Package | Manifiesto, identidad visual, composición y configuración permitida | Datos o permisos |
| Shared UI Engine | Componentes neutrales y contratos de composición | Paletas particulares o datos de dominio |
| Feature / Page | Datos, API, estado, acciones, validación, autorización y traducciones | Copiar el shell o imponer la identidad visual de una template |
| Appearance system | Tokens, modo y sincronización de la superficie activa | Persistencia de negocio |

La template no es una página alternativa. El contenido funcional permanece compartido y se presenta mediante contratos del motor.

## 3. Dos superficies independientes

Bee Cuore implementa dos targets:

| Target | Qué representa | Ámbito de selección |
|---|---|---|
| `public` | Sitio/renderizador público asociado al hostname y su identidad | Hostname |
| `dashboard` | Workspace privado de la organización/empresa activa | Tenant/empresa activa |

No se debe asumir que existen selectores independientes para sitio corporativo y sitio público de cada tenant: la documentación de referencia declara que esa separación no está implementada.

Cada target tiene su propio template activa y modo de apariencia. Cambiar una superficie no debe alterar la otra.

### 3.1 Defaults observados en el código de referencia actual

El servicio `BeeTemplateEngine` en la rama auditada establece:
- selección general inicial: public `public-basic`, dashboard `obsidian`;
- selección por defecto cuando la sesión es de tenant y no de plataforma: public `public-minimal`, dashboard `aura-unstyled`.

Los valores de selección y el catálogo visible son conceptos distintos. Una template legacy puede seguir registrada para compatibilidad de una selección guardada, sin aparecer en el selector.

Estos defaults son evidencia del estado de Bee Cuore en la rama auditada, no decisiones automáticas de Lite. Lite fijará sus defaults al definir su primer catálogo real.

## 4. Manifiesto y registro

El contrato TypeScript observado (`template.types.ts`) contiene:

| Campo | Función |
|---|---|
| `id` | Identificador estable de la template |
| `name` | Nombre visible |
| `version` | Versión del paquete |
| `target` | `public` o `dashboard` |
| `description` | Descripción |
| `previewUrl` | Vista previa opcional |
| `builtIn` | Indica si es parte del producto |
| `layout` | Clave de layout |
| `componentId` | Componente de superficie registrado |
| `slots` | Slots que declara |
| `pageComponents` | Primitives de página soportados |
| `pages` | Metadatos de páginas: título, descripción, breadcrumb, visibilidad y orden |
| `appearanceModes` | Modos admitidos |
| `defaultMode` | Modo inicial del paquete |

El registro valida el patrón del ID, nombre, versión y layout; rechaza colisiones con templates built-in o cambio de target. En Lite, estas comprobaciones deberán ampliarse antes de admitir paquetes instalables: schema versionado, IDs únicos, campos desconocidos críticos, rutas/assets, compatibilidad, integridad y confianza.

### 4.1 Registro observado

En Bee Cuore:
- `packages/index.ts` reúne manifests, configs de header, sidebar y páginas.
- `BUILT_IN_TEMPLATES` contiene las templates actualmente expuestas como seleccionables.
- `LEGACY_TEMPLATE_MANIFESTS` mantiene manifests antiguos para renderizar selecciones guardadas.
- `PACKAGE_TEMPLATES` está vacío en la rama auditada: no se ofrecen paquetes externos instalables desde ese catálogo.
- `SELECTABLE_TEMPLATE_IDS` y `BASE_TEMPLATE_IDS` separan visibilidad de selección y compatibilidad.
- `HEADER_CONFIGS`, `SIDEBAR_CONFIGS` y `NEW_PAGE_CONFIGS` conectan configs específicas por ID.

Por tanto, el código de referencia no demuestra un cargador universal de ZIP de templates. Los paquetes son código Angular compilado y registrados por el frontend.

## 5. Catálogo observado

El inventario actual del código y documentación contiene familias de distintas generaciones:

| Target | ID | Estado en el registro actual | Observación |
|---|---|---|---|
| Public | `public-basic` | Built-in y seleccionable | Default general |
| Public | `public-minimal` | Built-in y seleccionable | Default tenant |
| Dashboard | `aura` | Built-in y seleccionable | Layout nativo y config propia |
| Dashboard | `aura-unstyled` | Built-in y seleccionable | Variante nativa sin estilos Aura |
| Dashboard | `obsidian` | Built-in y seleccionable | Layout nativo compartido |
| Public | `aurora` | Legacy registrado | No se ofrece en el selector actual |
| Public | `editorial` | Legacy registrado | No se ofrece en el selector actual |
| Public | `studio` | Legacy registrado | No se ofrece en el selector actual |
| Dashboard | `midnight` | Legacy registrado | No se ofrece en el selector actual |
| Dashboard | `paper` | Legacy registrado | No se ofrece en el selector actual |
| Dashboard | `glass` | Legacy registrado | No se ofrece en el selector actual |

La documentación histórica de paquetes describe Aurora, Editorial, Studio, Midnight, Paper y Glass como paquetes visuales completos. En la rama actual se conservan algunos manifests por compatibilidad, pero ya no están en `BUILT_IN_TEMPLATES`. La documentación Lite debe registrar la fecha y rama de cualquier catálogo; no copiar tablas históricas como catálogo vigente.

## 6. Dos mecanismos de presentación en evolución

La rama de referencia contiene un sistema de paquetes visuales por tokens y layouts, y una composición nativa más reciente. No se deben confundir.

### 6.1 Paquetes visuales por tokens

Estructura observada:
- `base/base.css`: shell compartido, geometría responsive y primitivas neutrales.
- `base/tokens.contract.css`: contrato de 89 tokens semánticos `--bee-*` y fallback neutral.
- `packages/<id>/tokens.css`: valores fijos para los 89 tokens en Light y Dark.
- `packages/<id>/styles.css`: composición/decoración del paquete utilizando tokens semánticos.
- `core/appearance-modes.css`: activación de modos y sincronización de superficie.

El sistema de tokens mantiene el mismo contrato para todas las templates. Las templates cambian los valores, no los nombres ni el significado de los tokens.

En la rama auditada el README declara paquetes visuales legacy, pero el registro actual los mantiene fuera del catálogo seleccionable. Los 89 tokens son evidencia del sistema anterior de paquetes, no un requisito inmutable de Lite: Lite deberá decidir su contrato semántico y tamaño antes de implementarlo.

### 6.2 Layout nativo y configuración declarativa

Aura, Aura Unstyled y Obsidian comparten el layout nativo y el motor de componentes. Cambian su composición mediante configuraciones registradas:
- `header.config.ts`: composición, slots, grupos, elementos, iconos y opciones.
- `sidebar.config.ts`: elemento de navegación y clases/variantes permitidas.
- `new-page.config.ts`: visibilidad, orden, distribución, columnas y opciones de páginas.
- `manifest.ts`: identidad, target, slots, componentes y metadatos de páginas.

El adaptador `BeeNativeTemplateLayoutComponent` consume contexto de página y compone header, sidebar, outlet y runtime de la página. El registro de superficies resuelve el componente de layout por `componentId`.

**Decisión para Lite:** priorizar este modelo nativo declarativo como arquitectura principal. No crear un layout completo distinto por cada template si pueden compartir el shell y expresar sus diferencias mediante configuración. Mantener el mecanismo de tokens como sistema de apariencia visual, si Lite lo adopta, sin duplicar la composición Angular.

## 7. Header, sidebar y slots

El motor define elementos registrados y contratos de composición. Una template selecciona elementos existentes, los agrupa y ordena dentro de slots.

Ejemplo observado en Aura:
- composición `header-sidebar-toggle`;
- slot `right`;
- grupo `notifications`: campana y dropdown;
- grupo `fullscreen`: control de pantalla completa;
- grupo `user-menu`: identidad/avatar y dropdown.

La composición del header se resuelve desde el registro. Si no hay config explícita, el servicio puede construir grupos de compatibilidad a partir del mapa de elementos heredado.

Reglas que Lite debe conservar:
- IDs de elementos estables y registrados por el motor.
- Configuración tipada y validada; no HTML/Angular arbitrario en el manifest.
- La template no puede registrar una operación de negocio ni conceder permisos añadiendo un botón.
- La visibilidad visual no sustituye autorización.
- Los slots tienen nombre y ubicación definidos por el contrato.
- Un elemento desconocido se rechaza o ignora según política explícita; nunca se ejecuta dinámicamente.

## 8. Configuración de páginas: el comportamiento más importante

La configuración de páginas permite que la misma página funcional cambie de presentación sin duplicarse.

El tipo `BeeNewPageConfig` y sus interfaces definen configuraciones por dominio/página. Los ejemplos observados incluyen:
- orden y visibilidad de secciones;
- distribución en stack, split o grid;
- número de columnas;
- orden y visibilidad de campos;
- filas de formularios con ID, columnas y lista ordenada de campos;
- columnas y orden de tablas;
- presentación de catálogos;
- configuración de acciones, paginación y empty states;
- variantes de páginas como Mail, Marketplace, Roles, Dashboard Home, AI Usage, Messages, Profile y Settings.

### 8.1 Ejemplo: mismo dominio, distinta composición

En `aura/new-page.config.ts` y `obsidian/new-page.config.ts`, ambas templates declaran opciones para las mismas páginas:
- Identification cambia el orden de Google Login/Signup.
- Localization cambia el orden de idioma de usuario y predeterminado.
- Mail cambia split/stack y visibilidad de folders y metadatos.
- Marketplace cambia columnas y visibilidad de versión.
- Roles cambia orden, columnas y densidad.
- Dashboard Home cambia orden y columnas de secciones.
- AI Usage cambia orden de secciones y columnas.
- Messages cambia filtros visibles.

La página sigue siendo la misma: la configuración solo modifica la presentación.

### 8.2 Campos omitidos, duplicados y seguridad

La configuración de presentación no puede borrar ni desactivar datos:
- La página mantiene el modelo, campos disponibles, validación y guardado.
- El motor normaliza filas, elimina IDs desconocidos, campos ocultos y duplicados.
- Los campos habilitados que falten en una configuración parcial se incorporan a una fila de respaldo.
- Un campo oculto visualmente no se elimina del modelo ni elude autorización.
- El número de columnas debe estar dentro de límites soportados.
- Los componentes de formulario conservan etiquetas, asociación label/control, foco, errores y estados accesibles.

Esta normalización evita que una configuración parcial deje controles fuera de la interfaz o que una template cause pérdida de datos.

### 8.3 Configuración de páginas de módulos

El método `pluginPresentation(pluginId)` combina configuración de página del template activo con un contexto explícito:
- `templateId`;
- configuración de acciones;
- catálogo;
- paginación;
- empty state;
- opciones de presentación específicas del módulo.

La página de módulo continúa siendo propietaria de datos, APIs, lifecycle y autorización. La configuración de template no se convierte en API de permisos.

## 9. Componentes compartidos del motor

Bee Cuore mantiene un inventario explícito en `engine/COMPONENTS_ELEMENTS.md` y una guía de normalización. El principio es reutilizar componentes funcionales neutrales en lugar de crear componentes equivalentes dentro de cada página o template.

Familias observadas:
- layout y shell;
- header y navegación;
- identidad de página;
- contenedores y paneles;
- botones de acción;
- breadcrumbs, tabs y paginación;
- catálogos, tarjetas y tablas;
- formularios y controles;
- feedback, avisos y empty states;
- overlays/modales;
- slots y extensiones.

Ejemplos:
- `BeePageIdentityComponent`: identidad reutilizable de icono, título, descripción y metadatos.
- `BeePanelComponent`: superficie neutral compartida.
- `BeeFormLayoutComponent`: distribuye field templates según filas configuradas.
- `BeeFormFieldComponent`, `BeeTextInputComponent`, `BeeTextareaComponent`: controles con contratos accesibles.
- `BeeCatalogComponent`, `BeeCatalogCardComponent`, `BeeCatalogTableComponent`: composición, tarjeta y tabla con responsabilidades distintas.

No se debe convertir un componente específico (por ejemplo tarjeta de catálogo) en contenedor universal. Cada primitive tiene un propósito y contrato.

### 9.1 Regla de reutilización

Antes de crear un componente:
1. buscar en el inventario del motor;
2. identificar si el elemento es estructura, primitive o comportamiento de dominio;
3. reutilizar el componente existente si su contrato coincide;
4. ampliar el contrato compartido solo si el patrón se repite y es realmente común;
5. mantener los datos y operaciones en la feature;
6. actualizar inventario, guía y pruebas cuando se cree, adopte, depreque o retire un componente.

## 10. Apariencia: tokens y modos

El sistema de apariencia observado utiliza:
- contrato semántico de tokens;
- valores fijos por template;
- modos `light` y `dark`;
- `defaultMode` en el manifest;
- controles de modo desde layout y ajustes de apariencia;
- sincronización de atributos del documento.

En el sistema por tokens de referencia, el runtime actualiza:
- `html[data-bee-active-template]`;
- `html[data-bee-active-mode]`;
- metadatos separados para public/dashboard en `body`;
- atributos del host de template.

El host de paquete y el selector de superficie activa deben resolver los mismos tokens. Cambiar de modo no requiere recargar la página y public/dashboard no deben afectarse mutuamente.

Los paquetes visuales antiguos definen los 89 tokens en ambos modos. Las reglas de contraste documentadas apuntan a 4.5:1 para texto y 3:1 para placeholders/focus, con una excepción documentada de Midnight Dark. Lite no debe copiar esa excepción ni ese número de tokens sin revisar su propia identidad y pruebas.

## 11. Selección, preview y persistencia

El servicio `BeeTemplateEngine` centraliza:
- registro y selección por target;
- template activa;
- preview temporal;
- confirmación o cancelación de preview;
- templates instaladas y catálogo;
- restauración de preferencias;
- activación de modo;
- sincronización de atributos de documento;
- contexto de sesión y rol para administrar templates.

### 11.1 Preview transaccional

Comportamiento observado:
1. Se comprueba que el actor puede administrar templates.
2. Se guarda una copia de la selección confirmada.
3. Se aplica temporalmente la template seleccionada.
4. El usuario puede confirmar o cancelar.
5. Confirmar persiste primero en servidor; solo al recibir éxito se descarta el snapshot y se guarda la selección local.
6. Cancelar restaura la selección anterior y vuelve a aplicar el documento.

La UI debe distinguir claramente preview de selección confirmada. Si guardar falla, el preview no debe presentarse como persistido.

### 11.2 Ámbitos y restauración

En Bee Cuore:
- Public: cache local por hostname.
- Dashboard: cache local por tenant/empresa activa.
- En sesión autenticada, se recupera `/api/templates/preferences`.
- Para la superficie pública sin sesión se consulta `/api/templates/public`.
- Se valida la respuesta antes de aplicar selección.
- Cambios de sesión/tenant invalidan streams y respuestas antiguas mediante una revisión incremental.
- EventSource recibe ticket de stream para actualizaciones remotas.
- El snapshot local funciona como fallback offline.
- Los IDs legacy se migran a defaults actuales, sin ofrecerlos como opciones nuevas.

La existencia de endpoints y streams es implementación de Bee Cuore. Lite debe decidir su propio almacenamiento, API y política de sincronización. No debe implementar SSE o preferencia remota por inercia si una persistencia local/servidor más sencilla cubre el producto.

## 12. Permisos de administración

El servicio de referencia comprueba roles de plataforma y empresa antes de permitir gestionar templates. En Lite el modelo debe simplificarse:
- Owner puede administrar y seleccionar templates.
- Admin solo podrá hacerlo si el producto lo concede expresamente; no se hereda de Bee Cuore automáticamente.
- Member y Guest no administran el aspecto global.
- Las decisiones de autorización se validan en backend; deshabilitar un selector en Angular es solo UX.
- La preview no debe permitir eludir el control de permisos.
- La selección visual no altera privilegios ni acceso a datos.

La política final de Lite se debe alinear con el modelo Owner/Admin/Member/Guest ya definido para el producto.

## 13. Superficies y composición de layout

El sistema actual resuelve la superficie mediante un registro de componentes:
- `BeeTemplateSurfaceComponent` obtiene el manifest activo para el target;
- `componentId` resuelve un componente en `TEMPLATE_SURFACE_COMPONENTS`;
- el contexto se pasa como input;
- `BeeNativeTemplateLayoutComponent` compone layout nativo, header, sidebar, page outlet y runtime de la página.

Esto evita que el shell principal tenga condiciones hardcodeadas por cada template. La lógica de navegación y dominio sigue en el contexto/página; el layout solo compone.

Lite debe usar un registro explícito de layouts y rechazar un `componentId` no registrado. No debe permitir que un manifest de terceros nombre una clase Angular arbitraria para instanciarla.

## 14. Estilos y guía de autoría

Reglas de referencia:
- Mantener un contrato de estilos único y documentado.
- No mezclar paletas hardcodeadas con tokens semánticos.
- No introducir overrides globales que filtren estilos entre public/dashboard o módulos.
- No usar selectores frágiles basados en fragmentos de clases.
- No añadir `!important` como mecanismo normal de precedencia.
- Componentes nativos reutilizables deben tener clases neutrales; la template configura únicamente las variantes registradas.
- El CSS de cada paquete se limita a su scope.
- La UI funcional y accesibilidad no se duplican en estilos de paquete.

En la generación actual, la guía del motor exige utilidades Tailwind con prefijo `tw:` en los componentes nativos, sin CSS paralelo por componente. Este detalle corresponde a la baseline frontend de Bee Cuore y no se convierte en requisito de Lite hasta decidir su stack.

## 15. Diferencia entre template y módulo de negocio

| Template | Módulo de negocio |
|---|---|
| Cambia presentación | Añade funcionalidad |
| Paquete de presentación compilado y confiable | Paquete con backend/frontend, permisos y datos |
| Declara layout, tokens, slots y configuración | Declara APIs, capacidades, permisos, dependencias y lifecycle |
| No posee datos de negocio | Puede poseer datos dentro de su ámbito autorizado |
| No define autorización | La autorización se comprueba en backend |
| No reemplaza el shell funcional | Se integra dentro del shell compartido |

Una template no se instala como un módulo de negocio ni se debe conectar automáticamente al lifecycle ZIP de plugins. Si en el futuro se distribuyen templates externas, necesitarán un contrato de confianza, firma, compatibilidad y permisos de presentación propio.

## 16. Adaptación propuesta para Lite

### 16.1 Conservar

1. Targets independientes `public` y `dashboard`, si Lite realmente necesita ambas superficies.
2. Manifiesto tipado y registro explícito.
3. Separación de layout compartido y configuración por template.
4. Configuración declarativa de header, sidebar y páginas.
5. Componentes compartidos neutrales.
6. Separación estricta entre presentación y dominio.
7. Preview con commit/cancel y rollback visual.
8. Apariencia clara/oscura con contrato semántico.
9. Preferencias por ámbito, sin mezclar organizaciones/sesiones.
10. Registro explícito de componentes/layouts permitidos.

### 16.2 Simplificar para Lite

- Una sola organización: no copiar selección por tenant/company si no existe multi-tenancy en Lite.
- Roles Lite: Owner, Admin, Member, Guest; no copiar Super Admin ni platform role.
- Catálogo inicial pequeño y explícito.
- No exponer instalación de paquetes externos de templates en v1.
- No implementar CMS, editor visual drag-and-drop ni Marketplace de templates.
- No añadir SSE si el cambio de preferencia puede resolverse con persistencia normal y refresco del estado.
- No mantener simultáneamente sistemas legacy de paquetes si no hay selecciones que migrar.
- No hacer un componente/layout Angular distinto para cada template si el shell compartido y la configuración declarativa bastan.

### 16.3 Decisiones v1 pendientes

1. ¿Lite tendrá target `public` desde la primera versión o solo dashboard?
2. ¿Cuáles serán las primeras templates built-in y cuál será la predeterminada?
3. ¿Owner será el único rol con permiso de cambiar la template, o también Admin?
4. ¿La preferencia se guarda en configuración del servidor, localmente o ambas con fallback?
5. ¿Se adopta Light/Dark para todas las templates desde v1?
6. ¿Qué partes del shell pueden componerse (header/sidebar) y cuáles permanecen fijas?
7. ¿Qué configuración de página será declarativa en v1 y qué queda fuera?
8. ¿Se adopta Tailwind, CSS semántico u otra baseline? No se debe fijar por copiar el stack de Bee Cuore.
9. ¿Se permitirá en el futuro un paquete visual externo? Si sí, debe diseñarse como distribución de código confiable, no como JSON arbitrario.

## 17. Secuencia de construcción propuesta

1. Inventariar páginas/superficies reales de Lite y decidir targets.
2. Definir manifest TypeScript y schema de configuración v1.
3. Crear registro de templates y registro de layouts/componentes permitidos.
4. Construir un shell compartido mínimo.
5. Extraer componentes neutrales comunes con inventario.
6. Implementar selección y preferencias de Owner.
7. Implementar preview/confirm/cancel.
8. Incorporar tokens/modos Light/Dark.
9. Conectar configuración declarativa de header/sidebar.
10. Conectar configuración de páginas y normalización de campos/columnas.
11. Añadir pruebas de regresión de cambios de template sin cambios funcionales.
12. Añadir una segunda template para demostrar que el contrato realmente permite cambiar la presentación sin duplicar páginas.

No crear varias templates antes de que el shell, el registro y la primera página estén correctamente desacoplados.

## 18. Criterios de aceptación

- Cambiar template no altera rutas, APIs, permisos, datos ni validaciones.
- Public y dashboard, si ambos existen, mantienen selecciones y modos independientes.
- Solo se seleccionan templates registradas y disponibles para el target.
- Un manifest inválido, ID duplicado o layout desconocido se rechaza.
- Preview puede confirmarse o cancelarse sin dejar estado visual inconsistente.
- La selección no se pierde al recargar y no se filtra entre usuarios/ámbitos.
- La configuración parcial de página no pierde campos activos: se normaliza con defaults.
- Campos ocultos siguen en el modelo y no eluden permisos.
- Los elementos del header/sidebar proceden de un registro allowlist.
- La segunda template cambia composición visual sin duplicar componentes funcionales.
- Las páginas y módulos conservan la misma lógica con cualquier template.
- Light/Dark no filtran tokens a otra superficie.
- Los componentes comunes conservan accesibilidad, IDs y contratos.
- Tests de componente, integración y E2E cubren selección, preview, persistencia, responsive y permisos.

## 19. Pruebas y brechas de trazabilidad observadas

En Bee Cuore existen mecanismos automatizados relacionados con templates:
- `apps/web/e2e/templates.spec.ts`: prepara preferencias y APIs simuladas; comprueba targets public/dashboard, modos, atributos activos, tokens calculados, pantallas del dashboard, navegación sin recarga al cambiar modo y capturas visuales.
- `apps/web/scripts/check-template-tokens.mjs`: valida el contrato de tokens, tokens no declarados, identidad/target/modos del manifest, bloques por modo, duplicados y cobertura de tokens; puede generar o bloquear por contraste.
- `apps/web/package.json`: declara `check:template-tokens`, `audit:styles`, `lint:styles`, `test:e2e` y build de producción.

**Brecha importante detectada:** el E2E consultado enumera Aurora/Editorial/Studio y Midnight/Paper/Glass como templates de prueba, mientras que `packages/index.ts` en la misma rama declara Aura/Aura Unstyled/Obsidian y Public Basic/Public Minimal como catálogo seleccionable actual, dejando los anteriores en `LEGACY_TEMPLATE_MANIFESTS`. El E2E puede seguir comprobando compatibilidad visual legacy, pero no demuestra por sí solo la cobertura del catálogo nativo actualmente seleccionable. Lite debe evitar esta deriva: el catálogo de pruebas debe derivarse del registro o comprobar explícitamente tanto catálogo actual como compatibilidad legacy.

La existencia de estos tests y scripts no demuestra que se hayan ejecutado en esta auditoría. Tampoco se verificó CI ni build.

## 20. Evidencia inspeccionada en Bee Cuore

Repositorio: `alexandre-aparicio/bee-cuore`, rama `agente-dos`.

| Archivo | Blob SHA | Evidencia |
|---|---|---|
| `apps/web/src/app/templates/template-engine.service.ts` | `debb06b25bab60066c125cf94991297f8a5941cb` | Registro, selección, preview, instalación declarativa, persistencia, sesión, target y sincronización de apariencia. |
| `apps/web/e2e/templates.spec.ts` | `3889512971ddde1481834a227ecf55d888b21b65` | Cobertura E2E declarada para targets, modos, tokens, pantallas y cambio de apariencia. |
| `apps/web/scripts/check-template-tokens.mjs` | `0a2700e2863b3e2126721c22a3c684653d38f41b` | Validación estática del contrato semántico y contraste. |
| `apps/web/package.json` | `c6a1698425d7a17b16c8f5e78e6de063a0047e6f` | Scripts disponibles de checks, auditoría de estilos, E2E y build.
| `apps/web/src/app/templates/template.types.ts` | `fdadda79ac0df0ad9d99f4457570d65bf8da8f7b ` | Tipos de manifest, target, modo y page metadata. |
| `apps/web/src/app/templates/packages/index.ts` | `5e178bebdd916d2bea92c46ab8da7241e606e970` | Catálogo seleccionable, legacy, configs por template. |
| `apps/web/src/app/templates/packages/aura/manifest.ts` | `dad64acd1e29fd6f6c7de162dbf14b009d351ab8` | Manifest Aura y metadatos de páginas. |
| `apps/web/src/app/templates/packages/aura/new-page.config.ts` | `1f5ad5fccffffae2387be58a3c586939fc6bf56d` | Configuración declarativa de páginas y presentación de módulos. |
| `apps/web/src/app/templates/packages/obsidian/new-page.config.ts` | `9e959e9cfe9816e13dd80aed5782b1ae57808b6a` | Variantes de composición para las mismas páginas. |
| `apps/web/src/app/templates/engine/new-page-config.types.ts` | `4f7e91665e24246079b667952190773957b6f9ba` | Tipos/defaults de configuración de páginas y formularios. |
| `apps/web/src/app/templates/engine/COMPONENTS_ELEMENTS.md` | `49857afa9172ab48a0601d586b6a995594e7bb38` | Inventario y límites de componentes reutilizables. |
| `apps/web/src/app/surfaces/template-surface.component.ts` | `ac19c8e53b97a8356ef9fb2b367c9164b933a4d7` | Resolución de superficie por target y componentId. |
| `apps/web/src/app/surfaces/native-template-layout-surface.component.ts` | `0fb72d5808f74312144716431dc347ed0e583136` | Composición del layout nativo y runtime de páginas. |
| `apps/web/src/app/pages/settings-general/appearance/settings-general-appearance.component.ts` | `e160ec1d98372539fc0bb30ea3a8b16282443ad5` | UI de galería/selección y modo en ajustes. |
| `apps/web/src/app/templates/README.md` | `6225591a54c6dda60ff1aec9431de2a51737dc50` | Arquitectura de paquetes, tokens y superficies. |
| `docs/template-authoring.md` | `6d5cc2fd5400f12f9e34f62805252285b8687b2e` | Reglas para crear paquetes y ownership. |
| `docs/template-appearance.md` | `7527a2826b2be6ef107fbd5d694d065e6fee3012` | Modos y alcance de preferencias. |
| `docs/template-business-model.md` | `80109981d4e4c97ec02846dde6b654860b32b9e3` | Límites actuales y trabajo futuro. |

Los SHA indicados corresponden a los blobs leídos en esta auditoría.

No se ejecutaron tests ni CI en Bee Cuore ni Lite durante esta documentación. La auditoría confirma código y contratos leídos, no su estado de ejecución ni aceptación en producción.
