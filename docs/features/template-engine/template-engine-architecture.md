# Motor de templates — arquitectura de Bee Cuore Lite

## Estado y alcance

- **Rama:** `main` (especificación consolidada).
- **Referencia histórica auditada:** `alexandre-aparicio/bee-cuore`, rama `agente-dos` (V1, solo lectura).
- **Autoridad compartida:** motor nuevo de templates definido en Bee Cuore V2.
- **Estado en Lite:** especificación documental; no implica implementación.
- **Alcance:** composición de las superficies, selección de templates, configuración declarativa de páginas, componentes compartidos, apariencia y persistencia.

Este documento toma como referencia exclusivamente el motor nuevo de templates de Bee Cuore. Las decisiones de adaptación a Lite se identifican expresamente y no se consideran implementación existente.

## 1. Principio fundamental

Una template define la presentación de la aplicación. No es propietaria de la lógica funcional.

Puede configurar:
- composición del layout;
- elementos y grupos del header y sidebar;
- orden, visibilidad y distribución de secciones;
- presentación de campos, tablas, catálogos y acciones;
- variantes visuales autorizadas;
- tokens semánticos y modo de apariencia;
- slots de composición definidos por el motor.

No puede definir:
- identidad, sesión ni autorización;
- acceso a datos o reglas de negocio;
- APIs, persistencia, validaciones de dominio o lifecycle;
- operaciones de negocio arbitrarias;
- permisos mediante la mera visibilidad de controles.

**Ownership:** la feature conserva datos, acciones, validaciones, APIs y permisos; el motor proporciona shell y componentes neutrales; la template declara cómo presentar esos elementos.

## 2. Arquitectura por capas

| Capa | Responsabilidad |
|---|---|
| Host / aplicación | Sesión, navegación funcional, identidad y contexto |
| Template Engine | Registro, selección, preferencias, resolución de configuración y activación |
| Template Package | Manifiesto, identidad visual y configuración permitida |
| Shared UI Engine | Componentes neutrales y contratos de composición |
| Feature / Page | Datos, API, estado, acciones, validación, autorización y traducciones |
| Appearance system | Tokens, modo y sincronización de apariencia |

La template no reemplaza páginas ni duplica funcionalidades. Una misma feature debe funcionar con cualquier template compatible.

## 3. Superficies independientes

El motor nuevo de Bee Cuore trabaja con dos targets:

| Target | Función | Ámbito de preferencia |
|---|---|---|
| `public` | Sitio/renderizador público | Hostname |
| `dashboard` | Workspace privado | Tenant activo y contexto organizativo; localización activa solo si la página/dominio lo requiere |

Cada superficie mantiene su template y modo de apariencia. Cambiar una no debe alterar la otra.

Defaults observados en la referencia histórica V1:
- selección general: public `public-basic`, dashboard `obsidian`;
- sesión de tenant: public `public-minimal`, dashboard `aura-unstyled`.

Son valores de Bee Cuore, no defaults decididos para Lite. Lite debe confirmar si necesita ambos targets desde v1.

## 4. Manifiesto y registro

El contrato observado en `template.types.ts` incluye:

| Campo | Función |
|---|---|
| `id` | Identificador estable |
| `name` | Nombre visible |
| `version` | Versión del paquete |
| `target` | `public` o `dashboard` |
| `description` | Descripción |
| `previewUrl` | Vista previa opcional |
| `builtIn` | Template incluida en el producto |
| `layout` | Clave de layout |
| `componentId` | Componente de superficie registrado |
| `slots` | Slots declarados |
| `pageComponents` | Primitives de página soportados |
| `pages` | Metadatos de páginas |
| `appearanceModes` | Modos admitidos |
| `defaultMode` | Modo inicial |

El registro del motor valida identidad, versión, target y colisiones. Para Lite, el contrato deberá estar versionado y validarse mediante schema: IDs únicos, campos críticos, compatibilidad, referencias a layouts y assets permitidos.

En Bee Cuore, `packages/index.ts` centraliza los manifests y las configuraciones de header, sidebar y páginas. El catálogo seleccionable actual contiene:
- Public: `public-basic`, `public-minimal`.
- Dashboard: `aura`, `aura-unstyled`, `obsidian`.

La lista describe el código de la rama auditada y no determina el catálogo inicial de Lite.

## 5. Composición nativa y configuración declarativa

El motor nuevo prioriza layouts nativos compartidos. Aura, Aura Unstyled y Obsidian utilizan la composición nativa y expresan sus diferencias mediante configuración registrada:

- `manifest.ts`: identidad, target, slots, componentes y metadatos de páginas.
- `header.config.ts`: composición del header, grupos, elementos y slots.
- `sidebar.config.ts`: navegación y variantes permitidas.
- `new-page.config.ts`: configuración de presentación por página.
- `BeeNativeTemplateLayoutComponent`: composición de header, sidebar, outlet y runtime de página.

**Criterio para Lite:** compartir el shell y configurar sus variaciones. No crear un layout completo diferente por template cuando el contrato declarativo resuelva la diferencia.

## 6. Header, sidebar y slots

El motor registra los elementos disponibles. La template puede seleccionarlos, agruparlos y ordenarlos en slots autorizados.

Reglas:
- IDs de elementos estables y registrados.
- Configuración tipada y validada.
- No se permite HTML, componentes ni clases Angular arbitrarias desde un manifest.
- La template no registra operaciones de negocio ni concede permisos.
- Un elemento desconocido se rechaza o ignora según una política explícita.
- La visibilidad de un elemento no sustituye la autorización del backend.

## 7. Configuración declarativa de páginas

El contrato `BeeNewPageConfig` permite cambiar la presentación sin duplicar la página funcional. La configuración observada contempla:

- orden y visibilidad de secciones;
- layouts stack, split y grid;
- número de columnas;
- orden y visibilidad de campos;
- filas de formularios con columnas y campos ordenados;
- columnas y orden de tablas;
- presentación de catálogos;
- acciones, paginación y empty states.

Aura y Obsidian configuran de forma distinta páginas compartidas como Identification, Localization, Mail, Marketplace, Roles, Dashboard Home, AI Usage, Messages, Profile y Settings. La lógica y el modelo de cada página permanecen fuera de la template.

### 7.1 Normalización y protección de datos

El motor normaliza las configuraciones:
- elimina IDs desconocidos, campos ocultos y duplicados;
- incorpora campos activos omitidos a una fila de respaldo;
- limita el número de columnas a valores soportados;
- mantiene intactos el modelo y los datos de la feature.

Ocultar un campo no lo elimina del modelo ni modifica permisos. La página conserva validación, guardado y accesibilidad.

### 7.2 Presentación de módulos

La resolución de presentación de un módulo combina la configuración de la template con el contexto de la feature: acciones, catálogo, paginación y empty state. No transfiere ownership ni autorización al motor de templates.

## 8. Componentes compartidos

Bee Cuore mantiene un inventario en `engine/COMPONENTS_ELEMENTS.md`. Entre los componentes observados:

- `BeePageIdentityComponent`: identidad de página.
- `BeePanelComponent`: superficie/panel neutral.
- `BeeFormLayoutComponent`: distribución de campos.
- `BeeFormFieldComponent`, `BeeTextInputComponent`, `BeeTextareaComponent`: controles de formulario.
- `BeeCatalogComponent`, `BeeCatalogCardComponent`, `BeeCatalogTableComponent`: composición de catálogo.

Antes de crear un componente en Lite:
1. consultar el inventario;
2. clasificarlo como estructura, primitive o comportamiento de dominio;
3. reutilizar el componente existente si su contrato encaja;
4. ampliar el contrato común solo cuando el patrón sea transversal;
5. mantener datos y operaciones dentro de la feature;
6. actualizar inventario, guía y pruebas.

No convertir un componente especializado en un contenedor universal.

## 9. Apariencia y modos

El motor nuevo utiliza un sistema de apariencia basado en tokens semánticos y modos. El manifest declara los modos admitidos y el modo inicial. El runtime sincroniza la template y el modo activos con los atributos del documento.

En la referencia se observan:
- `html[data-bee-active-template]`;
- `html[data-bee-active-mode]`;
- metadatos de superficie para public/dashboard;
- sincronización del host de template.

El cambio de modo no debe requerir recarga y no debe filtrar estilos entre superficies.

Lite deberá definir su propio contrato de tokens, criterios de contraste y baseline CSS. La guía de la rama auditada utiliza Tailwind con prefijo `tw:` en componentes nativos; no se adopta automáticamente como decisión de stack para Lite.

## 10. Selección, preview y persistencia

El servicio `BeeTemplateEngine` centraliza registro, selección, template activa, preview, confirmación/cancelación, preferencias y modo.

### 10.1 Preview transaccional

Comportamiento observado:
1. comprobar autorización;
2. guardar snapshot de la selección confirmada;
3. aplicar temporalmente la template elegida;
4. permitir confirmar o cancelar;
5. al confirmar, persistir en servidor antes de descartar el snapshot;
6. al cancelar, restaurar la selección anterior.

