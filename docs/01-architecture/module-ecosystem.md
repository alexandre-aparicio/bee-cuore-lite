# Arquitectura del ecosistema de módulos

## Estado del documento

- **Ámbito:** arquitectura transversal de módulos para Bee Cuore Lite.
- **Rama:** `main`.
- **Estado:** base arquitectónica documentada a partir de las especificaciones y ramas recientes de Bee Cuore; decisiones Lite pendientes de ratificación donde se indica.
- **Fuentes principales:** repositorio `alexandre-aparicio/bee-cuore`, ramas `feat/module-trust-certification`, `feat/module-ecosystem`, `feat/module-publishing-signing`, `docs/reconcile-async-plugin-lifecycle`, `docs/reconcile-durable-plugin-install` y `feat/connected-devices-0.4.0-release`.
- **Importante:** una especificación o una implementación en Bee Cuore no significa que exista ya en Lite. Tampoco se debe interpretar el código de una rama como validación de producción si no hay evidencia de pruebas y despliegue.

## 1. Objetivo

Bee Cuore Lite debe permitir ampliar la plataforma mediante módulos instalables sin convertir cada módulo en una modificación del núcleo. Los módulos deben poder desarrollarse, versionarse, publicarse, instalarse, actualizarse, desactivarse y retirarse de forma independiente.

El diseño debe evitar que instalar un módulo:
- cambie Node.js, Angular, MongoDB u otras dependencias globales de la plataforma;
- sobrescriba archivos o datos privados de otro módulo;
- rompa módulos ya instalados por incompatibilidad de runtime o contratos;
- deje una instalación parcial si falla una migración o un hook;
- conceda permisos o acceso a datos simplemente porque el módulo esté visible en el menú.

## 2. Un ecosistema común para Lite y Bee Cuore

La especificación de Bee Cuore define un único ecosistema y un formato canónico de paquete para ambas ediciones.

- **Bee Cuore Lite:** una instalación independiente y una sola organización. No debe incorporar un modelo multitenant u operador SaaS oculto.
- **Bee Cuore:** plataforma comercial multitenant con operador y múltiples organizaciones/tenants.
- **Compartido:** formato de paquete, esquema de manifiesto, contratos de runtime, dependencias, firma, validación de compatibilidad y vocabulario de capacidades.
- **Adaptado por edición:** servicios y capacidades que cada edición expone al módulo. Un módulo solo puede declarar compatibilidad Lite si no requiere servicios exclusivos del entorno multitenant.

No se deben mantener dos implementaciones de un mismo módulo cuando la funcionalidad sea realmente común. Las diferencias se expresan mediante capacidades declaradas y adaptadores del runtime, no mediante bifurcaciones arbitrarias del paquete.

## 3. Tipos y límites de módulos

Antes de definir el instalador hay que distinguir:

1. **Núcleo y módulos de sistema:** capacidades fundacionales necesarias para que la plataforma funcione. Su ciclo de vida está controlado por la plataforma; no son módulos ordinarios que el usuario pueda desinstalar.
2. **Módulos funcionales instalables:** aportan un dominio o una capacidad independiente, con identificador y versión propios.
3. **Módulos privados/locales:** desarrollados para una instalación y aceptados por su política local de confianza.
4. **Módulos oficiales o de terceros:** publicados por un editor identificado y distribuidos mediante el ecosistema.

Un módulo funcional debe ser dueño de sus rutas, servicios, repositorios, datos, permisos, configuración, trabajos y migraciones. El núcleo proporciona autenticación, contexto de organización, autorización, infraestructura compartida, verificación de paquetes y runtime.

### 3.1 Propiedad de datos

- Cada módulo es responsable de sus propias colecciones y esquema.
- No debe leer ni escribir directamente en colecciones privadas de otro módulo.
- Las integraciones se hacen mediante dependencias declaradas y contratos públicos de servicio/API/eventos.
- Los datos de negocio pertenecen a la organización/instalación y no deben eliminarse automáticamente al retirar el módulo.
- El núcleo debe proporcionar abstracciones de persistencia que impidan omitir el ámbito de organización.

