# Fase 1 — adopción de auditoría de accesibilidad Bee UI


> **Seguimiento obligatorio:** el estado operativo y el orden de trabajo de Fase 1 se rigen por el [TODO maestro de Fase 1](./lite-cuore-parity/phase-1-master-checklist.md). Antes de continuar, actualizarlo y no marcar como hecho nada que no tenga código y evidencia.

- Fecha: 15-12-2026.
- Autoridad de implementación: `alexandre-aparicio/bee-cuore`, rama `v2`.
- Alcance: revisión estática de los contratos de formularios compartidos y registro de los criterios de adopción Lite.
- Estado: adopción documental; no hay runtime Lite ejecutable identificado.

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


## 5. Bloqueo de adopción: composición dinámica

La auditoría estática más reciente de Bee Cuore V2 ha detectado que el registro de IDs Angular y la validación de manifests no constituyen todavía un renderer de composiciones. La rama normativa no contiene el puente que recorra nodos `ComponentCompositionNode`, cree componentes Angular de forma recursiva y conecte los slots declarados. La página de referencia es una composición estática.

También hay tres tipos de slots que no deben confundirse: proyección Angular (ej. empty-state), templates tipados (form-layout) y partes internas (pagination). Antes de adoptar Lite debe existir un contrato común que declare el modo de cada slot, su binding y su validación, junto con paridad verificable entre catálogo Core, registro Angular y manifests.

**Regla de adopción Lite:** no implementar un renderer alternativo ni copiar componentes. Consumir el renderer compartido una vez que esté implementado y validado en V2. Hasta entonces, la adopción de Fase 1 es documental/parcial y no se puede certificar composición dinámica funcional. No se ejecutaron tests, builds, Actions, workflows ni despliegues.