Si falla la persistencia, el sistema no debe presentar el cambio como confirmado.

### 10.2 Preferencias y ámbitos

En Bee Cuore, las preferencias se recuperan mediante endpoints específicos para preferencias autenticadas y superficie pública. El estado local funciona como fallback; los cambios de sesión/organización invalidan respuestas y streams anteriores. La referencia también contempla actualizaciones remotas mediante EventSource.

Lite debe utilizar el mismo contrato de preferencias/configuración del host que V2. La selección de localización, cuando exista, no cambia TenantContext ni autoriza datos; para preferencias sin necesidad de push basta persistencia y actualización normal de estado.

## 11. Permisos

La gestión de templates debe estar protegida en backend.

Propuesta Lite:
- Owner puede administrar y seleccionar templates.
- Admin solo si se le concede expresamente.
- Member y Guest no administran la apariencia global.
- Preview y confirmación aplican la misma autorización.
- La selección visual nunca altera privilegios ni acceso a datos.

## 12. Diferencia entre template y módulo

| Template | Módulo de negocio |
|---|---|
| Cambia presentación | Añade funcionalidad |
| Declara layout, tokens, slots y configuración | Declara APIs, capacidades, permisos, dependencias y lifecycle |
| No posee datos de negocio | Puede poseer datos en su ámbito autorizado |
| No define autorización | La autorización se comprueba en backend |
| Se integra en el shell compartido | Se integra como funcionalidad del producto |

El motor de templates no debe acoplarse al instalador ZIP ni al lifecycle de módulos.

## 13. Adaptación propuesta para Lite

### Conservar
1. Manifiesto tipado y registro explícito.
2. Layout compartido y configuración declarativa.
3. Configuración de header, sidebar y páginas.
4. Componentes compartidos neutrales.
5. Separación estricta entre presentación y dominio.
6. Preview con confirmación/cancelación.
7. Tokens semánticos y modos de apariencia.
8. Registro allowlist de layouts y componentes.

### Simplificar
- Un Tenant por instalación y varias localizaciones: no incorporar Control Plane ni selector multi-tenant a Lite; la localización es un scope adicional, no una frontera de seguridad.
- Roles Lite: Owner, Admin, Member y Guest.
- Catálogo inicial pequeño.
- Sin instalación de templates externas en v1.
- Sin CMS, editor visual libre ni Marketplace de templates.
- Sin SSE si no existe una necesidad concreta.
- Sin duplicar layouts completos cuando baste la configuración declarativa.

### Decisiones v1 pendientes
1. ¿Lite tendrá target public desde v1 o solo dashboard?
2. ¿Cuáles serán las primeras templates y cuál será la predeterminada?
3. ¿Owner será el único rol que puede cambiar la template o también Admin?
4. ¿Dónde se guardarán las preferencias y cuál será el fallback?
5. ¿Light/Dark estará disponible desde v1?
6. ¿Qué partes del shell serán configurables?
7. ¿Qué opciones de configuración de página entran en v1?
8. ¿Qué baseline CSS adoptará Lite?

## 14. Secuencia de construcción

1. Inventariar superficies y páginas reales de Lite.
2. Definir manifest y schema de configuración v1.
3. Crear registro de templates y layouts permitidos.
4. Construir shell compartido.
5. Extraer componentes neutrales con inventario.
6. Implementar selección y preferencias de Owner.
7. Implementar preview/confirm/cancel.
8. Incorporar tokens y modos.
9. Conectar configuración de header/sidebar.
10. Conectar configuración de páginas y normalización.
11. Añadir pruebas de regresión.
12. Añadir una segunda template para demostrar que la presentación cambia sin duplicar páginas.

## 15. Criterios de aceptación

- Cambiar template no altera rutas, APIs, permisos, datos ni validaciones.
- Las superficies mantienen selecciones y modos independientes.
- Solo se seleccionan templates registradas y disponibles para el target.
- Un manifest inválido, ID duplicado o layout desconocido se rechaza.
- Preview puede confirmarse o cancelarse sin estado visual inconsistente.
- La selección persiste y no se filtra entre ámbitos.
- La configuración parcial no pierde campos activos.
- Los elementos de header/sidebar proceden de un registro autorizado.
- Una segunda template cambia la composición sin duplicar componentes funcionales.
- Las páginas conservan la misma lógica con cualquier template.
- Light/Dark no filtra tokens a otra superficie.
- Componentes compartidos conservan accesibilidad e IDs estables.
- Las pruebas cubren selección, preview, persistencia, responsive y permisos.

## 16. Pruebas y trazabilidad de la referencia