## 4. Dependencias, extensiones e integraciones

No son la misma relación y deben declararse por separado.

| Relación | Significado |
|---|---|
| Dependencia obligatoria | El módulo necesita otro módulo o una capacidad concreta para funcionar. |
| Dependencia opcional | Puede añadir funcionalidad si otro módulo está disponible, pero no es requisito de instalación. |
| Extensión | Contribuye a un punto de extensión público y versionado de otro módulo. |
| Integración entre pares | Intercambia datos/eventos mediante contratos públicos sin inyectar UI en otro módulo. |

### 4.1 Grafo de dependencias

- Cada dependencia declara un identificador estable y un rango de versiones compatible.
- El instalador resuelve dependencias transitivas y orden de instalación.
- Debe detectar dependencias ausentes, incompatibles y ciclos antes de modificar el sistema.
- No se puede desinstalar un módulo requerido por otro módulo activo sin resolver primero los dependientes.
- Las dependencias opcionales no deben impedir que el módulo principal funcione cuando el módulo opcional no está instalado.

### 4.2 Extensiones padre/hijo

Un módulo padre publica puntos de extensión estables. Un módulo hijo declara el módulo padre, la versión del contrato y las contribuciones que añade.

Cada punto de extensión debe definir:
- identificador namespaced y versión de contrato;
- ubicación y tipos de contribución permitidos;
- esquema de contexto y configuración;
- permisos y ámbito de autorización;
- reglas de orden y conflictos;
- política de fallo y aislamiento;
- límites de seguridad y política de retirada/deprecación.

Las contribuciones pueden ser acciones, pestañas, secciones, widgets, campos, suscriptores de eventos, validadores, pasos de workflow o adaptadores. No se permiten selectores CSS, nombres de componentes privados ni hooks arbitrarios como contrato público.

Una dependencia del padre es necesaria para extenderlo, pero no concede por sí sola permiso para inyectar UI o comportamiento. Desactivar un hijo debe retirar sus contribuciones sin romper al padre ni a otros hijos.

**Pendiente:** cerrar el esquema JSON canónico y las reglas de compatibilidad/ordenación antes de implementar el registro universal de extensiones en Lite.

## 5. Contrato del manifiesto y del paquete

Cada release debe tener un identificador estable, una versión semántica y un manifiesto validable. Como mínimo, el contrato debe cubrir:

- identidad: `moduleId`, editor/publicador y versión;
- versión del esquema del manifiesto;
- nombre, descripción, categoría y metadatos de presentación;
- ediciones compatibles: Lite, Cuore o ambas;
- versión mínima y, cuando proceda, máxima del runtime/API;
- dependencias obligatorias y opcionales con rangos de versión;
- servicios/capacidades requeridos y proporcionados;
- permisos declarados y ámbito de cada permiso;
- entrypoints backend y frontend, rutas y recursos permitidos;
- colecciones/ámbitos de datos y configuración;
- migraciones versionadas con ID y checksum;
- hooks de instalación, actualización y desinstalación;
- política de activación;
- extensiones padre/hijo, cuando existan;
- licencia y requisitos de entitlement, si el módulo es comercial;
- inventario de archivos, digest y firma.

El esquema debe rechazar campos críticos desconocidos, IDs duplicados, rutas inseguras, dependencias duplicadas y declaraciones inválidas. Los campos opcionales solo se pueden ignorar si el propio esquema define esa compatibilidad.

La versión del módulo debe tener **una única fuente de verdad**. El nombre del ZIP, manifiesto, catálogo y metadatos de release deben derivarse de esa fuente, evitando versiones duplicadas editables en el builder y en el manifiesto.

## 6. Compatibilidad con el runtime

