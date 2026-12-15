# Fase 1 — adopción de auditoría de accesibilidad Bee UI

- Fecha: 15-12-2026.
- Autoridad de implementación: `alexandre-aparicio/bee-cuore`, rama `v2`.
- Alcance: revisión estática de los contratos de formularios compartidos y registro de los criterios de adopción Lite.
- Estado: adopción documental; no hay runtime Lite ejecutable identificado.

## 1. Contrato verificado en V2

El renderer `bee-ui-form-field` expone `label`, `forId`, `hint`, `error` y `required`. Genera los identificadores `<forId>-hint` y `<forId>-error`, y calcula `describedBy` con los IDs que correspondan a los mensajes presentes.

Los renderers `bee-ui-text-input`, `bee-ui-textarea` y `bee-ui-select` aceptan `describedBy` e `invalid`, reflejándolos en `aria-describedby` y `aria-invalid`. La asociación no es automática a través de `ng-content`: cada página debe pasar explícitamente las propiedades del wrapper al control. La página de referencia conecta el hint del textarea.

## 2. Gap identificado: checkbox

El renderer actual `bee-ui-checkbox` solo expone `checked`, `disabled` y el evento `checkedChange`. Su input nativo no expone actualmente un `id` público, `aria-describedby` ni `aria-invalid`.

Por tanto, el catálogo común aún no permite que un `bee-ui-form-field` etiquete y describa de manera uniforme un checkbox mediante el mismo contrato. No se debe declarar que la accesibilidad de todos los controles de formulario está cerrada.

## 3. Criterios para cerrar el gap en el Core compartido

La próxima modificación normativa del renderer checkbox debe:

1. Añadir un identificador público opcional y aplicarlo al input nativo.
2. Añadir `describedBy` e `invalid` con el mismo significado y serialización ARIA que text input, textarea y select.
3. Mantener el label clicable y la asociación accesible sin romper el contenido proyectado.
4. Actualizar el prop schema/allowlist del componente, el contrato de catálogo y cualquier manifest/consumer que dependa de la firma.
5. Revisar la asociación explícita en las páginas reales que envuelvan checkbox con `bee-ui-form-field`.

La implementación debe hacerse una sola vez en el Core compartido de Bee Cuore V2 y ser consumida por Lite; no crear un renderer alternativo en este repositorio.

## 4. Estado de aceptación Lite

- [x] Adoptar el contrato explícito `describedBy`/`invalid` de text input, textarea y select.
- [x] Adoptar la regla de wiring explícito desde cada página consumidora.
- [x] Registrar el gap actual del checkbox.
- [ ] Cerrar el contrato checkbox en el Core compartido.
- [ ] Incorporar/consumir el Core compartido en un runtime Lite identificado.
- [ ] Auditar cada formulario real y su asociación de hints/errores.
- [ ] Validación de teclado y lector de pantalla en navegador, con autorización.

No se ejecutaron tests, builds, Actions, workflows ni despliegues.