En Bee Cuore se identificaron:
- `apps/web/e2e/templates.spec.ts`: pruebas E2E relacionadas con targets, modos, tokens, pantallas y cambio de apariencia.
- `apps/web/scripts/check-template-tokens.mjs`: validación estática del contrato de tokens, manifests y contraste.
- `apps/web/package.json`: scripts de checks, auditoría de estilos, E2E y build.

La existencia de estos scripts no demuestra que se hayan ejecutado durante esta auditoría. No se verificó CI ni build.

## 17. Evidencia inspeccionada

Repositorio `alexandre-aparicio/bee-cuore`, rama `agente-dos`:

| Archivo | Blob SHA |
|---|---|
| `apps/web/src/app/templates/template-engine.service.ts` | `debb06b25bab60066c125cf94991297f8a5941cb` |
| `apps/web/src/app/templates/template.types.ts` | `fdadda79ac0df0ad9d99f4457570d65bf8da8f7b` |
| `apps/web/src/app/templates/packages/index.ts` | `5e178bebdd916d2bea92c46ab8da7241e606e970` |
| `apps/web/src/app/templates/packages/aura/manifest.ts` | `dad64acd1e29fd6f6c7de162dbf14b009d351ab8` |
| `apps/web/src/app/templates/packages/aura/new-page.config.ts` | `1f5ad5fccffffae2387be58a3c586939fc6bf56d` |
| `apps/web/src/app/templates/packages/obsidian/new-page.config.ts` | `9e959e9cfe9816e13dd80aed5782b1ae57808b6a` |
| `apps/web/src/app/templates/engine/new-page-config.types.ts` | `4f7e91665e24246079b667952190773957b6f9ba` |
| `apps/web/src/app/templates/engine/COMPONENTS_ELEMENTS.md` | `49857afa9172ab48a0601d586b6a995594e7bb38` |
| `apps/web/src/app/surfaces/template-surface.component.ts` | `ac19c8e53b97a8356ef9fb2b367c9164b933a4d7` |
| `apps/web/src/app/surfaces/native-template-layout-surface.component.ts` | `0fb72d5808f74312144716431dc347ed0e583136` |
| `apps/web/src/app/pages/settings-general/appearance/settings-general-appearance.component.ts` | `e160ec1d98372539fc0bb30ea3a8b16282443ad5` |
| `apps/web/src/app/templates/README.md` | `6225591a54c6dda60ff1aec9431de2a51737dc50` |
| `docs/template-authoring.md` | `6d5cc2fd5400f12f9e34f62805252285b8687b2e` |
| `docs/template-appearance.md` | `7527a2826b2be6ef107fbd5d694d065e6fee3012` |
| `docs/template-business-model.md` | `80109981d4e4c97ec02846dde6b654860b32b9e3` |

Los SHA identifican los blobs leídos en la auditoría. No se ejecutaron tests ni CI en Bee Cuore ni Lite durante esta documentación.

## Alineación normativa con el motor nuevo de Bee Cuore V2

Lite implementa su propio backend de Template Runtime en el repositorio independiente bee-cuore-lite; se alinea conceptualmente y por contratos con Bee Cuore V2, pero no comparte core ni código. El frontend, renderer visual, loader CSS, selección persistente y lifecycle completo aún no están implementados en Lite. Esta especificación define la dirección de compatibilidad, no afirma paridad ejecutable.

- [Alineación arquitectónica V2](../../01-architecture/v2-architecture-alignment.md).
- [Ecosistema universal de módulos](../../01-architecture/module-ecosystem.md).
- [V2 — contratos de módulos y contexto de ejecución](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/execution-context-and-universal-security-enforcement.md).

Reglas de aislamiento:
1. Template y componentes de presentación nunca eligen ni alteran TenantUserContext.
2. Una localización activa es estado de navegación/contexto de negocio, no una credencial ni una frontera de seguridad.
3. El host valida que la localización pertenece al Tenant único antes de presentar datos/acciones scoped.
4. Ocultar una ruta, campo, acción o módulo en una template no sustituye permisos, ACL ni autorización backend.
5. El motor de templates consume APIs/SDK y capacidades del host; no accede a Query Runtime ni MCP directamente desde la capa visual.
6. Lite no incluye Platform Admin, Super Organization ni layouts de Control Plane.

**Estado al 16-12-2026:** alineación documental con V2; backend Lite parcialmente implementado en src/template-runtime/ (registry, manifests, catálogo, validador y rutas HTTP). No hay frontend/renderer/CSS runtime ni lifecycle persistente; la conformidad visual y la paridad runtime no están acreditadas.
