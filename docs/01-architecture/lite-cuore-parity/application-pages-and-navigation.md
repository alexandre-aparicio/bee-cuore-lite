# Catálogo inicial de páginas y navegación de la aplicación

- **Estado:** primera versión aprobada para la superficie inicial de Dashboard y Settings.
- **Aplica a:** Bee Cuore V2 y Bee Cuore Lite.
- **Implementación:** independiente en cada repositorio; paridad de rutas, navegación y composición neutral.
- **Ubicación normativa:** arquitectura de paridad, Fase 1 (Bee UI y Template Runtime).

## 1. Objetivo y propiedad

Este documento es la fuente normativa inicial del mapa de páginas y de la navegación de la aplicación. La navegación de producto pertenece a la aplicación, no al paquete visual.

- La aplicación registra las páginas y los enlaces autorizados.
- El componente neutral `bee-ui-navigation-menu` representa la estructura jerárquica.
- Las páginas se componen con los contratos Bee UI y el Composition Outlet/renderer propio de cada edición.
- El Template Runtime valida y renderiza los componentes.
- Los paquetes de template pueden aportar presentación/skin, pero no inventan rutas, páginas, grupos de menú ni permisos.
- No se crean variantes de una página por Aura, Aura Unstyled u Obsidian.

Cuore y Lite no comparten Core, renderer ni implementación. Comparten este contrato y mantienen equivalencia observable.

Registro de páginas y construcción del menú:
- Cuore V2: `apps/web/src/app/navigation/application-navigation.ts` (`BEE_APPLICATION_PAGES` y `BEE_APPLICATION_NAVIGATION`).
- Lite: `src/application/application-navigation.ts` (`LITE_APPLICATION_PAGES` y `LITE_APPLICATION_NAVIGATION`).

Las rutas y los IDs de las páginas se declaran una sola vez por edición; el árbol del menú se construye a partir de esas definiciones. Los renderers solo reciben el árbol ya resuelto.

## 2. Mapa aprobado — alcance inicial

```text
Dashboard                         /dashboard
Settings                          (grupo de navegación, sin página propia)
├── General                       /dashboard/settings/general
└── Idiomas                       /dashboard/settings/languages
```

| ID estable | Ruta | Tipo | Estado funcional |
|---|---|---|---|
| `dashboard` | `/dashboard` | Página | HECHO como superficie vacía |
| `settings` | — | Grupo de navegación, no página | HECHO |
| `settings-general` | `/dashboard/settings/general` | Página | HECHO como superficie vacía |
| `settings-languages` | `/dashboard/settings/languages` | Página | HECHO como superficie vacía |

No se añade una página de contenido para el grupo `Settings`; es una agrupación del menú. Su ruta base `/dashboard/settings` redirige a General.

## 3. Contrato de páginas vacías

Las tres páginas utilizan el motor Bee UI, no HTML de página improvisado:

- La raíz de composición es `bee-ui-page`.
- El Dashboard no muestra cabecera, texto de bienvenida, tarjetas, métricas, bloques de ejemplo ni estado vacío.
- General e Idiomas tampoco muestran contenido, formularios, selectores ni datos ficticios.
- Las páginas conservan su ruta, identidad estable y punto de extensión para futuras composiciones.
- La ausencia de contenido no elimina la shell, la navegación ni los landmarks estructurales.

La composición inicial no contiene nodos hijos. Cuando se implementen funcionalidades, se añadirán componentes neutrales registrados, sin cambiar la ruta ni duplicar la página por template.

## 4. Contrato del menú

El menú admite entradas de navegación y grupos jerárquicos bajo el contrato Bee UI `navigation-menu.props.v2`:

- Un enlace tiene `id`, `label` y una ruta interna `href`.
- Un grupo tiene `id`, `label` y una colección acotada de `children`; no necesita ruta propia.
- Los IDs son estables y únicos dentro del árbol.
- Los enlaces solo pueden apuntar a rutas internas seguras.
- Los grupos no conceden acceso. Cada ruta/operación debe aplicar su autenticación y autorización en la capa correspondiente.
- El menú debe exponer estructura semántica y foco accesible.
- El mapa de producto no se toma de `TemplateManifest.navigation`; el registro de aplicación es la fuente de verdad.

### Navegación interna del Dashboard (SPA)

Los enlaces del menú dentro de `/dashboard` deben navegar sin solicitar un documento completo ni reiniciar la shell:

