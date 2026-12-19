# Fase 1 — adopción de auditoría de accesibilidad Bee UI


> **Seguimiento obligatorio:** el estado operativo y el orden de trabajo de Fase 1 se rigen por el [TODO maestro de Fase 1](./lite-cuore-parity/phase-1-master-checklist.md). Consulta también la [auditoría estática de paridad](./lite-cuore-parity/phase-1-static-parity-audit.md) y el [registro de diferencias aprobadas](./lite-cuore-parity/phase-1-approved-edition-differences.md).

- Fecha: 15-12-2026.
- Autoridad de implementación: `alexandre-aparicio/bee-cuore`, rama `v2`.
- Alcance: revisión estática de los contratos de formularios compartidos y registro de los criterios de adopción Lite.
- Estado actualizado (18-12-2026): Lite dispone de renderer SSR/HTML recursivo independiente, 41 renderers, slots y bridge de eventos; QUA-05–QUA-11 están implementados estáticamente. Las afirmaciones históricas de bloqueo que siguen en este documento se consideran resueltas por la implementación posterior y el TODO maestro.

## 1. Contrato verificado en V2

El renderer `bee-ui-form-field` expone `label`, `forId`, `hint`, `error` y `required`. Genera los identificadores `<forId>-hint` y `<forId>-error`, y calcula `describedBy` con los IDs que correspondan a los mensajes presentes.

Los renderers `bee-ui-text-input`, `bee-ui-textarea`, `bee-ui-select` y `bee-ui-checkbox` aceptan `describedBy` e `invalid`, reflejándolos en `aria-describedby` y `aria-invalid`; el allowlist de composición admite esas propiedades en los cuatro controles. Checkbox también expone `id`, compatible con `forId`. La asociación no es automática a través de `ng-content`: cada página debe pasar explícitamente las propiedades del wrapper al control. La página de referencia conecta el hint del textarea y el del checkbox.

## 2. Resolución estática del gap checkbox en Core

La rama normativa V2 ya incorpora en `bee-ui-checkbox`:
- `id` opcional aplicado al input nativo.
- `describedBy` e `invalid` con los mismos atributos ARIA que los otros controles.
- Conservación del label clicable y del contenido proyectado.
- Allowlist backend actualizada para `id`, `describedBy` e `invalid`.
- Página de referencia conectada a `bee-ui-form-field.describedBy` y `forId`.

La modificación es evidencia de código fuente en V2, no de compilación ni comportamiento validado en navegador. Lite adopta este contrato compartido; no debe crear otro renderer. La revisión de calidad común también fija `bee-ui-badge` en `rounded-md` según la guía visual y hace que `bee-ui-notice` use `aria-live=polite` para `status` y `aria-live=assertive` para `alert`.

## 3. Criterios pendientes

1. Confirmar el contrato en build Angular y en validación backend.
2. Revisar la asociación explícita en los formularios reales de producto.
3. Verificar teclado, lector de pantalla, estados inválidos y hint/error en navegador.
4. Incorporar/consumir el Core compartido en un runtime Lite identificado.

## 4. Estado de aceptación Lite

- [x] Adoptar el contrato explícito `describedBy`/`invalid` de text input, textarea y select.
- [x] Adoptar la regla de wiring explícito desde cada página consumidora.
- [x] Registrar el gap inicial del checkbox.
- [x] Incorporar el contrato checkbox en el Core compartido V2 y su allowlist.
- [x] Conectar hint/id en la página de referencia V2.
- [x] Adoptar el allowlist completo de `describedBy`/`invalid` en los cuatro controles.
- [x] Adoptar los refinamientos comunes de geometría del badge y live region del notice.
- [ ] Incorporar/consumir el Core compartido en un runtime Lite identificado.
- [ ] Auditar cada formulario real y su asociación de hints/errores.
- [ ] Validación de teclado y lector de pantalla en navegador, con autorización.

No se ejecutaron tests, builds, Actions, workflows ni despliegues.


## 5. Resolución del bloqueo histórico de composición dinámica (18-12-2026)

El bloqueo descrito en la auditoría original quedó resuelto estáticamente en ambas implementaciones:

- Cuore V2: outlet Angular recursivo conectado al root, con slots projection/template/part, bindings e intents tipados.
- Lite: renderer SSR recursivo propio con registry de 41 componentes, slots, `pageData`, `componentData` acotado y bridge de eventos allowlisted.
- Los contratos neutrales y el catálogo permanecen alineados; Lite no copia ni importa el Core ni los renderers Angular de Cuore.
- La ejecución de navegador, build, HTTP y fidelidad visual no está verificada; consultar VER-01–VER-09 del TODO maestro.

No se ejecutaron builds, typechecks, tests, Actions, HTTP, navegador ni despliegues.


## 6. Catálogo inicial de páginas y navegación

La adopción Lite de Bee UI utiliza el [catálogo inicial de páginas y navegación](./lite-cuore-parity/application-pages-and-navigation.md). La navegación se registra en la aplicación Lite y se renderiza mediante su renderer SSR independiente; no se toma del manifest de un template. Dashboard, Settings → General e Idiomas se componen con el contrato neutral `bee-ui-page`. La verificación en navegador permanece pendiente.