La compatibilidad no se reduce a que el ZIP tenga una firma válida o que el módulo compile en el equipo de su desarrollador.

### 6.1 Backend

- Los módulos cargados dentro del proceso del núcleo deben respetar la versión Node.js y el contrato backend del runtime.
- Las dependencias compartidas deben proceder de la baseline del host.
- Las dependencias propias deben declararse explícitamente y no sustituir paquetes globales.
- Los binarios y dependencias nativas deben ser compatibles con arquitectura, sistema base y ABI Node.js de ejecución.
- Los módulos no pueden instalar ni actualizar Node.js, drivers, librerías globales ni servicios base.

### 6.2 Frontend

Para remotos Angular con Native Federation:
- utilizar la línea compatible de Angular y Native Federation definida por el host;
- compartir Angular y paquetes de framework como singletons estrictos cuando así lo defina el host;
- resolver las dependencias desde el workspace/host, no instalar otra copia independiente de Angular;
- exponer un entrypoint estable y declarar remoteEntry, chunks y assets;
- validar la carga real contra la versión de host de destino.

Native Federation comparte el documento y el entorno JavaScript del host; **no es un sandbox de seguridad**. Por tanto, solo debe cargar código de editores y releases que la política de confianza de la instalación autorice. Si en el futuro se permite código no plenamente confiable, necesitará un transporte aislado específico; no debe ejecutarse como remoto Angular confiando únicamente en una firma.

Los paquetes HTML/JavaScript en iframe son un transporte distinto y no deben confundirse con un remoto Angular ni presentarse como sandbox universal de backend.

## 7. Confianza, firma, certificación y licencias

Son decisiones independientes:

| Control | Qué responde |
|---|---|
| Integridad | ¿El paquete conserva exactamente los bytes identificados por su digest? |
| Firma del editor | ¿Qué editor aprobó criptográficamente este artefacto? |
| Confianza local | ¿La instalación permite ejecutar módulos de ese editor? |
| Certificación Bee Cuore | ¿Bee Cuore ha revisado y reconocido este release según su programa? |
| Compatibilidad | ¿Puede ejecutarse con esta edición, runtime y contratos? |
| Entitlement/licencia | ¿Tiene esta instalación derecho a utilizarlo? |
| Activación | ¿Un administrador autorizado lo ha habilitado? |

Una firma válida no concede licencia comercial ni certificación. Un módulo gratuito o con entitlement válido no se vuelve confiable por ese hecho. Un módulo local firmado puede ser confiable solo en la instalación que haya aceptado explícitamente su clave.

La especificación de publicación separa la firma del editor de la atestación de release de la plataforma. Las claves privadas de editores permanecen bajo su control; las claves oficiales de plataforma se protegen fuera del servidor público/aplicación. Deben existir rotación, revocación y trazabilidad.

## 8. Estados que no se deben confundir

El diseño de Bee Cuore distingue dimensiones independientes:

1. **Paquete de plataforma:** release verificado y almacenado por la plataforma.
2. **Disponibilidad/derecho:** la organización puede acceder al módulo según política/entitlement.
3. **Instalación:** versión provisionada y migraciones completadas para la instalación/organización.
4. **Activación:** el administrador ha habilitado su uso.
5. **Salud runtime:** dependencias, arranque y hooks han terminado correctamente.

En Lite habrá una sola organización, pero conviene conservar la separación conceptual entre paquete, disponibilidad, instalación y activación. No se debe usar una única bandera `installed` para representar todo el ciclo.

La política de activación puede ser:
- automática: se activa al estar disponible y completar dependencias/migraciones;
- manual: requiere acción explícita del Owner/Admin.

La política es un valor predeterminado, nunca un bypass de permisos.

## 9. Ciclo de vida requerido

La instalación y las operaciones largas deben ejecutarse como trabajos durables, no como una petición HTTP que dependa de que el navegador permanezca abierto.

### 9.1 Descubrimiento y resolución

