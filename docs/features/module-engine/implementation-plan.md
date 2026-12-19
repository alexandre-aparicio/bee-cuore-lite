# Motor de módulos — especificación de implementación para Bee Cuore Lite

## Estado del documento

- **Rama:** `feat/module-engine`.
- **Estado:** especificación inicial basada en auditoría documental y de código de ramas recientes de Bee Cuore.
- **Alcance:** definir el motor local de módulos de Lite; no implementar todavía módulos funcionales concretos.
- **Regla de evidencia:** se distingue entre especificado, presente en código de Bee Cuore, cubierto por pruebas existentes y verificado mediante ejecución. Esta auditoría ha leído código y pruebas, pero no ha ejecutado CI ni los tests.
- **Base Lite:** documentación transversal en `main`, especialmente `docs/01-architecture/module-ecosystem.md`.

## 1. Objetivo

Construir en Bee Cuore Lite un motor que permita descubrir, validar, instalar, activar, ejecutar, actualizar, desactivar y retirar módulos independientes sin modificar el núcleo ni alterar dependencias globales de la plataforma.

El motor debe ser una capacidad de plataforma. Los módulos funcionales se construirán después sobre sus contratos; no se debe empezar por implementar un módulo de negocio y convertir sus decisiones particulares en reglas del motor.

Lite es una instalación independiente de una organización. Por tanto, el motor no debe copiar el modelo de operador SaaS, planes por tenant ni aprovisionamiento multitenant de Bee Cuore. Las abstracciones compartidas deben conservarse donde sean realmente comunes, y el contexto de organización de Lite debe resolverse localmente desde la sesión autenticada.

## 2. Resultado esperado

El motor tendrá responsabilidades explícitas:

1. Registro y descubrimiento de módulos.
2. Validación del manifiesto y del paquete.
3. Compatibilidad con edición, versión del runtime y APIs.
4. Resolución de dependencias y orden de carga.
5. Política local de confianza y verificación criptográfica.
6. Registro de capacidades, permisos y entitlements locales cuando correspondan.
7. Instalación, actualización y retirada mediante trabajos durables.
8. Migraciones de datos versionadas e idempotentes.
9. Registro y carga de backend.
10. Registro y carga de frontend con transporte permitido.
11. Registro de extensiones mediante contratos públicos.
12. Auditoría, recuperación y diagnóstico.

El motor no debe asumir que un módulo está disponible solo porque exista un ZIP, aparezca en el catálogo o esté instalado.

## 3. Modelo de módulo

Cada módulo debe tener:

- ID estable, único e inmutable.
- Nombre y descripción.
- Editor/publicador.
- Versión SemVer inmutable.
- Versión del esquema de manifiesto.
- Ediciones compatibles: Lite, Cuore o ambas.
- Rango de versiones del runtime/API.
- Dependencias obligatorias y opcionales con rangos.
- Capacidades/servicios solicitados.
- Permisos declarados.
- Entrypoint de backend.
- Declaración de frontend y transporte.
- Rutas y assets permitidos.
- Colecciones/datos propiedad del módulo.
- Migraciones identificadas y con checksum.
- Extensiones padre/hijo, si existen.
- Licencia y entitlements, cuando correspondan.
- Inventario de archivos, digest y firma del paquete.

La versión del módulo se declara en una sola fuente canónica. El proceso de empaquetado no debe mantener versiones duplicadas que puedan divergir entre package.json, manifiesto, ZIP y catálogo.

### 3.1 Propiedad

El módulo es propietario de sus datos, colecciones, servicios, rutas, permisos, configuración, trabajos y migraciones. No puede leer ni escribir directamente en las colecciones privadas de otro módulo.

La comunicación entre módulos se realiza mediante servicios, APIs, eventos o puntos de extensión públicos y versionados.

## 4. Estados independientes

No se utilizará una única propiedad booleana `installed` para representar todo el ciclo de vida.

El motor distinguirá al menos:

- **Disponibilidad del paquete:** no disponible, disponible en catálogo, descargado/staged, validado.
- **Confianza:** desconocida, confiable localmente, revocada/no confiable, pendiente de decisión.
- **Instalación:** no instalado, instalando, instalado, actualizando, desinstalando, fallido, recuperación requerida.
- **Activación:** inactivo, activo.
- **Runtime:** no cargado, cargando, listo, degradado, detenido, fallido.
- **Derecho de uso:** no aplicable, concedido, expirado, revocado o pendiente de validación.

Las transiciones serán explícitas y auditables. La revocación de un derecho o de la confianza no elimina los datos del módulo.

## 5. Manifiesto y paquete

La definición detallada del contrato v1 se encuentra en [`module-manifest-v1.md`](./module-manifest-v1.md). Ese documento es la referencia normativa de campos, compatibilidad, permisos por edición, transportes, datos y envelope de integridad. Esta sección resume los requisitos del motor; si existe discrepancia, debe corregirse el documento antes de implementar el validador. El contrato del registro, descriptor normalizado, catálogo de capacidades, composición de permisos y secuencia de carga se desarrolla en [`module-runtime-contract.md`](./module-runtime-contract.md).

### 5.1 Validación estructural

El manifiesto debe validarse antes de guardar o ejecutar código. La validación incluye:

- formato, campos obligatorios e identificadores;
- versión SemVer y rangos de dependencias;
- edición y compatibilidad del runtime/API;
- permisos y capacidades declarados;
- entrypoints y rutas relativas seguras;
- referencias a assets existentes;
- declaraciones de datos y migraciones;
- campos de firma, digest e inventario.

El esquema debe ser estricto. Los campos desconocidos solo se aceptarán cuando el esquema los declare explícitamente extensibles y opcionales.

### 5.2 Seguridad del ZIP

La instalación debe rechazar, antes de escribir en la ubicación definitiva:

- traversal (`..`), rutas absolutas y rutas Windows;
- enlaces simbólicos y archivos especiales;
- entradas duplicadas, incluso con diferencias de mayúsculas;
- ZIP cifrados o formatos no soportados;
- archivos, número de entradas, tamaño total o ratios de compresión fuera de límites;
- manifiestos inválidos, entrypoints inexistentes y assets no declarados;
- digest incorrecto o firma no válida.

La extracción se realizará en staging/quarantine. Solo un paquete validado se promoverá a una ubicación versionada e inmutable. Una versión publicada no se sobrescribe.

### 5.3 Confianza

Son controles separados:

1. Integridad del contenido (digest).
2. Identidad del editor y firma criptográfica.
3. Confianza local del administrador en ese editor/clave.
4. Certificación oficial de Bee Cuore, si se ofrece.
5. Compatibilidad de plataforma.
6. Derecho/licencia de uso.

Una firma válida no equivale a certificación ni concede derechos comerciales. Un módulo local firmado por una clave propia podrá ser aceptado por esa instalación según su política local, sin convertirse por ello en módulo certificado del Marketplace.

## 6. Dependencias y resolución

El motor resolverá dependencias antes de alterar el sistema:

- dependencias obligatorias y opcionales diferenciadas;
- rangos de versiones;
- resolución transitiva;
- orden topológico estable;
- dependencias ausentes o incompatibles;
- detección de ciclos;
- dependientes activos que bloquean una retirada;
- conflictos entre módulos y capacidades.

Una dependencia opcional ausente no debe impedir el funcionamiento base. Una dependencia obligatoria no satisfecha debe bloquear instalación/activación y explicar el motivo.

Las extensiones no se confunden con dependencias: toda extensión requiere una dependencia compatible con el padre, pero la dependencia por sí sola no autoriza a inyectar UI o comportamiento.

## 7. Runtime backend

El backend de módulos se ejecutará dentro del proceso host en la primera versión, salvo que una decisión de seguridad posterior exija aislamiento por proceso.

Esto implica:

- compartir el runtime Node.js y las dependencias compatibles del host;
- no instalar ni actualizar dependencias globales desde un módulo;
- no permitir que un módulo cambie Node, variables globales, configuración del host o paquetes del sistema;
- exponer servicios mediante una allowlist explícita y versionada;
- montar rutas y hooks en un ámbito Fastify encapsulado por módulo;
- ordenar el inicio según dependencias;
- aislar fallos de inicialización para que un módulo no impida iniciar a los demás;
- detener módulos en orden inverso;
- validar permisos y contexto de organización en cada operación backend.

La encapsulación Fastify reduce fugas de decoradores, hooks y rutas, pero **no es un sandbox de seguridad**: el código cargado dentro del mismo proceso conserva capacidades de proceso. La confianza del editor y las capacidades concedidas son esenciales.

## 8. Runtime frontend

El transporte de frontend debe ser una decisión explícita del motor y del manifiesto.

### 8.1 Native Federation

Cuando un módulo Angular se cargue mediante Native Federation:

- se comparte el runtime Angular del host;
- Angular y dependencias compartidas deben configurarse como singletons estrictos y con versiones compatibles;
- el host controla qué remote entries puede cargar;
- solo se cargan paquetes ya validados y autorizados;
- el módulo declara remoteEntry, remoteName y exposedModule;
- rutas y assets se registran mediante el host;
- los permisos backend siguen siendo la autoridad, nunca la visibilidad de una ruta.

Native Federation no es un sandbox. Ejecuta código en el contexto de la aplicación y no debe presentarse como aislamiento de seguridad.

### 8.2 Iframe heredado

El soporte iframe, si se conserva, será un transporte separado y explícitamente heredado. No se debe mezclar su contrato con Native Federation ni asumir que un iframe resuelve automáticamente todos los riesgos de seguridad.

### 8.3 Decisión Lite pendiente

Antes de implementar el cargador se debe ratificar qué transportes entran en la primera versión de Lite. Recomendación inicial: backend encapsulado + Native Federation para módulos Angular; iframe solo si existe un módulo real que lo necesite y se define su contrato de comunicación y aislamiento.

## 9. Extensiones padre/hijo

El padre publica puntos de extensión públicos, estables y versionados. Cada punto define:

- ID namespaced y versión del contrato;
- ubicación y tipos de contribución permitidos;
- esquemas de contexto/configuración;
- permisos y ámbito de autorización;
- orden, conflictos y duplicados;
- política de fallo;
- límites de seguridad y deprecación.

El hijo declara el padre, contrato compatible y contribuciones. Solo puede contribuir a los puntos publicados. No puede parchear componentes, selectores CSS, rutas privadas ni internals del padre.

Al desactivar o retirar un hijo se eliminan sus contribuciones sin afectar al padre ni a otros hijos.

## 10. Ciclo de vida durable

Las operaciones largas no dependerán de mantener una petición HTTP abierta.

### 10.1 Trabajos

Cada trabajo debe registrar ID, módulo, versión, acción, actor, estado, intentos, fechas, resultado/error y datos de recuperación.

El worker utiliza leases con expiración y heartbeat. Un worker que perdió su lease no puede completar ni fallar el trabajo. Las peticiones repetidas para la misma operación activa deben deduplicarse. Los reintentos tendrán límite y backoff.

La API acepta la operación, responde con identificador de trabajo y permite consultar estado/progreso. La interfaz muestra el estado real devuelto por el backend.

### 10.2 Instalación

1. Autorizar al actor y validar política local.
2. Resolver dependencias y compatibilidad.
3. Descargar/recibir el paquete y mantenerlo en staging.
4. Validar estructura, límites, digest, firma y confianza.
5. Validar capacidades y permisos solicitados.
6. Promover el paquete versionado e inmutable.
7. Ejecutar migraciones de instalación idempotentes.
8. Registrar el módulo y sus contribuciones.
9. Activar solo si la política lo permite y todos los pasos anteriores concluyeron.
10. Escribir auditoría y resultado.