- Cuore V2 intercepta los clics primarios de los enlaces internos del menú, actualiza History API y sincroniza la ruta activa mediante `popstate`; modificadores, destinos externos y apertura en otra pestaña conservan el comportamiento nativo.
- Lite mantiene su renderer SSR independiente, pero el browser runtime intercepta los enlaces del menú y solicita el HTML de destino con `fetch`. Sustituye únicamente el `main#bee-main-content`, actualiza título, página activa e historial, y conserva shell, skin, selector y runtime del navegador.
- La navegación atrás/adelante vuelve a resolver la página sin recarga. Si la respuesta no es una superficie Dashboard válida o falla la petición, se conserva un fallback de navegación completa para no dejar la interfaz bloqueada.
- Esta optimización no altera autenticación ni autorización: cada destino sigue resolviéndose en su ruta protegida del servidor.

## 5. Alcance y exclusiones

En esta primera entrega el menú contiene exclusivamente Dashboard y Settings → General/Idiomas. No se declaran como entradas aprobadas todavía Miembros, Sitio público, Plantillas, Empresa raíz ni Empresas cliente. Sus implementaciones o rutas existentes no se borran por esta decisión; quedan fuera del menú inicial hasta que se aprueben sus fichas de página, permisos y alcance.

La gestión de paquetes visuales no forma parte de General ni de Idiomas. Lite conserva la pantalla heredada fuera del menú inicial en `/dashboard/settings/templates`; Cuore no añade una pantalla equivalente en esta entrega. Esa ruta heredada no se considera una página aprobada del catálogo inicial y deberá recibir su propia ficha antes de incorporarse al menú. No se reutilizará el grupo Settings como destino ambiguo.

## 6. Diferencias de edición

- **Cuore V2:** la shell puede atender contexto Tenant y contexto de plataforma. La autorización y el alcance de cada página siguen dependiendo de la sesión/contexto validado por el backend. Este primer mapa no concede permisos de plataforma ni de Tenant.
- **Lite:** la shell atiende exclusivamente el único Tenant de la instalación. No se incorpora Platform Identity ni Control Plane.
- Los componentes, IDs, props, slots, estructura del menú, rutas iniciales y comportamiento vacío deben ser equivalentes. Los renderers siguen siendo independientes.

## 7. Reglas para ampliar el catálogo

Antes de añadir una página:
1. Registrar ID estable, ruta canónica, propósito y propietario funcional.
2. Determinar edición/scope, roles y permisos requeridos.
3. Definir si es página, grupo de navegación, diálogo o acción; no confundirlos.
4. Definir composición con IDs Bee UI ya registrados o justificar un nuevo componente neutral.
5. Declarar dependencias de módulos/entitlements cuando existan.
6. Añadir la entrada al registro de navegación solo cuando la ruta tenga implementación conectada.
7. Actualizar este catálogo, los TODO maestros de fase y la matriz de trazabilidad en el mismo cambio que el código.
8. No marcar verificación de ejecución sin la evidencia de HTTP/navegador autorizada.

## 8. Verificación pendiente

La revisión de código puede acreditar wiring estático, pero no el resultado visual ni el comportamiento de navegación. Build, typecheck, tests, HTTP, navegador, Actions y despliegues no se ejecutan sin autorización expresa.


## Componente reutilizable de apariencia — NAV-10 (paridad Cuore/Lite)

La especificación común define `bee-ui-theme-toggle` como componente neutral: recibe `mode` (`light`/`dark`) y emite `toggleRequested`; el host conserva el estado y conecta su servicio de apariencia. Cuore V2 ya lo implementa y Aura lo habilita con CSS scoped propio.

**Lite: NO HECHO.** Esta edición debe crear su propio componente, contrato de renderer SSR y conexión con su browser runtime; no importa ni comparte el componente Angular de Cuore. El skin Aura de Lite podrá decidir mostrarlo y definir sus estilos cuando esa implementación independiente esté conectada.


## Sidebar compacto de Aura — NAV-11

**Lite: NO HECHO.** El comportamiento está implementado en Cuore V2 mediante un control Bee UI neutral, pero Lite mantiene su propio runtime SSR/browser y no comparte componentes Angular. La futura adopción requiere crear el control equivalente, conectar el estado al ancho de su shell y adaptar su renderer y skin Aura propios. Esta entrega no altera el código de Lite.
