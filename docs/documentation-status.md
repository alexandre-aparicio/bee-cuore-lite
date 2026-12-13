# Estado de documentación y criterios de verificación

## 1. Propósito

Este repositorio documenta Bee Cuore Lite desde cero. La documentación debe reflejar con precisión la diferencia entre estrategia, decisiones de producto, diseño técnico e implementación comprobada.

## 2. Etiquetas de estado

En los documentos se utilizarán estos significados:

- **Decisión de producto:** definición acordada sobre el comportamiento o posicionamiento esperado.
- **Principio arquitectónico:** regla que debe guiar el diseño técnico.
- **Propuesta:** enfoque recomendado que aún puede cambiar.
- **Pendiente:** tema que necesita análisis o decisión.
- **Implementado y verificado:** existe en el código Lite y se ha comprobado mediante una revisión o prueba identificable.
- **Implementado en Bee Cuore:** existe en el repositorio comercial, pero no se debe asumir que existe en Lite.
- **No implementado:** se ha comprobado que la capacidad todavía no está disponible.

No se utilizará «implementado» basándose únicamente en una hoja de ruta, una conversación o una intención de diseño.

## 3. Fuentes de referencia

- Repositorio Lite: https://github.com/alexandre-aparicio/bee-cuore-lite
- Repositorio comercial: https://github.com/alexandre-aparicio/bee-cuore

Bee Cuore es una fuente para auditar contratos y capacidades existentes. Cada elemento heredado debe contrastarse con el código actual y evaluarse frente al alcance de Lite.

## 4. Áreas que deben auditarse

1. Modelo de tenants y organizaciones.
2. Identidad, autenticación, sesiones y pertenencias.
3. Roles, permisos y autorización.
4. Motor, manifiestos y ciclo de vida de módulos.
5. Catálogo, planes, suscripciones y entitlements.
6. Instalación, configuración, actualizaciones y recuperación.
7. Seguridad, firma, confianza y certificación.
8. APIs, SDK y compatibilidad del ecosistema.
9. Diferencias comerciales y evolución de Lite a Bee Cuore.

## 5. Criterio de documentación

No se copiará documentación de Bee Cuore de forma automática. Se reutilizarán los conceptos y contratos que sean comunes, se adaptarán los que dependan del modelo single-tenant y se excluirán de Lite las capacidades que pertenezcan a la operación multi-tenant o a servicios comerciales.

Toda afirmación técnica relevante deberá poder vincularse a código, pruebas o documentación de referencia. Cuando falte esa evidencia, se marcará como pendiente de auditoría.

## 6. Estado inicial

Esta primera entrega documenta la visión de producto, el posicionamiento, los límites conceptuales entre ediciones y el modelo inicial de roles.

Todavía no constituye una especificación técnica completa ni una verificación de implementación. Las siguientes etapas deben auditar el repositorio Bee Cuore por áreas y convertir los principios aquí descritos en contratos técnicos concretos para Lite.