No se ejecutará código del módulo durante la fase de validación del paquete.

### 10.3 Actualización

- Cada release es inmutable.
- Se conserva la versión anterior hasta completar la nueva.
- Las migraciones tienen ID y checksum inmutables.
- El hook de actualización recibe la versión anterior.
- La versión activa cambia solo al finalizar los pasos necesarios.
- La compensación se realiza en orden inverso cuando es segura.
- Si no existe rollback o falla, se registra recuperación requerida; nunca se elimina información para aparentar éxito.

### 10.4 Desactivación y retirada

- Bloquear nuevas rutas, contribuciones, trabajos y operaciones.
- Comprobar dependientes activos y módulos protegidos.
- Ejecutar hooks de retirada cuando proceda.
- Conservar datos por defecto.
- No marcar como desinstalado si la retirada falla.
- Revocar entitlements o confianza sin borrar datos de negocio.

## 11. Seguridad y autorización

- El backend deriva el contexto de organización desde la sesión autenticada.
- No confía en un organizationId enviado por el navegador.
- Cada operación comprueba rol/permisos, estado de instalación, activación, confianza y derecho de uso.
- Los permisos se declaran en el manifiesto, pero el administrador decide su concesión conforme a la política de Lite.
- Ocultar menú o ruta en frontend no sustituye la autorización backend.
- Los módulos de sistema están protegidos frente a retirada ordinaria.
- Las operaciones de instalación, actualización, activación, desactivación y retirada generan auditoría.
- Los secretos del host no se entregan completos a los módulos; se exponen servicios mínimos y credenciales derivadas cuando sea necesario.

## 12. Auditoría de Bee Cuore: evidencia encontrada

La revisión se realizó sobre ramas recientes de trabajo modular, en particular `feat/module-trust-certification`, `feat/module-ecosystem`, `feat/module-publishing-signing` y ramas de reconciliación del ciclo de vida. Los SHA siguientes identifican los ficheros leídos en la rama `feat/module-trust-certification`; no son resultados de CI.

| Área | Evidencia de código | Evidencia de pruebas | Estado de esta auditoría |
|---|---|---|---|
| Manifiesto y dependencias | `src/core/plugin-package.ts` (58f3b68) valida IDs, SemVer, compatibilidad, dependencias, servicios, permisos, entrypoints y rutas. | `test/plugin-package.test.ts` (d35c238). | Implementado en Bee Cuore; existe cobertura. Tests no ejecutados aquí. |
| ZIP, digest y firma | `src/core/plugin-zip-installer.ts` (43c924d) valida estructura ZIP, límites, traversal, symlinks, digest, firma y compatibilidad; extrae a ruta versionada. | `test/plugin-zip-installer.test.ts` (699ea79) incluye firma válida, firma manipulada, traversal y symlinks. | Implementado en Bee Cuore; existe cobertura. No implica certificación de producción ni implementación Lite. |
| Trabajos durables | `src/core/plugin-install-jobs.ts` (e6f1017) implementa deduplicación, leases, recuperación, heartbeat y reintentos. | `test/plugin-install-jobs.test.ts` (5eebd97). | Implementado en Bee Cuore; cobertura localizada. No ejecutado aquí. |
| Migraciones | `src/core/plugin-migrations.ts` (36f4274) registra checksum, estado, reintento idempotente y compensación inversa; persiste `rollback_failed`. | No se ha localizado todavía una suite unitaria dedicada en la lista revisada; hay flujos de Marketplace que ejercitan operaciones. | Código presente; cobertura específica pendiente de confirmar. |
| Backend runtime | `src/core/plugin-manager.ts` (202cc6f) ordena dependencias, detecta ciclos, valida servicios y monta scopes Fastify separados. | `test/plugin-manager.test.ts` (2cffa4b), `test/plugin-isolation.test.ts` (9458a5f), `test/plugin-architecture.test.ts` (d020bb1). | Implementado en Bee Cuore; encapsulación no equivale a sandbox. |
| Registro/estado de módulos nativos | `src/core/native-module-registry.ts` (a7782e1), `src/core/native-module-lifecycle.ts` (16e8835). | La cobertura de registry aparece en `test/platform-plugin-registry.test.ts` (f2153de). | Implementación nativa ligada al modelo multitenant; no copiar literalmente a Lite. |
| Marketplace y ciclo de vida | `src/core/plugin-entitlements.ts` (5ef1015) modela catálogo, instalaciones por tenant, compras/entitlements y cola de lifecycle. | `test/marketplace.integration.test.ts` (a4eeac4). | Implementado parcialmente en el modelo comercial; requiere adaptación single-organization. |
| Frontend Native Federation | Manifiesto y runtime dinámico admiten remoteEntry, remoteName y exposedModule. | `test/plugin-architecture.test.ts` inspecciona el montaje remoto y la configuración de singletons estrictos. | Evidencia de arquitectura/código y tests; no se ha ejecutado la suite. |
| Extensiones padre/hijo | `docs/module-extension-architecture.md` define contrato, tipos y composición. | No se ha identificado en esta pasada un runtime completo de registro/composición de extensiones. | Especificado; implementación Lite pendiente y evidencia de runtime en Bee Cuore por confirmar. |

