# Fase 1 — adopción del contrato de CSS personalizado y Template Runtime

- Rama: `main`.
- Autoridad normativa: [Bee Cuore V2 — fase 1, paridad del CSS personalizado con V1](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/lite-cuore-parity/phase-1-template-css-runtime-parity.md).
- Alcance de este documento: adopción Lite del contrato compartido; no declara un runtime Lite implementado.

## 1. Decisión arquitectónica

Bee Cuore Lite utiliza exactamente el mismo Template Runtime, los mismos contratos de paquete y el mismo mecanismo de carga CSS que Bee Cuore V2. No se crea un segundo loader, otro registro de templates, una nomenclatura propia ni hojas CSS duplicadas por edición.

La diferencia Lite se expresa mediante Edition Profile, capabilities, entitlements y topología de instalación. No modifica los contratos de componentes, manifests, estilos ni ciclo de vida del runtime.

## 2. Contrato de paquete

Cada template package declara explícitamente su hoja CSS mediante el campo `stylesheet` del contrato compartido `BeeTemplatePackage`. Los paquetes de referencia son Aura, Aura Unstyled y Obsidian, con sus respectivos assets independientes.

La hoja del paquete activo es la única fuente de verdad para sus tokens visuales. El runtime no debe duplicar tokens con `element.style.setProperty` ni con estilos inline que impidan overrides CSS.

Los assets se publican bajo `assets/templates/<template-id>/`. El runtime carga una única hoja para la superficie dashboard, con una URL versionada por `manifest.version`; sustituye la hoja al cambiar de paquete y la retira al abandonar dashboard. Cualquier cambio de CSS requiere incrementar la versión del manifest para invalidar caché.

## 3. Aislamiento y composición

- Los renderers `bee-ui-*` son neutrales y compartidos por ambas ediciones.
- Los controles `bee-ui-text-input`, `bee-ui-textarea`, `bee-ui-select` y `bee-ui-checkbox` exponen `id`, `describedBy` e `invalid`; el wrapper de campo genera IDs para hint/error y la página consumidora asocia esos IDs explícitamente mediante `aria-describedby` y `aria-invalid`. No debe asumirse que la proyección `ng-content` conecta el wrapper y el control automáticamente.
- Los templates aportan skin, tokens, assets y composición; no alteran lógica, autorización ni estructura de negocio.
- Aura Unstyled no importa ni hereda las reglas específicas de Aura.
- Aura conserva las reglas personalizadas migradas desde V1, adaptadas a selectores `bee-ui-*` y aisladas bajo su scope, incluidos los overrides de contraste de la tabla para el modo oscuro. La versión normativa actual del paquete Aura en V2 es `1.0.4`; Lite debe consumir esa misma versión, no la referencia histórica `1.0.2`. V2 incorpora ahora `BeeUiAppearanceService`, conectado al Template Runtime, que sincroniza los atributos dashboard de modo y paquete siguiendo el contrato V1. Tailwind `dark:` responde al modo seleccionado mediante `@custom-variant`. Aura/Aura Unstyled incluyen paleta oscura y Obsidian paleta clara. Versiones actuales: Aura `1.0.5`, Aura Unstyled `1.0.1`, Obsidian `1.0.1`. La última auditoría también corrigió los selectores de tabla oscura: la clase de paquete vive en `html` y el atributo de modo en `body`, por lo que las reglas ahora respetan esa jerarquía DOM. La persistencia por paquete requiere conectar el scope de Tenant desde la sesión autenticada. La última auditoría de renderers también ajustó `bee-ui-badge` a `rounded-md` y corrigió los anuncios accesibles de `bee-ui-notice` (`status` polite / `alert` assertive); Lite debe consumir esas correcciones del Core compartido.
- Tailwind/PostCSS conserva el baseline V1: Tailwind CSS y `@tailwindcss/postcss` 4.3.5, prefijo `tw:`, capas `theme, base, utilities`, sin Preflight.
- Lite no puede introducir estilos globales que contaminen otras superficies o templates.

## 4. Responsabilidades Lite

Cuando se incorpore el runtime compartido en el repositorio de software Lite correcto, la integración deberá:

1. Consumir los mismos contratos y versiones compatibles de Template Runtime y Bee UI.
2. Registrar los mismos paquetes soportados, sujetos únicamente a capabilities/entitlements.
3. Servir los CSS como assets separados y aplicar el mismo ciclo de vida y cache-busting.
4. Mantener el aislamiento de cada instalación Lite; no compartir estado, cachés privadas, configuración ni datos entre instalaciones.
5. Conservar el Tenant único por instalación y no confundir Tenant con localizaciones ni con el scope público de plataforma.
6. No bifurcar componentes ni hojas CSS para simular diferencias de edición.

La ausencia de un runtime ejecutable en este repositorio documental no autoriza a crear una implementación alternativa. La adopción de código requiere identificar primero el repositorio, rama y commit que contienen el runtime Lite real.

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
- [ ] Conectar el scope de Tenant de la sesión autenticada con `setTenantScope()`; no se debe persistir el modo dashboard en un scope global compartido.
- [ ] Identificar repositorio, rama y commit del runtime ejecutable Lite. La auditoría de las 11 ramas de este repositorio no encontró fuentes ejecutables; véase [auditoría de descubrimiento](./runtime-repository-discovery-audit.md).
- [ ] Incorporar el runtime y los mismos contratos/paquetes en Lite, sin fork.
- [ ] Build autorizado y ejecución de `npm run check:tailwind` sobre el CSS generado.
- [ ] Verificación HTTP/navegador en instalación Lite: carga, cambio, retirada, aislamiento y actualización de caché.
- [ ] Auditoría visual, accesibilidad y responsive en los tres paquetes.
- [ ] Verificar el cambio claro/oscuro y la persistencia aislada por Tenant en navegador.
- [ ] Evidencia de despliegue y operación Lite.

## 6. Estado

**Adopción documental de Fase 1: completada. Implementación y conformidad runtime Lite: bloqueadas por la ausencia de fuentes ejecutables identificadas en este repositorio.**

La evidencia estática de V2 no se hereda como evidencia de ejecución Lite. No se han ejecutado builds, tests, GitHub Actions, workflows, migraciones ni despliegues. Esas comprobaciones requieren autorización expresa.


## 7. Corrección de paridad V1 incorporada en Core V2

La inspección de los manifests V1 confirmó `defaultMode: "light"` en Aura, Aura Unstyled y Obsidian. La primera versión de V2 había introducido oscuro como fallback global y no transportaba el default del paquete. V2 ya corrige este desvío mediante `defaultMode` en el contrato, validación en el runtime y declaración explícita de modo claro en los tres paquetes. Las versiones actuales son Aura `1.0.6`, Aura Unstyled `1.0.2` y Obsidian `1.0.2`.

Lite adopta el mismo contrato compartido; no debe implementar su propio default ni un owner alternativo. La evidencia es estática en V2. La conexión del scope autenticado, persistencia y comprobación visual siguen pendientes.


## 8. Paridad de metadatos backend/frontend

V2 ha alineado también los manifests publicados por el Core con los paquetes frontend: version y `defaultMode` coinciden para Aura (`1.0.6`, light), Aura Unstyled (`1.0.2`, light) y Obsidian (`1.0.2`, light). El contrato backend valida el modo por defecto. Lite debe consumir este mismo descriptor; no debe mantener versiones ni defaults independientes. La evidencia es inspección estática, no prueba de endpoint en ejecución.