1. Mostrar solo módulos permitidos por política de confianza y disponibilidad de la instalación.
2. Obtener manifiesto y versión inmutable.
3. Comprobar edición/runtime/API compatibles.
4. Resolver dependencias obligatorias, opcionales, conflictos y ciclos.
5. Comprobar permisos administrativos y entitlement, si aplica.
6. Rechazar antes de modificar datos si hay incompatibilidades.

### 9.2 Recepción y validación

1. Recibir el artefacto en cuarentena/staging.
2. Validar formato, rutas, tamaños, número de archivos, compresión y ausencia de traversal/symlinks/archivos especiales.
3. Validar esquema de manifiesto y compatibilidad.
4. Calcular digest y verificar firma/editor/estado de clave.
5. Revisar dependencias, permisos, entrypoints, assets, migraciones y extensiones.
6. No ejecutar código durante la fase de validación.
7. Promover el paquete validado de forma atómica a almacenamiento versionado e inmutable.

### 9.3 Instalación y activación

1. Crear un trabajo durable con ID, actor, módulo, versión, acción, estado, intentos y resultado.
2. Evitar trabajos activos duplicados para el mismo módulo/organización/acción.
3. Reclamar el trabajo mediante lease de worker con vencimiento y heartbeat.
4. Revalidar dependencias y estado antes de ejecutar.
5. Preparar el módulo y ejecutar migraciones ordenadas, idempotentes y con checksum inmutable.
6. Ejecutar hooks de instalación.
7. Registrar la versión instalada y permisos/rutas/contribuciones.
8. Activar solo después de completar todos los pasos.
9. Registrar auditoría y resultado; exponer progreso al panel.

La API debe devolver aceptación del trabajo (por ejemplo, HTTP 202 y un identificador consultable), no simular que una operación asíncrona ya ha terminado.

### 9.4 Actualización

- Cada versión publicada es inmutable; corregir un release requiere nueva versión.
- Conservar la versión anterior hasta validar la nueva.
- Ejecutar migraciones de actualización con ID/checksum y orden determinista.
- El hook de actualización recibe la versión anterior.
- Cambiar la versión activa solo tras completar migraciones y comprobaciones.
- Si falla, compensar migraciones completadas en orden inverso cuando exista rollback seguro.
- Si la compensación falta o falla, registrar `rollback_failed` y dejar una incidencia recuperable; no declarar éxito ni borrar datos.

### 9.5 Desactivación y retirada

- Desactivar bloquea nuevas rutas, UI, jobs y contribuciones del módulo según política.
- Revocar entitlement o perder disponibilidad no debe borrar datos.
- La desinstalación comprueba dependientes y módulos de sistema protegidos.
- Ejecuta hook de retirada y conserva datos de negocio, salvo política explícita, exportación y confirmación separada.
- La retirada fallida debe dejar estado recuperable y no marcar el módulo como desinstalado.
- No se desinstalan módulos fundacionales del núcleo mediante el flujo ordinario.

## 10. Trabajos durables y recuperación

El patrón observado en las ramas de ciclo de vida incluye:
- registros persistentes en MongoDB;
- clave activa única para evitar operaciones concurrentes duplicadas;
- worker leases con vencimiento;
- heartbeat para trabajos largos;
- worker sin capacidad de completar/fallar el trabajo después de perder su lease;
- reintentos limitados con backoff;
- estados y errores consultables por la organización propietaria;
- auditoría solo para transiciones efectivas.

El número de intentos, política de backoff, timeout y estados finales deben quedar fijados en la especificación de implementación de Lite. El trabajo debe sobrevivir a reinicios de API/worker.

## 11. Seguridad y autorización