### 12.1 Inconsistencia documental que debe corregirse al usar la referencia

En la rama revisada, `docs/plugin-marketplace.md` todavía declara como pendientes la verificación criptográfica del ZIP, la verificación de archivos de paquete inmutables y partes del flujo de actualización/rollback. Sin embargo, el código `plugin-zip-installer.ts` y la suite `plugin-zip-installer.test.ts` ya contienen verificación criptográfica y de integridad, y el código de trabajos/migraciones incorpora leases y compensación.

Por tanto, el documento del Marketplace no es una fuente suficiente para determinar el estado actual. Antes de declarar una capacidad como terminada en Bee Cuore hay que reconciliar la documentación con el punto de entrada real, los tests y el último CI asociado a un SHA concreto.

### 12.2 Límite de verificación

Esta auditoría ha leído archivos y localizado tests. No ha ejecutado comandos, tests, workflows de GitHub Actions ni despliegues VPS. Por tanto:
- “existe test” significa que se ha encontrado el fichero y su caso de prueba;
- no significa que el test pase en el SHA actual;
- no significa que CI esté verde;
- no significa que la función esté desplegada o validada en producción.

## 13. Decisiones que debe ratificar Lite antes de implementar

1. **Transporte frontend v1:** Native Federation, iframe heredado o ambos. Recomendación: Native Federation como camino principal.
2. **Formato canónico:** confirmar el manifiesto común y su versión de esquema; separar capacidades Lite de las capacidades multitenant.
3. **Confianza local:** política para módulos oficiales, terceros firmados y módulos privados/autofirmados.
4. **Certificación:** distinguir sello oficial de confianza local y firma válida.
5. **Entitlements:** definir si Lite v1 necesita derechos comerciales remotos o solo capacidades locales; no importar planes por tenant.
6. **Dependencias:** política de resolución/descarga y tratamiento de versiones incompatibles.
7. **Extensiones:** decidir qué familias de contribuciones entran en v1.
8. **Rollback:** definir qué operaciones son compensables y cómo se recuperan las no reversibles.
9. **Datos al desinstalar:** conservar por defecto y definir exportación/retención.
10. **Límites runtime:** cuotas de CPU/memoria/tiempo y estrategia futura de aislamiento de código de terceros.

## 14. Fases propuestas de implementación

### Fase A — Contratos y registro
- Esquema versionado del manifiesto: **PARCIAL**; contrato TypeScript v1 y validador declarativo implementados en `src/module-runtime/contracts/module-manifest.contract.ts`, aún sin conexión al registry ni fixtures.
- Tipos de módulo y capacidades.
- Registro local y estados independientes.
- Resolución de dependencias y ciclos.
- Módulos de sistema protegidos.

### Fase B — Confianza y paquetes
- Inventario y formato de paquete.
- Validación ZIP segura.
- Digest y firma de editor.
- Trust store local, revocación y decisiones administrativas.
- Staging y almacenamiento inmutable.

### Fase C — Runtime
- Runtime backend encapsulado y allowlist de servicios.
- Registro frontend Native Federation.
- Control de versiones compartidas Angular.
- Registro de rutas/assets y permisos.

### Fase D — Lifecycle durable
- Colección de trabajos, índices, worker y leases.
- Instalación, activación y desactivación.
- Migraciones idempotentes/checksum.
- Actualización y recuperación.
- Retirada con dependientes y conservación de datos.

### Fase E — Extensiones y operación
- Registro de puntos de extensión.
- Contribuciones tipadas y composición determinista.
- Auditoría, diagnóstico y recuperación administrativa.
- Pruebas de reinicio, concurrencia, aislamiento y fallos.

## 15. Criterios de aceptación del motor Lite

- Un paquete inválido o no confiable no ejecuta código ni modifica el registro activo.
- No se puede instalar una versión incompatible ni resolver dependencias con ciclos.
- Una dependencia requerida bloquea la retirada de su proveedor.
- La instalación sobrevive al reinicio del proceso y recupera leases expiradas.
- Las peticiones duplicadas no crean trabajos concurrentes para el mismo módulo.
- Un worker obsoleto no puede finalizar el trabajo de otro.
- Las migraciones no se repiten silenciosamente ni cambian de checksum.
- Un fallo de hook/migración deja un estado recuperable y auditable.
- La activación no se produce hasta completar instalación y validaciones.
- Un módulo no puede acceder a servicios no declarados ni a datos privados de otro módulo.
- El frontend no concede autorización por mostrar u ocultar rutas.
- La desactivación retira contribuciones y acceso sin borrar datos.
- La retirada conserva datos por defecto y respeta dependientes.
- Un fallo de un módulo no impide cargar el resto del sistema.
- La suite cubre paquetes malformados, firma/digest, dependencias, migraciones, leases, reinicios, actualización, retirada y frontend federation.

## 16. Fuentes principales auditadas

Repositorio de referencia: `alexandre-aparicio/bee-cuore`.

- `feat/module-trust-certification`: `docs/module-ecosystem-architecture.md`, `docs/module-extension-architecture.md`, `docs/plugin-marketplace.md`, `src/core/plugin-package.ts`, `src/core/plugin-zip-installer.ts`, `src/core/plugin-install-jobs.ts`, `src/core/plugin-migrations.ts`, `src/core/plugin-manager.ts`, `src/core/plugin-entitlements.ts`, `src/core/native-module-registry.ts`, `src/core/native-module-lifecycle.ts`.
- `feat/module-publishing-signing`: `docs/module-publishing-signing-architecture.md`.
- Pruebas localizadas: `test/plugin-package.test.ts`, `test/plugin-zip-installer.test.ts`, `test/plugin-install-jobs.test.ts`, `test/plugin-manager.test.ts`, `test/plugin-isolation.test.ts`, `test/plugin-architecture.test.ts`, `test/marketplace.integration.test.ts`, `test/platform-plugin-registry.test.ts`.
- Ramas de reconciliación: `docs/reconcile-async-plugin-lifecycle`, `docs/reconcile-durable-plugin-install`, `docs/roadmap-after-async-uninstall`, `docs/roadmap-after-install-queue`.

Este documento define el plan del motor de Lite. No declara que el motor esté implementado.


### Evidencia MOD-A1 — 19-12-2026

El contrato/validador v1 existe en `src/module-runtime/contracts/module-manifest.contract.ts`. Es una implementación independiente del mismo contrato lógico de Cuore. No se ha conectado al boot, al registro persistente, al Package Intake ni al lifecycle. La Fase A permanece abierta. Build/typecheck/tests no ejecutados.