- Toda API de módulo verifica sesión y contexto de organización en backend.
- El backend resuelve la organización desde la sesión/membership; nunca confía en un ID de organización elegido por el navegador.
- Verifica disponibilidad, entitlement cuando aplique, instalación, activación y permiso específico.
- Cada consulta y mutación queda limitada al ámbito de datos del módulo y de la organización.
- Menú, rutas frontend y botones son controles de presentación, nunca controles de seguridad.
- Los módulos declaran permisos estables y el núcleo los aplica en cada operación.
- Las dependencias no heredan automáticamente permisos ni autorizan acceso a datos privados.

## 12. Pruebas y criterios de aceptación

Antes de declarar un módulo instalable y compatible:

- validar manifiesto, digest, firma, editor y política de confianza;
- rechazar ZIP con traversal, rutas duplicadas, archivos especiales, tamaños excesivos o metadatos inválidos;
- comprobar versión de runtime, edición, dependencias y ciclos;
- probar instalación limpia, activación, desactivación, actualización y retirada;
- comprobar migraciones idempotentes, checksum inmutable y compensación de fallos;
- simular reinicio de API/worker, lease expirado, reintentos y solicitudes concurrentes;
- probar aislamiento de datos y permisos en backend;
- comprobar que un fallo no deja activación parcial;
- probar remoteEntry, chunks, singleton Angular, navegación y carga en el host real;
- comprobar que otros módulos y el núcleo siguen funcionando;
- validar en un entorno equivalente al VPS de destino.

La evidencia debe identificar commit, entorno, pruebas ejecutadas y resultado. Una especificación, un build local o un test aislado no certifican el comportamiento en producción.

## 13. Decisiones que Lite debe ratificar antes de implementar

1. Alcance inicial: módulos backend, remotos Angular y paquetes iframe heredados; qué transportes entran en la primera versión.
2. Esquema canónico del manifiesto y su versionado.
3. Catálogo de capacidades/servicios que el núcleo ofrece a módulos.
4. Política de confianza para módulos oficiales, terceros y locales.
5. Si la certificación es una etiqueta/revisión separada de la confianza local.
6. Contrato de entitlement/licencias, aunque la primera versión solo use módulos gratuitos/locales.
7. Estados y transiciones exactas del ciclo de vida.
8. Estrategia de rollback para migraciones no reversibles.
9. Límites de recursos, permisos, red, trabajos en segundo plano y aislamiento.
10. Política de conservación/exportación de datos al desinstalar.
11. Contrato de extensiones padre/hijo y compatibilidad semántica.
12. Gates CI y pruebas equivalentes al VPS.

## 14. Fuentes auditadas

Repositorio `alexandre-aparicio/bee-cuore`:

- `feat/module-ecosystem`: `docs/module-ecosystem-architecture.md`.
- `feat/module-publishing-signing`: `docs/module-extension-architecture.md`, `docs/module-publishing-signing-architecture.md`.
- `feat/module-trust-certification`: `MODULE_VALIDATION.md`, `docs/plugin-package-architecture.md`, `docs/building-plugins.md`, `docs/plugin-marketplace.md`, `docs/platform/module-ecosystem/architecture.md`, `docs/platform/module-signing/architecture.md`.
- `docs/reconcile-async-plugin-lifecycle`: evolución de trabajos durables, instalación y desinstalación asíncronas.
- `docs/reconcile-durable-plugin-install`: instalación durable, reintentos y recuperación de leases.
- `feat/connected-devices-0.4.0-release`: paquete firmado, registro de runtime, pruebas y límites de carga frontend.
- Código contrastado en `src/core/plugin-install-jobs.ts`, `plugin-manager.ts`, `plugin-migrations.ts`, `plugin-package.ts`, `plugin-zip-installer.ts`, `plugin-entitlements.ts`, `native-module-lifecycle.ts` y `native-module-registry.ts`.

Las especificaciones de ecosistema y extensiones son propuestas/contratos arquitectónicos, no prueba de implementación completa. Las notas de estado del marketplace también documentan limitaciones y fases pendientes. Lite debe ratificar el alcance y validar cada requisito antes de considerarlo implementado.
