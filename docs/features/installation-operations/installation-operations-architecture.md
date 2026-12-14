# Instalación y operación de Bee Cuore Lite

## 1. Estado y alcance

- **Rama:** `main` (especificación consolidada).
- **Referencia histórica auditada:** `alexandre-aparicio/bee-cuore`, rama `agente-dos` (V1, solo lectura).
- **Autoridad compartida:** contratos de `alexandre-aparicio/bee-cuore:v2`.
- **Estado Lite:** especificación documental; no implica implementación ni conformidad runtime.
- **Objetivo:** definir cómo instalar, configurar, actualizar, respaldar, restaurar y diagnosticar una instalación completa de Bee Cuore Lite.

Este documento trata el ciclo de vida del **producto completo**. No vuelve a definir:
- la creación de la Global Account inicial Owner, credenciales, sesiones y autenticación: corresponde a [identidad y cuentas](../../01-architecture/identity-and-accounts.md), bajo los owners Bee Accounts y Bee Authentication de V2;
- Tenant, organización, localizaciones y membership: corresponden al [modelo Tenant](../../01-architecture/tenant-model.md) y [roles/permisos](../../01-architecture/users-roles-and-permissions.md);
- instalación, actualización, migración y recuperación de módulos: corresponden al [runtime de módulos](../module-engine/module-runtime-contract.md) y al manifiesto;
- firma, confianza, certificación y entitlements de módulos: ya tienen contrato en el ecosistema de módulos.

Las referencias de `agente-dos` se consideran evidencia histórica V1, no decisiones automáticas de Lite. Para contratos compartidos prevalece Bee Cuore V2. Esta feature concreta el perfil de instalación/operación, pero no redefine identidad, seguridad, Query Runtime, Bee MCP Runtime ni lifecycle de módulos.

## 2. Principios operativos

1. **Datos antes que contenedores:** una actualización de aplicación no debe borrar datos persistentes.
2. **Instalación limpia explícita:** cualquier operación destructiva debe identificarse claramente, exigir confirmación y no ser el camino de actualización normal.
3. **Backup completo:** respaldar base de datos, archivos persistentes, paquetes instalados y secretos/configuración necesarios para recuperar el servicio.
4. **Restauración probada:** un backup no se considera válido hasta haber restaurado una copia y verificado su integridad y utilidad.
5. **Actualizaciones recuperables:** conocer la versión de origen/destino, comprobar compatibilidad y definir cómo actuar ante un fallo.
6. **Observabilidad:** exponer salud y diagnóstico sin filtrar secretos ni información sensible.
7. **Operación reproducible:** instalación y actualización deben ejecutarse mediante procedimientos versionados, documentados y repetibles.
8. **Separación de responsabilidades:** el instalador de la aplicación no administra identidades ni sustituye el lifecycle de módulos.

## 3. Instalación inicial

### 3.1 Perfil de despliegue

Bee Cuore utiliza Docker Compose con servicios separados para:
- API/backend;
- frontend servido por Nginx;
- MongoDB;
- volúmenes persistentes para base de datos, archivos y paquetes.

Lite debe decidir y documentar su perfil soportado. Si adopta Compose, el despliegue inicial deberá:
- fijar versiones e imágenes compatibles;
- mantener API y base de datos en una red privada;
- publicar únicamente el punto de entrada web/reverse proxy necesario;
- definir healthchecks y dependencias de arranque;
- ejecutar backend con usuario no privilegiado;
- persistir datos fuera del filesystem efímero del contenedor;
- mantener secretos fuera del repositorio y restringir permisos del archivo de entorno.

No se fijan aquí versiones de runtime ni imágenes para Lite. Deben derivarse de su propia auditoría tecnológica y compatibilidad.

### 3.1.1 Perfil de despliegue propuesto para Lite v1

**Propuesta de trabajo: Docker Compose en un único host Linux**, con servicios separados para backend/API, frontend y MongoDB, y volúmenes persistentes explícitos. Esta propuesta sigue el patrón ya utilizado por Bee Cuore y reduce la cantidad de infraestructura que debe administrar una instalación autogestionada.

No es todavía una decisión cerrada ni implica que Lite ya tenga Compose o contenedores implementados.

#### Alcance del perfil

- Un Tenant por instalación Lite, una organización vinculada y varias localizaciones dentro del Tenant.
- Docker Engine y Docker Compose como runtime de despliegue.
- Un proyecto Compose con servicios de aplicación y base de datos.
- Red interna para backend y MongoDB; la base de datos no se publica directamente a Internet.
- Publicación del frontend/punto de entrada web mediante el puerto configurado o un reverse proxy HTTPS del host.
- Volúmenes nombrados o rutas persistentes explícitas para MongoDB, archivos y paquetes.
- Configuración y secretos fuera de las imágenes y del repositorio.
- Healthchecks/readiness para dependencias y aplicación.
- Imágenes identificadas por versión y, para releases reproducibles, digest.

#### Qué no se incluye en el perfil inicial

- Kubernetes, Docker Swarm o un clúster multi-host.
- Alta disponibilidad automática o failover entre nodos.
- MongoDB sharded cluster.
- Dependencia obligatoria de LVM, ZFS, Btrfs o snapshots del proveedor.
- Orquestación de backup basada en características específicas de un proveedor cloud.
- Actualización automática del sistema operativo, Docker Engine o dependencias globales.

Estas capacidades podrán evaluarse si aparecen requisitos concretos; no forman parte del mínimo de una instalación single-instance.

#### Persistencia y volúmenes

Compose permite declarar volúmenes persistentes y montarlos en los servicios que los necesitan. El ciclo de vida de un contenedor debe permanecer separado del ciclo de vida de esos volúmenes: recrear o actualizar un servicio no debe eliminar sus datos.

Para Lite se deben identificar lógicamente, como mínimo, los almacenes siguientes:

| Almacén lógico | Contenido | Regla |
|---|---|---|
| MongoDB | Datos, índices, metadatos y registros | Persistencia dedicada; backup/restauración coordinado con el resto. |
| Archivos | Contenido binario de usuario y datos generados | Persistencia dedicada; conservar permisos y estructura. |
| Paquetes | ZIP/artefactos instalados y versiones almacenadas | Persistencia dedicada; coherencia con el registro en MongoDB. |
| Configuración/secretos | Configuración no secreta y material secreto | No incluir secretos en imagen ni repositorio; protegerlos y respaldarlos según política separada. |

Los nombres físicos y rutas definitivos se decidirán en la especificación de implementación. No se copiarán automáticamente los nombres de volúmenes de Bee Cuore, porque pertenecen a su despliegue y podrían no corresponder al diseño final de Lite.

Docker documenta el montaje de volúmenes en contenedores auxiliares para copiar y restaurar datos. Es una capacidad de transporte, no una garantía de consistencia de la aplicación o de MongoDB. La consistencia debe proporcionarla el coordinador de backup descrito en la sección 10.10.

#### Requisitos mínimos del host: pendientes de medición

No se fijan todavía valores de CPU, RAM, disco, distribución Linux, versión mínima de Docker ni tamaño máximo de instalación. Se definirán a partir de:
- baseline tecnológica que se adopte para Lite;
- consumo medido de backend, frontend y MongoDB;
- tamaño y crecimiento esperado de archivos y paquetes;
- espacio temporal requerido para backup, actualización y restauración;
- limitaciones reales del VPS objetivo.

La compatibilidad con el VPS no se inferirá a partir de la etiqueta de una imagen ni de la configuración de Bee Cuore. Requiere auditoría del host y prueba del stack exacto.

#### Alternativas futuras

Una instalación nativa sin contenedores podría reducir dependencias de Docker, pero aumentaría el trabajo de instalación, aislamiento de servicios y soporte de entornos heterogéneos. No se justifica mantener dos perfiles en v1 sin una necesidad concreta.

Un despliegue multi-host u orquestado resolvería problemas de escala/alta disponibilidad que no son requisitos actuales del perfil inicial. Lite sigue siendo single-tenant aunque opere varias réplicas; single-tenant no significa single-instance ni limita el número de localizaciones.

**Estado:** propuesta de arquitectura portable; el dimensionamiento y la elección de servicios gestionados quedan deliberadamente abiertos.

### 3.1.2 Evolución de despliegue: desde instalación pequeña hasta cloud escalable

El objetivo de Lite no es quedar ligado a un VPS ni a una topología de un solo servidor. La primera instalación puede ejecutarse con pocos recursos, pero las responsabilidades y los límites entre componentes deben permitir evolucionar hacia infraestructura escalable en AWS, Azure u otro proveedor compatible.

**Principio:** portabilidad de aplicación y datos; adaptación mediante perfiles de infraestructura, no mediante forks del producto.

#### Etapas de despliegue

| Etapa | Topología orientativa | Objetivo |
|---|---|---|
| Inicial | Compose en un host | Instalación económica, simple de operar y adecuada para una organización pequeña. |
| Crecimiento | Servicios separados y almacenamiento externo/gestionado cuando aporte valor | Escalar o dimensionar por separado frontend, backend, base de datos y almacenamiento. |
| Cloud escalable | Contenedores en un servicio de orquestación gestionado, base de datos gestionada o clúster soportado, almacenamiento de objetos y servicios de red gestionados | Aumentar capacidad, disponibilidad y operación sin cambiar el contrato funcional de Lite. |

Estas etapas describen una ruta posible, no una obligación de implementar todas las topologías ni de soportar cualquier servicio administrado desde v1.

#### Requisitos arquitectónicos para conservar esa evolución

1. **Backend sin estado local obligatorio:** sesiones, colas, locks, cachés y coordinación que deban compartirse entre réplicas no pueden depender exclusivamente de memoria local del proceso. Si se usa almacenamiento temporal local, debe declararse como efímero.
2. **Archivos desacoplados del contenedor:** el dominio de archivos debe consumir una interfaz de almacenamiento, no depender de rutas locales codificadas. La primera implementación puede usar filesystem persistente; una implementación posterior podrá usar almacenamiento de objetos compatible.
3. **Paquetes desacoplados del host:** el registro y la resolución de artefactos deben operar mediante un contrato de almacenamiento durable. Los paquetes instalados no deben existir únicamente en el filesystem efímero de una réplica.
4. **Base de datos detrás de una configuración de conexión:** la aplicación no debe asumir que MongoDB vive en el mismo host ni que su dirección es un nombre fijo de Compose. La topología y las credenciales se configuran externamente.
5. **Configuración y secretos externos:** las imágenes son inmutables y no contienen secretos ni configuración específica del entorno. Cada entorno inyecta su configuración mediante un mecanismo seguro.
6. **Procesos de fondo coordinados:** jobs, schedulers y workers deben soportar múltiples instancias sin ejecutar dos veces trabajo no duplicable. Se reutilizan los contratos de durabilidad, leases e idempotencia definidos por el motor de módulos y la operación del core.
7. **Migraciones serializadas:** un despliegue con varias réplicas no debe permitir que cada instancia ejecute independientemente las migraciones. Se conserva un coordinador único y exclusivo de migraciones del core.
8. **Readiness y cierre ordenado:** las instancias deben indicar si pueden recibir tráfico, dejar de recibirlo antes de terminar y completar o liberar trabajo en curso.
9. **Compatibilidad de runtime:** la imagen y el contrato de ejecución deben ser reproducibles e identificables por digest; no se debe reconstruir un artefacto diferente para cada entorno.
10. **Observabilidad externa:** logs, métricas y trazas deben poder recopilarse fuera del filesystem efímero de cada contenedor, sin incluir secretos.

#### Límites que deben mantenerse explícitos

- Single-tenant es el modelo de producto de Lite; no significa single-instance obligatorio.
- Una organización puede utilizar varias réplicas de frontend/backend sin convertirse por ello en una plataforma multi-tenant.
- Escalar horizontalmente requiere resolver concurrencia, estado compartido, sesiones, jobs y almacenamiento; aumentar el número de contenedores por sí solo no garantiza escalabilidad.
- La base de datos puede seguir siendo un cuello de botella independiente y requiere su propia estrategia de capacidad, disponibilidad y recuperación.
- No se debe imponer Kubernetes como requisito de instalación inicial. El empaquetado y los contratos deben evitar dependencias exclusivas de Compose para que una futura plataforma de orquestación sea viable.

#### Servicios gestionados: criterios, no selección anticipada

AWS y Azure ofrecen familias de servicios para ejecutar contenedores, bases de datos y almacenamiento de objetos. La selección concreta se hará cuando se defina el perfil cloud, comparando compatibilidad MongoDB, persistencia, red privada, backups, recuperación, costes, región, portabilidad y dependencia del proveedor.

No se establece ahora que Lite deba usar un servicio concreto de AWS o Azure, ni se afirma que cualquier MongoDB administrado sea equivalente a una instalación autogestionada. Las capacidades específicas de cada servicio deberán contrastarse antes de elegirlo.

#### Decisiones pendientes

- Si el perfil inicial oficial será Compose y qué límites tendrá.
- Qué interfaces de almacenamiento se implementan desde v1 y cuáles se mantienen como extensión futura.
- Qué mecanismo externo de sesión/estado compartido se requiere cuando existan varias réplicas.
- Qué estrategia de workers y scheduler soportará varias instancias.
- Qué topologías MongoDB se soportarán y cuáles son responsabilidad del operador cloud.
- Qué proveedores y servicios se certifican primero.
- Qué objetivos de disponibilidad, RPO/RTO y coste justifican cada etapa.

**Criterio de aceptación arquitectónico:** la aplicación no debe necesitar cambios de dominio para pasar de una instancia a varias; las diferencias deben quedar en adaptadores, configuración, infraestructura y procedimientos operativos. Esto deberá demostrarse con pruebas de despliegue cuando comience la implementación.

Referencias oficiales para evaluar perfiles cloud (no constituyen una selección de proveedor):

- AWS, *Building a Containerized and Scalable Web Application on AWS*: https://docs.aws.amazon.com/solutions/building-a-containerized-and-scalable-web-application-on-aws/
- AWS, *Amazon ECS documentation*: https://aws.amazon.com/documentation-overview/ecs/
- Microsoft Azure, *Azure Container Apps overview*: https://learn.microsoft.com/en-us/azure/container-apps/overview
- Microsoft, *Architecture best practices for Azure Container Apps*: https://learn.microsoft.com/en-us/azure/well-architected/service-guides/azure-container-apps
- MongoDB, *Atlas multi-cloud database service*: https://www.mongodb.com/docs/atlas/

Estas plataformas muestran que existe una ruta de crecimiento basada en contenedores administrados y servicios de datos/almacenamiento gestionados. Sus capacidades, límites, disponibilidad regional y costes son específicos de cada servicio y deberán compararse antes de adoptar uno.




Referencias oficiales utilizadas para este perfil:

- Docker Compose, *Use Compose in production*: https://docs.docker.com/compose/how-tos/production/
- Docker Engine, *Volumes*: https://docs.docker.com/engine/storage/volumes/
- Docker Compose, *Volumes reference*: https://docs.docker.com/reference/compose-file/volumes/


### 3.2 Configuración previa

Antes de arrancar se validarán:
- variables obligatorias y formato;
- secretos aleatorios con longitud/entropía suficiente;
- claves de cifrado necesarias para datos persistidos;
- configuración de base de datos y conectividad;
- puertos libres y reverse proxy;
- permisos y espacio disponible en volúmenes;
- dominio, HTTPS y orígenes permitidos, si aplican.

Los valores de credenciales del Owner pertenecen a la especificación de identidad. El instalador solo debe entregar al bootstrap de identidad la configuración validada, sin crear usuarios ni interpretar roles por su cuenta.

### 3.3 Secuencia de instalación

1. Comprobar requisitos del host y versiones de Docker/Compose si se usa ese perfil.
2. Validar configuración sin imprimir secretos.
3. Preparar volúmenes/directorios persistentes.
4. Iniciar la base de datos y esperar su readiness real.
5. Iniciar la API y esperar healthcheck.
6. Ejecutar el bootstrap coordinado definido por [identidad](../../01-architecture/identity-and-accounts.md) y [modelo Tenant](../../01-architecture/tenant-model.md): un Tenant real, organización vinculada, localizaciones iniciales si se configuran, Global Account Owner y TenantMembership Owner.
7. Iniciar frontend y comprobar disponibilidad.
8. Verificar conectividad web/API, versión instalada y estado de migraciones.
9. Mostrar resumen sin credenciales ni tokens.

La operación debe ser idempotente: reejecutarla no duplica datos, no reinicia credenciales y no reinicializa una instalación existente.

## 4. Datos persistentes y configuración recuperable

El inventario debe declarar explícitamente qué se persiste y cómo se recupera.

| Categoría | Ejemplos | Tratamiento |
|---|---|---|
| Base de datos | Global Accounts, credenciales/sesiones, Tenant único, organización, localizaciones, memberships, preferencias, configuración, auditoría y datos de módulos | Backup lógico o físico consistente, según tecnología |
| Archivos | documentos, adjuntos, imágenes y contenido privado | Backup de volumen/almacenamiento |
| Paquetes | paquetes de módulos instalados y versiones almacenadas | Backup de artefactos y metadatos asociados |
| Secretos | claves de cifrado, JWT y credenciales de servicios | Backup cifrado separado y controlado |
| Configuración | variables de entorno, dominio, proxy, límites y parámetros | Exportación segura, sin exponer secretos |
| Código e imágenes | versión exacta de aplicación y artefactos de despliegue | Identificar por tag/digest y commit |

La base de datos no es el único dato persistente. Restaurar solo MongoDB puede dejar referencias a archivos, claves o paquetes que ya no existen; restaurar solo volúmenes de archivos puede producir el caso inverso.

Las claves de cifrado son especialmente críticas: perderlas puede hacer irrecuperables credenciales y datos cifrados aunque el backup de base de datos esté intacto. No se deben guardar en el mismo repositorio ni en el mismo medio sin protección que los datos cifrados.

## 5. Backup

### 5.1 Requisitos

El sistema operativo de Lite debe ofrecer un procedimiento de backup que:
- identifique la instalación y versión;
- capture todos los almacenes persistentes necesarios;
- mantenga consistencia entre base de datos y archivos;
- genere manifiesto con fecha, versión, componentes, tamaños y checksums;
- cifre el backup antes de transferirlo fuera del servidor;
- aplique retención configurable;
- registre resultado y errores sin secretos;
- permita verificar el artefacto antes de considerarlo válido.

Si los datos cambian mientras se respalda, la solución debe utilizar snapshot/pausa/ventana consistente o documentar una estrategia que evite combinar estados incompatibles.

### 5.2 Destino y retención

Los backups deben copiarse fuera del host de producción. Una copia en el mismo VPS o volumen no constituye recuperación ante pérdida del servidor.

La política de Lite debe decidir:
- destinos admitidos (local, almacenamiento remoto compatible o ambos);
- cifrado en reposo y durante transferencia;
- retención diaria/semanal/mensual;
- límites de espacio y alertas;
- protección frente a borrado o ransomware;
- quién puede iniciar, descargar, restaurar o eliminar backups.

No se presupone que Lite vaya a incluir desde v1 una interfaz de backup en la aplicación; puede comenzar con procedimientos operativos automatizables, siempre que sean verificables.

### 5.3 Cobertura mínima

Un backup completo debe incluir, o referenciar de forma recuperable:
- base de datos;
- archivos de usuario y datos generados;
- paquetes/versiones de módulos y metadatos necesarios;
- configuración de despliegue;
- secretos/claves imprescindibles, protegidos y con acceso separado;
- versión exacta de la aplicación y herramientas necesarias para restaurar.

No incluir contraseñas de usuarios en claro ni secretos en manifiestos/logs.

## 6. Restauración y recuperación del servicio

### 6.1 Restauración de prueba

La restauración de prueba debe ejecutarse primero en un entorno aislado:
1. verificar firma/checksum y descifrar con autorización;
2. identificar la versión de origen del backup;
3. desplegar una instancia compatible aislada;
4. restaurar base de datos y almacenes de archivos/paquetes;
5. restaurar las claves y configuración necesarias mediante el procedimiento seguro;
6. ejecutar verificaciones de integridad y consistencia;
7. comprobar login, lectura de archivos, módulos instalados y operaciones críticas;
8. registrar duración, errores y resultado.

Una restauración de prueba nunca debe sobrescribir producción.

### 6.2 Recuperación en producción

La recuperación real debe disponer de un runbook que:
- determine el incidente y el punto de recuperación elegido;
- detenga escrituras o ponga la aplicación en mantenimiento;
- conserve evidencia y datos dañados antes de reemplazarlos, cuando sea posible;
- restaure un conjunto consistente de base de datos, archivos, paquetes y secretos;
- arranque servicios en orden y valide readiness;
- compruebe integridad funcional antes de reabrir tráfico;
- registre qué backup se usó y qué pérdida de datos se acepta.

La restauración puede invalidar sesiones o credenciales creadas después del punto de backup. Debe definirse cómo se comunican estos efectos y cómo se revocan credenciales potencialmente comprometidas.

### 6.3 Objetivos de recuperación

Lite debe fijar explícitamente:
- **RPO:** pérdida máxima de datos tolerable, expresada en tiempo.
- **RTO:** tiempo objetivo para recuperar el servicio.

No se inventan cifras antes de conocer el perfil de instalación, el volumen de datos y los recursos de almacenamiento. Sin objetivos acordados no puede afirmarse que el backup cubre las necesidades operativas.

## 7. Actualización del producto

Una actualización del core es distinta de actualizar un módulo.

### 7.1 Procedimiento normal

1. Identificar versión actual, versión destino y commit/tag.
2. Leer notas de versión y requisitos de migración.
3. Comprobar compatibilidad de runtime, base de datos y configuración.
4. Verificar backup reciente y su resultado.
5. Descargar artefactos identificados por versión/digest.
6. Validar configuración y despliegue antes de cambiar servicios.
7. Aplicar migraciones de core en orden, con estado persistente.
8. Recrear servicios de aplicación sin borrar volúmenes.
9. Esperar readiness y comprobar versión efectiva.
10. Ejecutar smoke checks y validar datos/archivos.
11. Registrar resultado y conservar información suficiente para recuperación.

Las actualizaciones no deben ejecutar comandos destructivos de instalación limpia ni eliminar volúmenes.

### 7.2 Migraciones de datos del core

Las migraciones deben ser:
- versionadas y ordenadas;
- idempotentes o con control explícito de ejecución;
- observables y auditables;
- compatibles con el procedimiento de recuperación;
- probadas con datos representativos;
- diseñadas para no perder datos silenciosamente.

Una migración no reversible no debe tratarse como si bastara con volver a desplegar la imagen anterior. El plan debe indicar si se requiere restaurar backup, ejecutar una migración compensatoria o mantener compatibilidad hacia atrás.

### 7.3 Fallo de actualización

Si falla una actualización:
- no marcar la versión nueva como estable;
- conservar logs y estado de migración;
- no eliminar datos ni artefactos anteriores;
- determinar si es seguro volver al binario anterior;
- si la migración cambió el esquema de forma incompatible, restaurar el conjunto consistente o ejecutar el procedimiento de recuperación documentado;
- impedir que dos versiones incompatibles escriban simultáneamente.

El rollback de contenedores no equivale a rollback de datos. Ambos deben diseñarse y verificarse por separado.

## 8. Instalación limpia y reinicialización

La instalación limpia es una operación excepcional y potencialmente destructiva.

Requisitos:
- separar claramente instalación nueva de reinicialización;
- mostrar exactamente qué bases de datos, archivos, paquetes y configuraciones se eliminarán;
- exigir confirmación explícita y comprobar que el operador está en la instalación correcta;
- verificar nombres/identidad/etiquetas de volúmenes antes de eliminar;
- abortar si encuentra recursos inesperados;
- no eliminar secretos ni backups externos;
- registrar el resultado sin imprimir datos sensibles.

No se debe ofrecer un único comando ambiguo que pueda confundirse con una actualización. La operación de reinicialización no se ejecutará como consecuencia de un fallo de arranque o de migración.

## 9. Salud, diagnóstico y observabilidad

El despliegue debe diferenciar:
- **liveness:** el proceso está vivo y no está bloqueado;
- **readiness:** puede atender tráfico de forma segura;
- **dependencias:** base de datos y servicios imprescindibles están disponibles;
- **estado de migraciones:** no hay migración crítica pendiente o fallida;
- **estado de almacenamiento:** espacio y volúmenes disponibles;
- **versión:** build, commit y schema version.

Los healthchecks no deben exponer secretos, datos de usuarios, URI de conexión ni detalles internos sensibles. Debe haber logs estructurados con correlación y límites de retención/rotación. Las alertas operativas deben cubrir, como mínimo, caída de servicios, disco próximo a llenarse, errores repetidos, fallos de backup y fallos de actualización.

## 10. Auditoría de Bee Cuore en `agente-dos`

### 10.1 Compose y persistencia

El `docker-compose.yml` de la rama auditada define MongoDB, API y frontend, con volúmenes Docker separados:
- `bee_core_mongodb_data`;
- `bee_core_files`;
- `bee_core_plugins`.

MongoDB y API no publican puertos de host en el overlay de producción. El backend tiene healthcheck HTTP en `/health`; la web depende de que la API esté saludable. La configuración de producción publica el frontend en un puerto dedicado para un reverse proxy externo.

### 10.2 Instalación limpia

`instalacion-limpia.sh`:
- exige `.env`;
- rechaza cambios locales en archivos versionados;
- actualiza checkout desde `origin/main`;
- valida Compose y la versión de MongoDB esperada;
- construye imágenes;
- valida etiquetas de los tres volúmenes antes de eliminarlos;
- detiene servicios, elimina volúmenes validados y arranca de nuevo;
- espera healthchecks de MongoDB/API y estado running del frontend.

Es un procedimiento deliberadamente destructivo. No es el flujo de actualización normal.

### 10.3 Actualización normal

La guía `docs/mongodb-9-angular22-deployment.md` describe una actualización que conserva volúmenes: actualiza código, valida Compose, construye imágenes y recrea servicios. Advierte no usar limpieza de volúmenes ni borrar archivos locales como `.env`, secretos o artefactos.

### 10.4 Backup/restore observado y brecha

`docs/mvp-deployment.md` incluye ejemplos de `mongodump` y restauración en una base de datos separada para una prueba. También recomienda cifrado, copia off-site, retención y pruebas de restore.

**Brecha detectada:** los ejemplos de backup/restore descritos se centran en MongoDB, mientras Compose mantiene también volúmenes separados para archivos y paquetes de plugins. La guía no demuestra un procedimiento completo y coordinado de respaldo/restauración de los tres volúmenes ni de las claves de cifrado. Tampoco se encontró en los archivos auditados un plan automatizado integral con retención y restore drill completo. Lite no debe declarar backup completo basándose únicamente en un dump de MongoDB.

### 10.5 Límites de la evidencia

La documentación de despliegue de Bee Cuore contiene referencias a diferentes momentos y perfiles. La guía MongoDB/Angular describe una configuración concreta y el instalador fija una rama; no se deben generalizar sus comandos, versiones ni rutas a Lite sin validar su propio stack. Esta auditoría no ejecutó scripts, Compose, backups ni restauraciones.

## 10.6. Auditoría ampliada: almacenamiento y secretos

La inspección de los servicios confirma que el volumen de archivos no es una copia derivable de MongoDB:

- src/plugins/files/files.plugin.ts almacena el contenido binario en filesystem bajo BEE_FILES_DIR (por defecto /data/bee-files).
- La ruta se particiona por Tenant mediante un identificador derivado con SHA-256; los nombres de archivo se almacenan en metadatos MongoDB (tenant_files).
- El fichero se escribe con creación exclusiva y permisos 0600; el registro MongoDB conserva tamaño, checksum, storage key, tenant y otros metadatos.
- Recuperar la colección tenant_files sin recuperar el volumen produce referencias a contenido ausente. Recuperar el volumen sin sus metadatos produce contenido huérfano.
- Los paquetes ZIP instalados se almacenan bajo BEE_PLUGIN_PACKAGES_DIR (por defecto /data/bee-plugins) y su registro/versiones se mantienen en MongoDB. Deben recuperarse en conjunto.

La configuración de producción y el arranque utilizan varias claves distintas, no una única clave universal:

| Variable | Uso observado | Consecuencia operativa |
|---|---|---|
| JWT_SECRET | Firma/verificación de tokens y contexto de sesión | Cambiarla puede invalidar sesiones/tokens; debe tratarse como secreto de continuidad. |
| AUTH_MFA_ENCRYPTION_KEY | Cifrado de secretos MFA | Sin la clave correcta no se recuperan los secretos MFA cifrados. |
| MCP_CREDENTIALS_ENCRYPTION_KEY | Credenciales de proveedores MCP | Obligatoria y validada como 32 bytes en Base64 canónico. |
| BEE_MAIL_ENCRYPTION_KEY | Cifrado AES-256-GCM de credenciales de correo | La pérdida impide descifrar credenciales almacenadas. |
| CLOUD_STORAGE_ENCRYPTION_KEY | Credenciales de almacenamiento cloud | Debe inventariarse y respaldarse si el módulo se usa. |
| BEE_PLUGIN_PUBLISHER_PUBLIC_KEY | Verificación de paquetes firmados | Debe conservarse la clave pública compatible con los paquetes restaurados. |

src/index.ts expone las rutas persistentes y carga varias de estas variables; src/core/environment.ts valida explícitamente las claves MFA y MCP. BEE_MAIL_ENCRYPTION_KEY se consume en el módulo de correo. La configuración de entorno debe versionarse como plantilla, pero los valores reales deben custodiarse como secretos recuperables y no incluirse en el manifiesto del backup.

No se debe asumir que rotar una clave es equivalente a cambiar una variable: si existen datos cifrados con la clave anterior, la rotación necesita un procedimiento de descifrado/re-cifrado o conservación controlada de claves históricas.

## 10.7. Auditoría ampliada: migraciones del core

En el árbol inspeccionado no se identificó un runner general de migraciones versionadas para el core comparable al contrato de migraciones de módulos. Sí se observan tareas de inicialización/migración ejecutadas por plugins durante su initialize, por ejemplo:

- src/plugins/organizations/organizations.plugin.ts crea índices y realiza backfills de slugs públicos y memberships durante el arranque.
- src/plugins/files/files.plugin.ts crea índices y reconstruye registros de uso de almacenamiento a partir de tenant_files cuando faltan.
- El core dispone de un runner específico para migraciones de módulos (src/core/plugin-migrations.ts), pero no debe confundirse con un coordinador de migraciones del esquema global de Lite.

Esto deja una decisión arquitectónica importante para Lite: las migraciones del core necesitan un registro global, independiente del lifecycle de módulos, con versión origen/destino, checksum, estado, exclusión mutua, estrategia de reintento, precondiciones y resultado. Los backfills grandes deben poder reanudarse por lotes y reportar progreso; no conviene ejecutar una transformación masiva no acotada en cada arranque.

Una migración de core no se considerará reversible solo porque exista un binario anterior. Cada migración debe declarar una de estas estrategias: compatible hacia atrás, compensable, restauración obligatoria o irreversible con preflight/backup y ventana de mantenimiento. Si falla a mitad, el sistema debe quedar en estado explícito de mantenimiento/recuperación y no aceptar escrituras con una versión incompatible.

Implicación: antes de fijar el mecanismo de actualización de Lite, hay que decidir si el core migrará con un ejecutor integrado en el backend o con una herramienta/CLI de mantenimiento. En ambos casos debe existir el mismo registro persistente y no debe depender del arranque normal de cada plugin.

## 10.8. Contrato propuesto de migraciones del core para Lite

Esta sección convierte la brecha anterior en una propuesta concreta. Es una especificación de Lite, no una afirmación de que Bee Cuore ya disponga de este mecanismo.

### 10.8.1. Responsabilidad y límites

El core de Lite tendrá un único coordinador de migraciones globales. Será responsable de cambios en el esquema y datos compartidos del producto, incluidas colecciones base y transformaciones transversales. No ejecutará migraciones internas de módulos ni sustituirá el contrato de migraciones del motor de módulos.

El coordinador será invocado por el proceso de actualización/mantenimiento antes de habilitar tráfico de escritura con la nueva versión. El arranque ordinario del servidor no debe iniciar transformaciones de datos de forma implícita. Puede comprobar el estado y bloquear readiness si la versión desplegada requiere migraciones pendientes.

### 10.8.2. Descriptor de migración

Cada migración será un artefacto versionado, inmutable una vez publicado, con al menos:

| Campo | Propósito |
|---|---|
| id | Identificador único estable, ordenable y no reutilizable. |
| productVersion | Versión del core que introduce la migración. |
| description | Explicación breve del cambio. |
| checksum | Hash del contenido/descriptor para detectar modificaciones posteriores. |
| dependencies | IDs de migraciones que deben haberse completado antes. |
| sourceSchema / targetSchema | Rango o versión de esquema esperado y resultante. |
| executionMode | transaction, resumable-batch o maintenance-window. |
| compatibility | backward-compatible, forward-compatible o incompatible. |
| recoveryStrategy | retry-safe, compensating, restore-required o irreversible. |
| preflight | Comprobaciones que deben pasar antes de modificar datos. |
| timeout / batchSize | Límites operativos cuando aplique. |

Los IDs y checksums publicados no se alteran para corregir una migración ya distribuida. Una corrección se publica como una nueva migración compensatoria o sucesora.

### 10.8.3. Registro persistente

El coordinador mantendrá una colección global, por ejemplo core_migrations, independiente de las colecciones del motor de módulos. Por cada migración registrará:

- id, checksum, versión de producto y versiones de esquema de origen/destino;
- estado: pending, preflight, running, completed, failed, compensating, recovery_required o skipped_by_policy;
- inicio, fin, duración, contador de intentos y último heartbeat;
- versión/build del proceso ejecutor y propietario del lease;
- checkpoint/progreso para migraciones por lotes;
- código de error y referencia a logs redactados, nunca secretos ni datos personales;
- resultado de compensación o identificador del backup requerido.

El registro es la fuente de verdad para decidir qué falta ejecutar. La presencia de una colección o índice no sustituye el estado versionado, salvo que una migración de adopción documentada lo compruebe explícitamente.

### 10.8.4. Exclusión mutua y concurrencia

- Solo un ejecutor puede mantener el lease global de migraciones de core por instalación.
- El lease tendrá expiración, heartbeat y propietario identificable; un proceso caído no bloqueará la instalación indefinidamente.
- Antes de reanudar tras perder el lease, el nuevo ejecutor verificará el estado persistido y la seguridad del checkpoint.
- Mientras exista una migración incompatible o un estado recovery_required, readiness de escritura permanecerá cerrado.
- No se permitirá que dos versiones del core ejecuten migraciones o escriban con contratos de esquema incompatibles.

### 10.8.5. Flujo de ejecución

1. **Descubrimiento:** cargar el catálogo de migraciones incluido en el artefacto de destino y validar IDs, dependencias, orden y checksums.
2. **Compatibilidad:** comprobar versión actual, schema version, versión mínima de origen y que no existan migraciones fallidas sin resolver.
3. **Preflight:** verificar conectividad, espacio, índices/constraints previos, permisos, dependencias y backup válido cuando la estrategia lo exija.
4. **Adquisición:** obtener el lease exclusivo y registrar el intento.
5. **Ejecución:** aplicar la migración en el modo declarado; persistir progreso antes de avanzar checkpoints de lotes.
6. **Verificación:** comprobar invariantes, conteos/checksums o consultas de validación definidas por la migración.
7. **Finalización:** marcar completed y avanzar la schema version global solo cuando todas las migraciones requeridas hayan terminado.
8. **Liberación:** cerrar el lease y devolver el control al orquestador de actualización.

El proceso debe ser determinista y emitir eventos estructurados de inicio, progreso, éxito y fallo. Los logs no incluirán documentos completos ni secretos.

### 10.8.6. Transacciones, lotes e idempotencia

- Usar transacción de base de datos cuando el cambio sea compatible con las capacidades reales del motor y el volumen lo permita.
- Para cambios grandes, usar lotes acotados, orden estable, checkpoint persistente y límites de tiempo/memoria.
- Cada lote debe poder repetirse sin duplicar ni perder cambios; el checkpoint solo avanza después de confirmar el lote.
- Si la operación no puede ser idempotente, debe aportar una compensación o exigir restauración antes de reintentar.
- Crear índices grandes debe contemplar impacto de carga, conflictos y verificación posterior; no se debe ocultar un fallo de índice como éxito de migración.
- No ejecutar un backfill masivo completo en cada arranque del backend.

### 10.8.7. Política ante fallos y recuperación

| Estrategia | Comportamiento |
|---|---|
| retry-safe | Registrar fallo, conservar checkpoint y permitir reintento controlado. |
| compensating | Ejecutar una migración compensatoria explícita y verificar el estado resultante. |
| restore-required | Detener escrituras y restaurar el conjunto consistente previo; no basta con volver a la imagen anterior. |
| irreversible | Exigir preflight, backup verificado, ventana de mantenimiento y aceptación explícita antes de comenzar. |

Un fallo nunca se marcará como completado ni se ignorará para permitir el arranque normal. Si no puede determinarse con certeza el estado de los datos, se marcará recovery_required y se requerirá intervención operativa.

El rollback de aplicación solo será permitido si la versión anterior es compatible con el esquema resultante y esa compatibilidad está declarada y probada. En caso contrario, se restaura base de datos, archivos, paquetes y secretos desde el mismo punto consistente, o se ejecuta una ruta de forward-fix aprobada.

### 10.8.8. Herramienta de mantenimiento y operación

Lite tendrá una interfaz de mantenimiento no interactiva y automatizable para consultar estado, validar preflight, ejecutar migraciones y verificar resultado. La forma final (CLI local o comando administrativo del servicio) queda pendiente de la decisión de despliegue, pero debe cumplir:

- ejecutarse con identidad local/operativa autorizada y privilegios mínimos;
- no exponer una ruta HTTP pública para ejecutar migraciones arbitrarias;
- soportar modo de solo lectura/preflight;
- devolver códigos de salida estables para automatización;
- ofrecer estado/progreso consultable y logs redactados;
- no aceptar IDs o scripts de migración suministrados por el usuario: solo migraciones incluidas y verificadas en el release;
- abortar de forma segura si hay otra actualización activa o el backup requerido no está verificado.

Comandos conceptuales (nombres sujetos a la interfaz final): status, preflight, migrate y verify. No se prescribe todavía una sintaxis CLI concreta.

### 10.8.9. Compatibilidad de releases

Cada release declarará:

- versión de aplicación y schema version que espera;
- schema versions que puede leer y escribir;
- si admite rolling deployment o exige parada completa;
- migraciones que incorpora y si alguna exige mantenimiento;
- última versión desde la que se permite actualización directa;
- si la versión anterior puede ejecutarse contra el esquema resultante.

Para Lite single-instance se prefiere una actualización controlada sin rolling deployment hasta que exista una necesidad real de alta disponibilidad. Si una migración rompe compatibilidad hacia atrás, el despliegue debe detener el tráfico de escritura entre la migración y la activación del nuevo core.

### 10.8.10. Criterios de aceptación específicos

- Una instalación nueva alcanza la schema version del release sin ejecutar migraciones dos veces.
- Una migración ya completada no se repite ni puede alterarse sin detectar checksum distinto.
- Dos ejecutores simultáneos no pueden modificar el esquema en paralelo.
- Una migración por lotes puede reanudarse desde un checkpoint consistente.
- Un fallo deja estado visible y bloquea readiness cuando no es seguro operar.
- El preflight detecta versión origen incompatible, backup requerido ausente y dependencias incumplidas.
- El rollback de binario se bloquea si el esquema no es compatible.
- Las migraciones de core no invocan ni duplican el lifecycle de migraciones de módulos.
- La actualización deja trazabilidad de versión anterior/nueva, migraciones y resultado.

### 10.8.11. Decisiones aún abiertas

1. Motor de base de datos y soporte real de transacciones/índices en el stack Lite.
2. Si el ejecutor será CLI local, proceso de mantenimiento dedicado o comando interno del backend.
3. Estrategia de releases: parada controlada de servicios frente a despliegue gradual.
4. Política de compatibilidad entre versiones y número de versiones de actualización directa soportadas.
5. Umbrales que obligan a backup completo y ventana de mantenimiento.
6. Política de retención del historial de migraciones y logs operativos.

## 10.9. Auditoría ampliada: publicación y actualización de releases

La guía `docs/mongodb-9-angular22-deployment.md` de Bee Cuore documenta una actualización conservando persistencia: fetch/switch/pull fast-forward, validación de Compose, pull de MongoDB, build de backend y web, recreación de servicios y comprobación posterior de estado/logs. El procedimiento evita explícitamente `down -v` y advierte conservar `.env`, `secrets/` y `artifacts/`.

La misma guía separa CI de verificación operativa en VPS: CI valida builds/pruebas/componentes definidos por workflows, pero no ejecuta el instalador destructivo ni demuestra por sí sola el comportamiento real en producción. Esta separación debe mantenerse en Lite.

El `package.json` inspeccionado declara versión `0.3.1`, scripts de build, check y test, y una tarea `build:plugin-packages` que construye remotes y paquetes. Esto describe versionado del paquete npm y artefactos de módulos, pero no define por sí mismo un proceso completo de release del producto core. No se encontró en la evidencia revisada un contrato formal de artefactos inmutables de release, promoción entre canales ni política de firma/verificación de imágenes del core.

### 10.9.1. Principios de release para Lite

- Una release publicada es inmutable: mismo identificador no puede apuntar a contenido distinto.
- La versión de producto, commit de origen, schema version, digest de imágenes y checksums de artefactos deben quedar vinculados en un manifiesto de release.
- El despliegue no debe actualizarse desde una rama Git mutable en producción. Debe consumir un release identificado (tag firmado o artefactos inmutables por digest).
- La promoción de una release entre canales/entornos no reconstruye artefactos; promueve exactamente los mismos digests ya validados.
- El frontend y backend que forman una release deben ser compatibles y desplegarse como una unidad lógica.
- La imagen de base de datos no se actualiza automáticamente por el mero hecho de publicar una nueva versión de la aplicación; su actualización tiene compatibilidad y runbook propios.
- Los paquetes de módulos conservan su propio lifecycle y no se reconstruyen ni reinstalan como efecto colateral de actualizar el core.

### 10.9.2. Manifiesto mínimo de release

| Campo | Uso |
|---|---|
| releaseVersion | Versión pública e inmutable del producto. |
| sourceCommit | Commit exacto del repositorio. |
| buildDate | Fecha de generación del artefacto. |
| backendImage / frontendImage | Referencias completas con digest, no solo tags mutables. |
| schemaVersion | Versión del esquema que requiere/proporciona el core. |
| supportedUpgradeFrom | Versiones de origen permitidas para actualización directa. |
| migrationSet | IDs y checksums de migraciones incluidas. |
| runtimeMatrix | Versiones compatibles de runtime y dependencias externas. |
| artifacts | Checksums/tamaños de cada artefacto distribuido. |
| provenance | Evidencia del workflow/build que produjo los artefactos. |
| signature | Firma verificable del manifiesto o mecanismo equivalente de confianza. |

El manifiesto no contiene secretos, credenciales ni configuración específica de una instalación.

### 10.9.3. Pipeline de publicación

1. Validar formato de versión, estado del repositorio y commit fuente.
2. Ejecutar CI requerido: lint/check, tests, builds, validación de contratos y pruebas de despliegue pertinentes.
3. Construir imágenes y artefactos una sola vez; generar digests y checksums.
4. Ejecutar pruebas de arranque, health/readiness y migración sobre una base de datos representativa.
5. Generar el manifiesto con sourceCommit, schemaVersion, migraciones y matriz de compatibilidad.
6. Firmar el manifiesto y asociar evidencia de procedencia del build.
7. Publicar artefactos inmutables y notas de versión.
8. Promover los mismos digests por los entornos aprobados; no reconstruir al promover.

Una release no se publica como estable si falta el manifiesto, no puede verificarse su integridad, hay migraciones sin estrategia de recuperación o falla una comprobación obligatoria.

### 10.9.4. Flujo de actualización de una instalación

**A. Descubrimiento y preflight**
- Obtener el manifiesto de release desde una fuente autenticada.
- Verificar firma, procedencia, checksums y digests antes de descargar/activar.
- Leer versión actual, schema version, estado de migraciones y espacio disponible.
- Comprobar `supportedUpgradeFrom`, runtime, base de datos, configuración y dependencias.
- Detectar operaciones en curso, mantenimiento, backups incompletos y errores anteriores no resueltos.
- Calcular si la release requiere mantenimiento, parada completa o migración incompatible.

**B. Protección previa**
- Crear backup coordinado cuando la matriz de migración lo exija; la política inicial recomendada es exigir backup verificado antes de toda migración incompatible o irreversible.
- Confirmar que claves y configuración necesarias para descifrar/restaurar están recuperables.
- Guardar estado anterior: release, digests, schema version, migraciones completadas y configuración no secreta.
- No comenzar si el backup o la verificación de artefactos falla.

**C. Preparación y activación**
- Descargar imágenes por digest y validar espacio, configuración y permisos.
- Entrar en modo mantenimiento cuando la migración lo requiera y detener escrituras.
- Ejecutar el coordinador de migraciones del core definido en 10.8.
- Activar backend/frontend compatibles como unidad lógica, sin tocar volúmenes persistentes.
- Esperar readiness de dependencias y del core; comprobar release/digest/schema version efectivos.

**D. Validación y cierre**
- Ejecutar smoke checks internos de autenticación, lectura/escritura controlada, archivos y estado del motor de módulos.
- Verificar que no hay migraciones pendientes/fallidas ni errores críticos nuevos.
- Registrar resultado, tiempos, release anterior/nueva, backup asociado y operador/proceso.
- Reabrir tráfico solo si todas las comprobaciones obligatorias pasan.
- Conservar artefactos anteriores y logs de actualización según la retención definida.

### 10.9.5. Matriz de recuperación

| Punto de fallo | Respuesta segura |
|---|---|
| Verificación de release falla | Abortar antes de cambiar servicios; mantener release actual. |
| Preflight o backup falla | No iniciar migraciones ni activar release. |
| Migración retry-safe falla | Mantener mantenimiento si hay riesgo, reintentar mediante coordinador y checkpoint. |
| Migración compensable falla | Ejecutar compensación definida; verificar antes de reabrir tráfico. |
| Migración restore-required/irreversible falla | No hacer rollback de imagen a ciegas; restaurar conjunto consistente o aplicar forward-fix autorizado. |
| Backend nuevo no alcanza readiness antes de migrar datos | Volver al servicio anterior si el esquema sigue intacto y compatibilidad está confirmada. |
| Backend nuevo falla después de migración compatible hacia atrás | Volver a versión anterior solo si el manifiesto declara compatibilidad y los smoke checks la confirman. |
| Backend nuevo falla después de migración incompatible | Mantener mantenimiento; recuperación de datos o forward-fix según runbook. |
| Frontend no coincide con backend | No reabrir tráfico; activar pareja de artefactos compatible. |
| Pérdida/corrupción de almacén persistente | Restaurar base de datos, archivos, paquetes y secretos desde el mismo punto consistente. |

### 10.9.6. Concurrencia y seguridad operacional

- Una instalación solo admite una operación de actualización activa; el bloqueo debe ser persistente y recuperable ante caída del operador.
- El operador debe ser autorizado y la operación quedar auditada, incluyendo preflight, inicio, etapas, resultado y recuperación.
- Los comandos de actualización deben validar la identidad de la instalación y el proyecto/volúmenes objetivo antes de operar.
- No ejecutar `git pull` de una rama mutable, `docker compose down -v`, `docker volume prune`, `git clean` ni borrado genérico de directorios como parte de una actualización normal.
- No descargar ni ejecutar scripts de actualización no autenticados.
- Los logs deben redactar tokens, contraseñas, variables sensibles, URI de conexión y datos de usuario.
- La operación debe poder reanudarse o terminar en estado explícito; nunca dejar la instalación aparentemente saludable con una actualización parcial.

### 10.9.7. Canales y compatibilidad

Para Lite v1 se propone un único canal estable, con releases explícitas y sin actualización automática silenciosa. Los canales preview/beta solo se incorporarán cuando exista capacidad de soporte y pruebas diferenciadas.

Cada release indicará si admite actualización directa desde la versión instalada. Si no, el operador deberá seguir una ruta de actualización intermedia explícita; no se inferirán saltos compatibles por comparación semver.

### 10.9.8. Criterios de aceptación

- Un release puede verificarse offline con su manifiesto, firma y checksums.
- Dos entornos pueden recibir los mismos digests, sin reconstrucción entre promociones.
- El preflight rechaza versión origen no soportada, runtime incompatible, artefactos alterados y backup requerido ausente.
- La actualización normal no elimina ni recrea volúmenes de datos.
- Solo existe una actualización activa por instalación.
- Una migración incompatible impide reabrir escrituras antes de completar la nueva versión.
- Los fallos en cada etapa tienen un resultado definido y no producen rollback de datos implícito.
- El estado final identifica versión, commit, digests, schema version y migraciones aplicadas.
- CI, publicación de artefactos y verificación operativa se registran como evidencias distintas.

### 10.9.9. Decisiones aún abiertas

1. Estrategia de versionado (SemVer u otra) y política de prereleases.
2. Registro de contenedores/artefactos y retención de releases anteriores.
3. Mecanismo de firma/verificación de manifiestos e imágenes.
4. Qué pruebas CI son bloqueantes para publicar una release estable.
5. Política de backup obligatorio por clase de migración y tamaño de instalación.
6. Actualización manual asistida frente a actualización programada por el operador.
7. Duración de mantenimiento y ventanas aceptables según perfil de instalación.


## 10.10. Contrato propuesto de backup coordinado para Lite

Esta sección concreta la brecha detectada en 10.4 y 10.6. Define cómo obtener un punto de recuperación coherente entre MongoDB, archivos, paquetes y secretos. Es un contrato propuesto para Lite; no implica que exista implementación ni que el procedimiento haya sido probado.

### 10.10.1. Unidad de recuperación

Un backup recuperable no es un conjunto de copias independientes. Debe representar un único punto lógico de la instalación e incluir:

- **Base de datos:** datos de negocio, metadatos de archivos, registro/versiones de módulos, configuración y estados operativos necesarios.
- **Archivos:** contenido binario y estructura persistida referenciada desde la base de datos.
- **Paquetes:** artefactos instalados y versiones exactas que correspondan a los registros de la base de datos.
- **Configuración:** configuración no secreta necesaria para reconstruir servicios, rutas, límites y dependencias.
- **Secretos:** claves y credenciales imprescindibles para descifrar los datos restaurados, empaquetadas y cifradas mediante un mecanismo de custodia separado.
- **Identidad del software:** release/digests, schema version y versión del formato de backup.

La unidad debe tener un identificador único de backup y un manifiesto que vincule todos sus componentes. Un dump de MongoDB, una copia del volumen de archivos o una exportación de paquetes aislada no se etiquetará como backup completo.

### 10.10.2. Consistencia entre almacenes

La consistencia se garantiza mediante un coordinador de backup, no confiando en que las copias secuenciales sean suficientemente próximas en el tiempo.

Flujo recomendado:

1. Adquirir un lease exclusivo de backup y comprobar que no existe una actualización, migración global o restauración activa.
2. Registrar el estado inicial: instalación, release, schema version, estado de migraciones y almacenes configurados.
3. Activar una barrera de escritura para operaciones que afecten a datos respaldados. Las nuevas escrituras se rechazan o esperan; las operaciones en curso terminan y se drenan.
4. Confirmar un punto de consistencia lógico y registrar su identificador/instante. Las referencias de MongoDB a archivos y paquetes deben corresponder al contenido que se va a capturar.
5. Capturar MongoDB y los almacenes de archivos/paquetes usando snapshots coordinados o una ventana de mantenimiento que mantenga la barrera hasta completar las capturas.
6. Capturar la configuración y el conjunto de secretos mediante el procedimiento seguro definido para la instalación.
7. Liberar la barrera solo cuando todos los componentes hayan quedado fijados en snapshots inmutables o copias completas independientes del origen.
8. Calcular checksums, tamaños y resultados de verificación; generar y sellar el manifiesto.
9. Publicar/mover el conjunto al destino final y confirmar su disponibilidad antes de marcarlo como completado.
10. Liberar el lease y registrar duración, resultado y cualquier advertencia.

No se debe afirmar que varios snapshots de volúmenes son atómicos por el mero hecho de ejecutarlos en una misma ventana. Si la tecnología de almacenamiento no ofrece snapshot atómico multi-volumen, la barrera de escritura debe mantenerse hasta que cada copia sea independiente y consistente. Si esto no puede garantizarse, el backup se marca incompleto.

Las operaciones de archivos y paquetes deben respetar la misma barrera o un protocolo de escritura versionado que permita demostrar qué objetos pertenecen al punto de consistencia. No se debe depender únicamente de timestamps aproximados.

### 10.10.3. Manifiesto y verificación

El manifiesto será versionado y no contendrá secretos. Como mínimo registrará:

| Campo | Propósito |
|---|---|
| backupId | Identificador único e inmutable del conjunto. |
| formatVersion | Versión del formato de backup y reglas de restauración. |
| createdAt | Inicio y finalización de la captura, con zona horaria UTC. |
| installationId | Identificador no secreto de la instalación de origen. |
| release | Versión, commit y digests de backend/frontend. |
| schemaVersion | Versión del esquema de core y estado de migraciones. |
| consistencyPoint | Identificador del punto lógico y método usado para congelar escrituras. |
| components | Inventario de base de datos, archivos, paquetes, configuración y bundle de secretos. |
| componentChecksums | Algoritmo, checksum, tamaño y ubicación lógica de cada componente. |
| encryption | Algoritmo/formato y referencia al mecanismo de custodia; nunca la clave en claro. |
| verification | Resultado y fecha de las verificaciones realizadas. |
| restoreRequirements | Versiones/herramientas mínimas y dependencias necesarias para restaurar. |

La verificación debe comprobar integridad criptográfica de cada componente, legibilidad del manifiesto, disponibilidad de los elementos referenciados y posibilidad de descifrado por un operador autorizado. Un checksum correcto demuestra integridad del artefacto, no consistencia funcional entre base de datos y filesystem.

Estados mínimos del backup: preparing, write_barrier, capturing, verifying, completed, failed e incomplete. Solo completed puede presentarse como backup válido; incomplete puede conservarse para diagnóstico, pero no se ofrece como punto de restauración garantizado.

### 10.10.4. Secretos y custodia

- Los secretos no se incluyen en el manifiesto ni en logs.
- El bundle de secretos se cifra con una clave de backup o mecanismo de envoltura independiente del host respaldado.
- La recuperación debe ser posible aunque el servidor original se haya perdido; no puede depender exclusivamente de una clave almacenada en ese mismo servidor.
- La autorización para descifrar debe estar separada del acceso ordinario a los datos.
- La pérdida de la clave de envoltura debe tratarse como pérdida potencial del backup de secretos.
- La rotación de claves debe conservar la capacidad de descifrar backups históricos durante su periodo de retención o definir una migración/re-envoltura verificable.
- Las claves públicas necesarias para verificar paquetes se conservan con el inventario; las claves privadas de firma no se exportan como parte de un backup ordinario salvo que exista un procedimiento de custodia explícito.

### 10.10.5. Restauración del conjunto

La restauración se realizará en una instalación aislada y compatible, siguiendo el manifiesto:

1. Verificar identidad, firma/integridad del manifiesto y checksums antes de modificar el destino.
2. Confirmar disponibilidad de la versión de software/herramientas compatible y del mecanismo autorizado para descifrar secretos.
3. Restaurar configuración base y preparar almacenes vacíos aislados.
4. Restaurar archivos y paquetes en ubicaciones temporales, validando checksums y estructura.
5. Restaurar la base de datos correspondiente al mismo consistencyPoint.
6. Restaurar las claves/secretos necesarios de forma segura, sin volcarlos a logs.
7. Verificar referencias cruzadas: metadatos de archivos contra contenido, registros de paquetes contra artefactos y versiones, y configuración contra servicios presentes.
8. Ejecutar validaciones de esquema y migraciones únicamente mediante el procedimiento de recuperación/upgrade compatible; no aplicar automáticamente la última release.
9. Arrancar servicios sin tráfico externo, ejecutar smoke checks y validar lectura/escritura controlada.
10. Registrar el resultado del restore drill, duración, versión y discrepancias antes de autorizar su uso.

No se mezclan componentes de distintos backupId ni se completa una restauración con el archivo/paquete “más reciente” encontrado en producción. Si falta un componente, el conjunto no se considera restaurado correctamente.

### 10.10.6. Fallos, reintentos y retención

- Un fallo antes de fijar snapshots puede abortar y liberar la barrera sin producir un backup válido.
- Si falla una captura después de fijar algunos componentes, se conserva el estado para diagnóstico y se marca incomplete; no se publica como completed.
- El reintento debe crear un nuevo backupId o continuar de forma explícita desde snapshots inmutables verificados; nunca sobrescribir silenciosamente un backup completed.
- La limpieza de temporales solo se realiza después de confirmar el estado final y no puede afectar a backups anteriores.
- La retención elimina conjuntos completos, no componentes individuales, y debe respetar bloqueos legales/operativos si se definen.
- Las copias off-site deben verificarse periódicamente y probarse mediante restore drill; la mera transferencia no demuestra recuperabilidad.


### 10.10.8. Evaluación de mecanismos de captura

La elección debe considerar conjuntamente la base de datos y los volúmenes de archivos/paquetes. No basta con seleccionar la herramienta más rápida para MongoDB.

| Alternativa | Ventajas | Límites y condiciones |
|---|---|---|
| `mongodump` + archivo de archivos/paquetes | Portátil, permite restaurar a una instancia MongoDB compatible y seleccionar alcance. Adecuado para despliegues pequeños. | Sin `--oplog`, escrituras concurrentes pueden producir un dump que no representa un único instante. `--oplog` solo aplica a nodos con oplog (miembros de replica set) y tiene restricciones; no se puede asumir en una instalación standalone. |
| Snapshot de filesystem/volumen | Captura rápida del estado físico y puede preservar el conjunto de datos de MongoDB. | Requiere soporte/configuración del host. Para MongoDB, journal y datos deben quedar dentro de un snapshot coherente; si están separados o no se puede asegurar la sincronización, deben suspenderse escrituras y seguir el procedimiento específico. Un snapshot individual no demuestra atomicidad entre volúmenes distintos. |
| Copia fría tras parada limpia | No requiere replica set, oplog ni tecnología de snapshots. Permite archivar MongoDB y los demás volúmenes tras detener ordenadamente todos los escritores. | Interrupción durante la captura y coste de copiar todos los datos. Hay que preservar permisos, propietarios, enlaces y estructura de volúmenes; la restauración debe usar una versión de MongoDB compatible con los ficheros. |
| Servicio gestionado de backup continuo | Puede ofrecer recuperación a punto en el tiempo y automatizar retención. | Añade dependencia externa, coste, credenciales y requisitos de conectividad; no cubre automáticamente archivos, paquetes ni secretos de Lite. |

La documentación oficial de MongoDB indica que `mongodump` es una herramienta apropiada para despliegues pequeños, pero que sin `--oplog` las escrituras concurrentes impiden obtener una imagen de un único instante. La opción `--oplog` está limitada a nodos que mantienen oplog, como los miembros de un replica set. Por tanto, Lite no debe añadir `--oplog` como supuesto universal ni ejecutar `mongodump` mientras la aplicación sigue escribiendo sin una estrategia de consistencia explícita.

MongoDB también documenta snapshots de filesystem para instalaciones autogestionadas, condicionados por el journal, la ubicación de los ficheros y el mecanismo de snapshot. La captura de varios volúmenes de Docker no se vuelve atómica por ejecutarla dentro de la misma ventana temporal.

### 10.10.9. Criterio técnico provisional para Lite v1

Mientras el perfil de despliegue siga siendo una instalación single-instance y no se haya confirmado que el host ofrece snapshots coordinados, la opción conservadora que debe evaluarse primero es una **copia fría coordinada durante mantenimiento**:

1. Bloquear nuevas operaciones de escritura y detener/drain de peticiones, jobs, workers y tareas programadas que puedan modificar datos.
2. Confirmar que no quedan operaciones de negocio en curso.
3. Detener ordenadamente los servicios de aplicación y MongoDB, conservando los volúmenes.
4. Capturar como un único conjunto identificado los volúmenes persistentes de MongoDB, archivos y paquetes, junto con el manifiesto y el bundle cifrado de secretos.
5. Verificar que cada componente está presente, que los archivos pueden leerse y que los checksums coinciden.
6. Arrancar de nuevo los servicios y comprobar readiness antes de retirar el modo mantenimiento.
7. Marcar el backup como completed solo si la captura y las verificaciones han terminado correctamente.

Esta es una **preferencia de diseño pendiente de prueba**, no una decisión irreversible ni una afirmación de que el tiempo de parada sea aceptable. Su principal beneficio es evitar depender de replica sets, oplog o capacidades especiales del almacenamiento. Su coste es que la ventana de mantenimiento puede crecer con el tamaño total de los datos.

La copia debe preservar los datos persistentes de MongoDB tal como los espera la versión exacta de la imagen usada por la instalación. El manifiesto registrará esa versión/digest; no se actualizará MongoDB como parte del backup ni se elegirá una versión nueva por conveniencia.

Si el tiempo de parada resulta inaceptable, la alternativa se evaluará con datos reales: snapshots del almacenamiento con garantías de consistencia verificadas o un diseño de replica set/backup continuo. No se adoptará una solución más compleja sin medir el coste y confirmar que encaja con los requisitos de host de Lite.

**No se prescribe todavía** una herramienta concreta (LVM, ZFS, Btrfs, proveedor cloud, `mongodump` o utilidad de archivo). La decisión depende del perfil de despliegue y de una prueba de captura/restauración con los volúmenes reales.

### 10.10.10. Requisitos de la prueba técnica

La prueba de concepto deberá demostrar, como mínimo:

- Captura de base de datos, archivos y paquetes en un mismo backupId.
- Ausencia de escrituras de aplicación, workers y procesos de mantenimiento durante el punto de captura.
- Restauración en una instalación aislada con versión compatible de MongoDB.
- Integridad de los documentos y referencias de archivos.
- Correspondencia entre registros de paquetes y ZIPs/artefactos restaurados.
- Descifrado de secretos con el procedimiento de custodia, sin recuperar claves desde el host original.
- Arranque de servicios y smoke checks funcionales sin acceso a producción.
- Medición del tiempo de parada, duración de backup, tamaño, duración de restore y consumo temporal de disco.
- Comportamiento ante interrupción durante captura, copia externa y restauración.
- Evidencia reproducible: versiones, configuración no secreta, logs redactados, checksums y resultado.

La prueba no se considerará aprobada por el mero hecho de que los archivos existan o que MongoDB arranque. Debe demostrarse que la aplicación puede leer los registros y sus archivos, reconocer los paquetes instalados y utilizar los secretos restaurados.

### 10.10.11. Referencias técnicas

- MongoDB, *Backup Methods for a Self-Managed Deployment*: https://www.mongodb.com/docs/manual/core/backups/
- MongoDB, *Back Up a Self-Managed Deployment with Filesystem Snapshots*: https://www.mongodb.com/docs/manual/tutorial/backup-with-filesystem-snapshots/
- MongoDB Database Tools, *mongodump*: https://www.mongodb.com/docs/database-tools/mongodump/
- MongoDB, *Back Up and Restore with MongoDB Tools*: https://www.mongodb.com/docs/manual/tutorial/backup-and-restore-tools/

Estas referencias describen capacidades y restricciones del producto MongoDB; no demuestran que un mecanismo concreto esté disponible o configurado en el host donde se desplegará Lite.

### 10.10.12. Decisiones aún pendientes

1. Tecnología de snapshot/backup soportada por el perfil de despliegue Lite.
2. Si v1 utilizará parada/ventana de mantenimiento o snapshots coordinados sin interrupción.
3. Formato y herramientas de backup de MongoDB, archivos y paquetes.
4. Soporte de backup completo e incremental y política de encadenamiento de incrementales.
5. Destinos remotos, cifrado, gestión de claves de envoltura y recuperación fuera del host.
6. Frecuencia, retención, límites de almacenamiento y alertas.
7. RPO/RTO por perfil de instalación y tamaño de datos.
8. Frecuencia obligatoria de restore drills y criterios de aprobación.

## 10.11. Auditoría del componente Files de Bee Cuore y adaptación propuesta para Lite

### 10.11.1. Alcance y evidencia

Se inspeccionó el componente backend Private Files de Bee Cuore en la rama `agente-dos`, junto con el contrato de servicios de plugins, el adaptador usado por Documents, la integración Company Cloud Storage y las pruebas de integración.

Esta auditoría describe el código fuente inspeccionado; no afirma que las pruebas se hayan ejecutado durante este trabajo.

| Archivo | Blob SHA | Qué demuestra |
|---|---|---|
| `src/plugins/files/files.plugin.ts` | `7394ef1c987535f2da6f522751704ddbfec95b5d` | API privada de archivos, metadatos MongoDB, persistencia física local, cuotas, validación, permisos y servicio interno. |
| `src/core/plugin-services.ts` | Inspeccionado en `agente-dos` | Interfaces `FilesStorageService`, `StoredFileMetadata` y `StoreFileInput`, además del registro de servicios entre plugins. |
| `src/plugins/documents/files-storage.adapter.ts` | `25f39c3d6fd99656e4ec6318a3facd631f862e7b` | Documents consume el servicio de Files mediante un adaptador pequeño, sin conocer el filesystem. |
| `test/files.integration.test.ts` | `6479c12395dda1dbf6c42ffc633c14b9ac822b10` | Casos de aislamiento, permisos, referencias opacas, validación de contenido, cuotas y ciclo de vida del servicio. |
| `src/plugins/company-cloud-storage/company-cloud-storage.plugin.ts` | `13705d2e5611b00104e7e635ea1cd64e0035cb75` | La importación desde Drive obtiene `files.storage` y escribe a través de su contrato, sin acceder a las colecciones de Files. |
| `src/plugins/company-cloud-storage/README.md` | `903a9c773c77bc700b826ef08ce2fce66f04e5a7` | El proveedor externo importa contenido a Private Files y respeta sus validaciones y cuotas. |
| `docs/company-cloud-storage.md` | `09cfcb928ee30e32d2a8062e10dc4e0e8ce632fd` | Separa el proveedor remoto del almacenamiento privado y establece una dirección de evolución para otros proveedores. |

En el árbol de `agente-dos` inspeccionado, Files aparece como plugin backend con endpoints y servicio interno. No se ha identificado un frontend autónomo dentro de `plugins/files`; no se presupone que Lite necesite copiar una pantalla de administración independiente.

### 10.11.2. Cómo funciona actualmente

**Metadatos y contenido están separados:**

- MongoDB conserva `tenant_files`: identificador, tenant scope, nombre original saneado, MIME, tamaño, SHA-256, `storageKey`, cuenta que subió el archivo y fecha.
- El contenido binario se guarda en filesystem, bajo `fileStoragePath` (por defecto `/data/bee-files`).
- La carpeta de cada Tenant se deriva de SHA-256 de su identificador; el nombre físico del objeto es un UUID. No se crea una partición de seguridad por localización salvo que una política de dominio lo requiera explícitamente.
- Los ficheros se crean con permisos `0600`.
- `tenant_storage_usage` mantiene el consumo y la reserva de cuota se realiza con una actualización atómica en MongoDB.

**La capa funcional aplica seguridad y política:**

- Verifica sesión mediante Session Authority, TenantMembership/contexto Tenant activo, permisos, instalación/activación y entitlement del módulo.
- Aplica ACL por recurso además de los permisos generales.
- Valida MIME declarado frente a firmas/contenido reconocido; no confía únicamente en la extensión.
- Sanea el nombre recibido y limita el tamaño de entrada.
- Calcula SHA-256 y reutiliza contenido duplicado cuando el usuario tiene acceso al recurso existente.
- Devuelve identificadores opacos vinculados a la sesión y caducidad; no expone directamente el UUID interno.
- Sirve imágenes inline y otros tipos como descarga, con `private, no-store` y `nosniff`.

**Los consumidores no conocen el almacenamiento físico:**

- Files registra `files.storage` mediante el registro de servicios del runtime.
- Documents utiliza `FilesStorageAdapter`, que delega en el contrato compartido.
- Company Cloud Storage importa archivos desde Google Drive usando `FilesStorageService.store`; no escribe en las colecciones de Files ni en las de Documents.
- La integración remota conserva su propio ciclo OAuth y credenciales; no convierte Google Drive en el almacén primario de archivos.

Este es el patrón que interesa conservar en Lite: un servicio de dominio estable que controla identidad, permisos, cuotas y metadatos, y que delega la persistencia binaria.

### 10.11.3. Límites detectados en la implementación de referencia

El diseño de servicio es reutilizable, pero su implementación física no es todavía portable a varias réplicas:

1. **Acoplamiento a filesystem:** Files importa directamente operaciones de `node:fs/promises` y calcula rutas físicas. Una segunda réplica no comparte necesariamente ese disco.
2. **Lectura/escritura en memoria:** el contrato actual recibe y devuelve `Buffer`; la ruta HTTP también carga el fichero completo en memoria. Es suficiente para el límite pequeño de referencia, pero no es el contrato adecuado para ficheros grandes ni transferencias eficientes.
3. **Persistencia duplicada dentro del plugin:** la operación interna `store` y el endpoint HTTP implementan parte del mismo flujo de reserva, escritura y registro. Lite debe evitar que cada canal tenga una implementación distinta del ciclo de almacenamiento.
4. **No hay port físico independiente:** `FilesStorageService` abstrae a los consumidores, pero la implementación del servicio sigue resolviendo filesystem, MongoDB, cuotas y validación en el mismo módulo.
5. **Consistencia entre metadatos y bytes:** la escritura intenta compensar errores borrando el objeto y liberando cuota, pero filesystem y MongoDB no comparten una transacción. En borrado, el objeto físico se elimina antes que el metadato; un fallo posterior puede dejar un registro sin contenido. Lite debe modelar estados/reintentos o una operación compensable.
6. **Deduplificación concurrente:** la búsqueda por checksum previa a insertar no equivale por sí sola a una garantía de unicidad ante dos cargas concurrentes. Si Lite exige deduplicación estricta, deberá proteger esa decisión con una restricción/operación atómica apropiada.
7. **Listado limitado:** el servicio interno y el endpoint aplican límites fijos; Lite deberá definir paginación explícita si el catálogo crece.
8. **Política de producto mezclada con capacidad técnica:** límite de tamaño, MIME permitidos y cuotas son decisiones de producto/seguridad, no propiedades del filesystem. No se deben heredar automáticamente los 10 MB de Bee Cuore como límite de Lite.

Estos puntos son observaciones del código fuente, no resultados de pruebas de fallo o carga.

### 10.11.4. Arquitectura propuesta para Lite

Lite debe conservar el concepto de **Files como servicio central de archivos**, pero separar tres responsabilidades:

1. **Files Service (dominio):** autorización, ACL, cuotas, deduplicación, metadatos, referencias públicas, auditoría y ciclo de vida.
2. **Metadata Repository:** persistencia de metadatos y estado de los objetos en la base de datos seleccionada por la arquitectura Lite. El dominio no debe depender de una colección o driver concreto.
3. **Binary Storage Adapter:** interfaz interna para persistir y recuperar bytes. El primer adaptador puede ser filesystem persistente; los adaptadores cloud se incorporarán cuando se elija el perfil de despliegue.

Los módulos y funcionalidades consumirán exclusivamente el contrato público de Files expuesto por el runtime (capacidad candidata `files.storage.v1`). Esa capacidad es la fachada autorizada para los consumidores; el port `put/openRead/head/delete/exists` descrito aquí es un detalle interno del adaptador binario y no debe publicarse como API de módulo.

Files Service conserva la autoridad sobre metadatos, ACL, cuotas, referencias y ciclo de vida. El Binary Storage Adapter solo persiste y recupera bytes. Ningún consumidor recibirá rutas, buckets, containers, credenciales ni SDK de proveedores.

#### Contrato conceptual del adaptador binario

La interfaz de implementación deberá cubrir, como mínimo:

- `put`: crear un objeto en una clave generada por el servidor, con escritura no sobrescribible o condición equivalente; devolver tamaño, checksum y versión/identificador físico cuando aplique.
- `openRead`: devolver un stream legible, no obligar a materializar todo el contenido como `Buffer`.
- `head`: consultar existencia, tamaño y metadatos de integridad sin descargar el objeto.
- `delete`: borrar el objeto de forma idempotente.
- `exists` o una operación equivalente cuando sea necesaria para reconciliación.
- soporte de abortar y limpiar cargas temporales/incompletas si el adaptador usa multipart o staging.

El contrato de Files hacia los módulos debe ser de nivel superior y estable: guardar, obtener metadatos, abrir contenido, listar/paginar y eliminar. No debe exponer operaciones específicas de S3, Azure Blob ni rutas locales.

#### Adaptadores y evolución

| Adaptador | Uso | Estado |
|---|---|---|
| Filesystem local persistente | Instalación inicial sencilla; directorio fuera del contenedor y compartido por las instancias que lo necesiten. | Candidato inicial; debe implementarse detrás del port. |
| Amazon S3 | Perfil AWS con almacenamiento de objetos durable y acceso mediante identidad/rol de servicio. | Adaptador futuro; no seleccionado ni implementado. |
| Azure Blob Storage | Perfil Azure con almacenamiento de objetos y credenciales gestionadas. | Adaptador futuro; no seleccionado ni implementado. |

No se debe prometer compatibilidad universal S3-compatible como sustituto automático de Azure Blob. La interfaz común será la de Lite; cada proveedor tendrá un adaptador explícito que traduzca sus capacidades y limitaciones.

La selección de proveedor y el uso de servicios gestionados quedan abiertos. No se añaden SDK de AWS/Azure al dominio ni se exige Kubernetes para usar el servicio Files.

### 10.11.5. Reglas de integridad, concurrencia y seguridad

- La clave física la genera el servidor y no deriva del nombre aportado por el usuario.
- La clave de objeto no se devuelve al cliente ni se acepta desde módulos como ruta arbitraria.
- El Tenant del contexto validado se comprueba antes de cualquier operación y se incorpora a la clave lógica del objeto; cualquier `locationId` se valida adicionalmente dentro de ese Tenant.
- Los streams se someten a límites de tamaño, timeout y cancelación; validar el contenido no debe implicar confiar en MIME o extensión.
- El checksum de contenido se calcula durante la transferencia siempre que sea posible y se conserva como metadato de integridad. El ETag de un proveedor no se tratará como SHA-256.
- La creación del objeto debe evitar sobrescrituras accidentales. Los reintentos deben distinguir entre objeto ya creado, carga incompleta y conflicto concurrente.
- Los metadatos tendrán estados de ciclo de vida suficientes para distinguir carga pendiente, objeto disponible y borrado pendiente; los detalles se cerrarán en el contrato de implementación.
- Las operaciones no atómicas entre base de datos y storage deberán ser recuperables mediante compensación/reconciliación. No se afirmará atomicidad distribuida.
- El borrado lógico/físico, retención y eliminación definitiva deberán tener una política explícita; no se asumirán las mismas garantías en filesystem y object storage.
- Las URLs firmadas, si se incorporan, serán de corta duración y solo se emitirán tras autorizar el recurso. La descarga proxy seguirá siendo una alternativa válida; no se exponen contenedores públicos.
- Las credenciales de almacenamiento pertenecen a la infraestructura/identidad de servicio, nunca a los módulos consumidores ni al navegador.
- El backup coordinado ya definido deberá incluir el adaptador físico y sus objetos; cambiar a object storage no elimina la obligación de coordinar base de datos, paquetes, configuración y secretos.

### 10.11.6. Decisiones que no se cierran todavía

1. Si el primer adaptador será filesystem local o almacenamiento de objetos desde la primera instalación.
2. Proveedor cloud, cuenta, región, bucket/container y política de redundancia.
3. Límites de tamaño y tipos admitidos por Lite.
4. Si las transferencias grandes usarán streaming proxy, multipart o URLs firmadas temporales.
5. Política de versionado, retención, papelera y borrado definitivo.
6. Cifrado en reposo gestionado por el proveedor frente a cifrado de aplicación, según sensibilidad y requisitos de recuperación.
7. Política de deduplicación: por Tenant, global o desactivada. No se deduplica cross-tenant por defecto.
8. Requisitos de consistencia y reconciliación entre metadatos y objetos.
9. Paginación, búsqueda y filtros del catálogo de archivos.

### 10.11.7. Referencias externas para capacidades de proveedores

- Amazon S3 valida checksums durante cargas y descargas, y documenta checksums completos y compuestos para cargas multipart: https://docs.aws.amazon.com/AmazonS3/latest/userguide/checking-object-integrity-upload.html
- Amazon S3 permite cargas multipart reintentables por partes y requiere completar o abortar cargas iniciadas: https://docs.aws.amazon.com/AmazonS3/latest/userguide/mpuoverview.html
- Amazon S3 soporta escrituras condicionales para evitar sobrescrituras concurrentes: https://docs.aws.amazon.com/AmazonS3/latest/userguide/conditional-writes.html
- Azure Blob Storage documenta validación CRC64/MD5 durante transferencias y cargas por bloques: https://learn.microsoft.com/en-us/azure/storage/blobs/storage-blob-upload
- Azure Blob Storage documenta encabezados condicionales para operaciones compatibles: https://learn.microsoft.com/en-us/rest/api/storageservices/specifying-conditional-headers-for-blob-service-operations

Estas referencias describen capacidades de los proveedores; no implican que Lite haya elegido o integrado ninguno de ellos.

## 10.12. Estado compartido, sesiones, caché y trabajos en segundo plano

### 10.12.1. Alcance y límites con otras features

Esta sección define los requisitos operativos para ejecutar Lite con más de una instancia. No redefine:
- identidad, autenticación, MFA, recuperación, expiración ni política de sesiones: corresponden a Bee Accounts/Bee Authentication y al perfil Lite de [identidad y cuentas](../../01-architecture/identity-and-accounts.md);
- el contrato de jobs que los módulos consumen: corresponde al runtime de módulos y a la capacidad versionada `jobs.schedule.v1`;
- migraciones globales del core, backup, actualización y recuperación: corresponden a esta feature en sus apartados específicos;
- archivos y almacenamiento binario: corresponden al apartado 10.11.

Aquí se especifica cómo deben comportarse esos mecanismos cuando hay varios procesos backend, workers o réplicas.

La propiedad de cada contrato queda separada así:

| Responsabilidad | Autoridad |
|---|---|
| Global Account y perfil global | Bee Accounts |
| Credenciales, MFA, sesiones y revocación | Bee Authentication / Session Authority / Revocation Coordinator |
| Tenant, organización, localizaciones y membership | Tenant Lifecycle / Membership Authority / Bee Access |
| Contexto de ejecución y autorización | Execution Context Resolver y authorities V2 |
| API `jobs.schedule.v1`, permisos y contexto de los jobs solicitados por módulos | Runtime de módulos |
| Persistencia/leases/ejecución multi-worker, scheduler del core, drenaje y coordinación entre réplicas | Esta feature de instalación y operación |
| Migraciones de datos del core | Esta feature, coordinador global de migraciones |
| Migraciones de datos propias de módulos | Runtime de módulos |
| Metadatos, ACL, cuotas y ciclo de vida de archivos | Files Service, especificado en el apartado 10.11 |
| Persistencia física de bytes y adaptadores local/cloud | Binary Storage Adapter, especificado en el apartado 10.11 |
| Contrato de eventos y entrega entre instancias | Comunicaciones y tiempo real |

Compartir infraestructura de ejecución no fusiona la propiedad lógica de los trabajos: los jobs del core y los jobs de módulos mantienen namespaces, autorización, auditoría y reglas de retención diferenciadas. No se debe crear una segunda cola solo para duplicar `jobs.schedule.v1`, ni permitir que un módulo gestione directamente el scheduler o los leases globales.

### 10.12.2. Evidencia auditada en Bee Cuore

Se inspeccionó la rama `agente-dos`. Los hallazgos son de código fuente; no se ejecutaron pruebas ni se validó un despliegue multi-instancia.

| Archivo | Blob SHA | Evidencia |
|---|---|---|
| `src/plugins/auth/auth.plugin.ts` | `6ca47df7d351b31461d522c183557e151a5df3ab` | Sesiones persistidas en MongoDB, refresh tokens almacenados como hash, rotación, detección de reutilización, revocación y expiración. También contiene tickets, conexiones y suscriptores realtime locales. |
| `src/plugins/auth/auth.guard.ts` | `3f211a5eef7f4e4eacd6a654b3a475da93ef06bd` | El guard vuelve a resolver el contexto y la sesión persistida en cada petición privada; no autoriza únicamente por los roles del JWT. |
| `src/core/realtime-limits.ts` | `0c9fc782787c92ce4c50f23aa09fec802026d388` | Tickets de un solo uso y cuotas realtime implementados con `Map` y estructuras en memoria del proceso/servidor. |
| `src/core/event-bus.ts` | `ea647a56a17f1dbe1762854396adc7067584dd6e` | Bus de eventos basado en listeners en memoria compartidos dentro del runtime; no es un broker entre procesos. |
| `src/core/plugin-install-jobs.ts` | `e6f1017e4b9a74ae1c4c1b6c2fe43736553429ae` | Trabajos persistidos, clave única de operación activa por módulo/organización, claim, lease, renovación y reintentos. |
| `src/core/bulk-operation-jobs.ts` | `af50b30e472e5b15173e1482361de9f7ce39ea79` | Jobs, filas, checkpoints y auditoría persistidos; índices para claim/recovery, idempotencia, leases y recuperación de claims expirados. |
| `src/core/bulk-operation-worker.ts` | `d7fc2e2a8e72af511d07bf6b1f5065278cf3e78c` | Bucle de worker de un proceso; usa leases/checkpoints en MongoDB para exclusión entre procesos y exige idempotencia/reconciliación en handlers. |

### 10.12.3. Sesiones: persistencia compartida como fuente de verdad

En Bee Cuore V1, las sesiones de autenticación no dependen de la memoria del proceso:
- cada sesión tiene un registro persistido con usuario, cliente, Tenant, expiración, revocación y hash del refresh token;
- los refresh tokens se rotan mediante una actualización atómica del registro;
- los hashes de tokens ya utilizados permiten detectar reutilización y revocar la sesión;
- el guard vuelve a resolver la sesión persistida y el contexto de pertenencia antes de autorizar una petición privada.

**Requisitos para Lite:**

1. El registro persistente de sesiones será la fuente de verdad para expiración, revocación y estado de autenticación.
2. Todas las réplicas deberán usar el mismo almacén de sesiones y los mismos secretos de firma/verificación y cifrado que correspondan al contrato de identidad.
3. El refresh/rotación y la revocación deberán ser operaciones atómicas y seguras ante solicitudes concurrentes.
4. Una instancia no podrá aceptar una sesión revocada por otra instancia por conservar un estado local antiguo.
5. Los access tokens podrán validarse en cada réplica, pero las operaciones que requieran estado vigente deberán consultar o revalidar el registro persistente según la política de identidad.
6. No se exigirá sticky session para el flujo normal de autenticación.
7. Las diferencias de reloj entre instancias deberán mantenerse dentro de un margen definido y monitorizado.

La elección del almacén de sesiones y la política exacta de caché de validación pertenecen a la especificación de identidad y a la baseline tecnológica. Esta sección no introduce una segunda política de expiración.

### 10.12.4. Caché: optimización, nunca autoridad

En la rama auditada no se identificó un servicio general de caché distribuida. Las estructuras encontradas en `realtime-limits.ts` son caches/contadores locales de alcance limitado, no un servicio compartido.

Lite debe aplicar estas reglas:

- Ninguna decisión de autorización, revocación, permisos, grants, estado de módulo o integridad de datos dependerá exclusivamente de una entrada de caché.
- Los datos de caché deberán tener propietario, namespace, TTL y estrategia de invalidación explícitos.
- La clave de caché incorporará el ámbito funcional y, cuando corresponda, Tenant, principal/ACL y location scope para evitar colisiones entre contextos.
- Los datos sensibles y secretos no se almacenarán en caché compartida salvo necesidad justificada, cifrado y política de expiración específica.
- La caché podrá perderse o vaciarse sin pérdida de datos de negocio ni necesidad de restauración.
- Si la caché compartida falla, el sistema deberá degradarse de forma controlada: consultar la fuente de verdad, limitar temporalmente operaciones o rechazar una operación que no pueda autorizarse con seguridad.
- Las escrituras de negocio se confirmarán en el almacén autoritativo; una invalidación fallida no debe convertir la caché en fuente de verdad.

**Decisión provisional:** no imponer Redis ni otro producto de caché en v1. Añadir una caché distribuida únicamente cuando un caso medido lo justifique. La interfaz, si se necesita, será un port interno del host, no una dependencia que los módulos resuelvan por su cuenta.

### 10.12.5. Tiempo real y eventos entre instancias

La implementación auditada utiliza:
- un `Map` de tickets de un solo uso;
- un `Map` de conexiones y contadores por servidor;
- un `Map` de suscriptores SSE por organización;
- un bus de eventos con listeners en memoria.

Estas estructuras funcionan dentro de un proceso, pero no se replican ni se sincronizan automáticamente entre instancias.

**Consecuencias al escalar:**

- Un ticket emitido por la instancia A puede no existir en la instancia B que reciba la petición de consumo.
- Una actualización emitida en A no llega a los suscriptores SSE conectados a B.
- Los límites por IP/usuario/total se aplican por proceso, no globalmente.
- Los eventos del bus local no se entregan a listeners alojados en otra réplica.

**Contrato propuesto:**

1. Mantener el bus local para comunicación interna rápida dentro de una instancia.
2. Añadir un transporte compartido/pub-sub solo para los topics que deban cruzar instancias.
3. Definir explícitamente qué eventos son locales, qué eventos se distribuyen y cuáles requieren persistencia.
4. No tratar pub/sub efímero como registro durable: los eventos críticos deben persistirse mediante el mecanismo de outbox/registro durable que corresponda.
5. Los consumidores distribuidos deberán tolerar duplicados, reconexión y eventos fuera de orden cuando el transporte no garantice orden global.
6. Los tickets de un solo uso que puedan consumirse en otra réplica deberán usar un almacén compartido con consumo atómico o una estrategia de enrutamiento expresamente justificada.
7. Los límites de conexiones globales requerirán coordinación compartida; los límites locales podrán conservarse como protección adicional de cada proceso.
8. SSE/WebSocket deberán tener política de reconexión y recuperación de estado; no se confiará en que un cliente reciba todos los eventos mientras está desconectado.

No se selecciona todavía Redis Pub/Sub, Redis Streams, un broker ni un servicio cloud. La selección dependerá de requisitos de entrega, persistencia, orden, volumen y operación.

### 10.12.6. Jobs durables y workers distribuidos

Bee Cuore ya aporta dos patrones relevantes:
- jobs de lifecycle de módulos con estado persistido, clave única de operación activa, claim atómico, lease, renovación y reintentos;
- Bulk Operations con jobs/filas/checkpoints persistidos, leases, heartbeat, idempotencia, recuperación tras caída y reconciliación de escrituras inciertas.

El worker de Bulk Operations se describe como bucle de un solo proceso, pero la exclusión entre procesos se apoya en estado y leases compartidos. No significa que una ejecución pueda repetirse sin riesgo: el handler debe respetar claves de idempotencia y reconciliar resultados inciertos.

**Requisitos para Lite:**

1. El estado de un job será durable y no residirá únicamente en una cola en memoria.
2. Los workers podrán ejecutarse en una o varias réplicas y reclamarán trabajo mediante una operación atómica sobre el almacén autoritativo.
3. Cada claim tendrá owner/worker ID, lease con expiración y heartbeat cuando la duración lo requiera.
4. Un worker que pierda el lease no podrá confirmar resultados como propietario vigente.
5. Los jobs incluirán clave de idempotencia y límites de intentos/reintentos; el backoff y los errores terminales serán explícitos.
6. Los trabajos largos usarán checkpoints y progreso durable cuando sea necesario.
7. Una caída tras iniciar una escritura de negocio se tratará como resultado incierto: no se repetirá a ciegas; el handler deberá consultar/reconciliar antes de reintentar.
8. Cancelación, pausa, expiración y recuperación serán estados explícitos y auditables.
9. Los jobs volverán a validar identidad, permisos, estado del módulo y contexto al ejecutarse; no confiarán indefinidamente en la autorización capturada al encolarse.
10. El tamaño de lotes, concurrencia y polling serán configurables por perfil y limitados para no saturar la base de datos.
11. Los workers tendrán cierre ordenado: dejarán de reclamar, completarán o liberarán claims y no abandonarán leases válidos sin política de expiración.
12. La separación entre API y worker será lógica inicialmente; podrán ejecutarse en el mismo proceso/host en una instalación pequeña y separarse cuando el perfil de despliegue lo requiera.

El runtime de módulos conservará su capacidad `jobs.schedule.v1` como contrato público. La implementación de jobs del core y la de módulos podrán compartir infraestructura, pero no deben compartir permisos, namespaces ni propiedad de datos de forma implícita.

### 10.12.7. Scheduler y trabajos periódicos

No se identificó en la rama auditada un scheduler general distribuido que permita asumir ejecución única entre réplicas.

Lite deberá distinguir:
- **trabajo encolado:** una operación pendiente que puede reclamar cualquier worker;
- **trabajo periódico:** una definición de calendario que genera ejecuciones identificadas;
- **ejecución:** una ocurrencia concreta, con identidad/idempotencia y estado durable.

Para tareas periódicas:
- solo un coordinador podrá generar una ocurrencia lógica por ventana programada, mediante lease o inserción única;
- la ocurrencia generada será un job durable que podrán procesar varios workers;
- se definirá qué hacer con ejecuciones omitidas durante una caída (omitir, ejecutar una vez al recuperar o recuperar todas);
- se fijarán zona horaria, cambios de horario, tolerancia y política de solapamiento;
- el scheduler no ejecutará directamente lógica de negocio larga dentro del tick.

No se introduce una plataforma de cron distribuido en v1 si no existen tareas periódicas que lo requieran. Los procesos de mantenimiento ya especificados (migraciones y backup) conservarán sus coordinadores específicos y no se duplicarán dentro de un scheduler genérico.

### 10.12.8. Elección tecnológica: mantenerla abierta

La arquitectura define contratos y garantías, no un producto obligatorio:

| Necesidad | Fuente/solución inicial a evaluar | Alternativa al escalar | Decisión |
|---|---|---|---|
| Sesiones y revocación | Base de datos autoritativa compartida | Mismo servicio gestionado/replicado | Se define en identidad y stack. |
| Jobs durables | Persistencia y claim atómico en almacén soportado | Worker separado y/o broker si el volumen lo exige | Contrato primero; tecnología pendiente. |
| Caché | Sin caché distribuida obligatoria | Servicio de caché compartido | Solo por necesidad medida. |
| Pub/sub realtime | Bus local en cada proceso | Transporte compartido o broker | Pendiente según features realtime. |
| Scheduler | Generador durable con exclusión | Coordinador dedicado si crece el volumen | No añadir hasta tener caso de uso. |

MongoDB se utiliza en los ejemplos auditados de Bee Cuore, pero la elección del almacén de datos de Lite debe seguir la baseline tecnológica propia. No se copia el driver ni las colecciones del repositorio de referencia como API pública.

### 10.12.9. Criterios de aceptación para despliegue multi-instancia

- Dos o más réplicas validan, refrescan y revocan las mismas sesiones sin aceptar tokens revocados por estado local obsoleto.
- Una operación de refresh concurrente no permite reutilizar dos veces el mismo refresh token.
- Un ticket temporal puede consumirse desde cualquier réplica autorizada, o el enrutamiento garantiza explícitamente que llegue a su propietario.
- Un evento realtime publicado desde una réplica llega a los suscriptores de las otras réplicas cuando el topic está declarado como distribuido.
- Los límites locales y globales de conexiones tienen semántica diferenciada y comprobable.
- Dos workers no completan simultáneamente el mismo claim válido; los leases expirados pueden recuperarse.
- Un worker que pierde el lease no puede confirmar el resultado.
- Los reintentos no duplican efectos de negocio y las escrituras inciertas se reconcilian.
- La caída del scheduler no pierde ni duplica silenciosamente las ocurrencias conforme a la política elegida.
- Vaciar o perder la caché no pierde datos ni cambia permisos efectivos.
- La indisponibilidad de pub/sub o caché produce degradación controlada y observable.
- La instalación single-instance puede ejecutar API y worker juntos sin imponer servicios adicionales innecesarios.
- La prueba multi-instancia se realiza con al menos dos réplicas y fallos inducidos; no se considera validada por el mero hecho de desplegar dos contenedores.

### 10.12.10. Decisiones pendientes

1. Confirmar almacén de datos y su topología soportada para Lite.
2. Definir qué endpoints necesitan consultar sesión persistida en cada petición y si habrá caché de validación con invalidación segura.
3. Elegir si tickets realtime se almacenan de forma compartida o se enrutan por afinidad.
4. Definir qué topics/eventos requieren distribución y cuáles requieren persistencia/outbox.
5. Elegir mecanismo de pub/sub según garantías y coste operativo.
6. Definir cuotas globales de conexiones y límites locales por réplica.
7. Cerrar el contrato de jobs del core frente a `jobs.schedule.v1` sin duplicar la API de módulos.
8. Definir el scheduler solo cuando existan tareas periódicas concretas.
9. Determinar si el volumen requiere un broker externo o si la base de datos autoritativa es suficiente inicialmente.
10. Definir pruebas de concurrencia, caída de worker, pérdida de lease, desconexión realtime y recuperación multi-instancia.

## 11. Adaptación propuesta para Lite

### Conservar como requisitos
- separación de servicios y persistencia explícita;
- healthchecks/readiness de dependencias;
- instalación idempotente;
- actualización no destructiva;
- identificación exacta de versiones;
- backup completo de todos los almacenes;
- cifrado y copia fuera del host;
- restore drill en entorno aislado;
- runbook de recuperación;
- separación entre rollback de aplicación y recuperación de datos.

### Simplificar
- un Tenant por instalación, una organización vinculada y varias localizaciones;
- sin Control Plane, Super Organization ni resolución multi-tenant por hostname en Lite;
- sin procedimientos específicos del VPS comercial de Bee Cuore;
- sin instalar ni actualizar módulos desde el instalador del core;
- sin consola compleja de operaciones en v1 si un CLI/runbook seguro cubre el uso inicial.

### Decisiones pendientes
1. Perfil de despliegue soportado en Lite: Docker Compose, instalación nativa u otro.
2. Sistemas operativos y versiones mínimas del host.
3. Destinos de backup admitidos y si habrá backup programado desde v1.
4. RPO/RTO objetivo según perfil de instalación.
5. Estrategia consistente para base de datos + archivos + paquetes.
6. Gestión, exportación y custodia de claves de cifrado.
7. Política de migraciones y compatibilidad entre versiones.
8. Política de rollback y condiciones que obligan a restaurar backup.
9. Retención de logs, métricas y alertas.
10. Quién puede ejecutar backup, restore y reinicialización.

## 12. Criterios de aceptación

- Una instalación nueva puede completarse desde configuración validada y queda identificada por versión.
- Repetir el bootstrap de instalación no duplica datos ni modifica credenciales.
- La actualización ordinaria conserva base de datos, archivos y paquetes.
- Ningún procedimiento normal de actualización elimina volúmenes.
- La instalación limpia enumera y valida todos los recursos que destruirá.
- Un backup completo contiene todos los almacenes y secretos/configuración necesarios, protegidos.
- Los artefactos de backup tienen manifiesto y checksums.
- La copia off-site puede verificarse y descifrarse por un operador autorizado.
- Una restauración de prueba reconstruye base de datos, archivos y paquetes compatibles en entorno aislado.
- El procedimiento de recuperación registra punto de restauración y pérdida de datos aceptada.
- Las migraciones de core tienen estado persistente y política explícita ante fallo.
- El rollback de binarios no se confunde con rollback de datos.
- Liveness/readiness detectan dependencias esenciales sin exponer secretos.
- Los procedimientos se prueban y registran; su mera existencia documental no se considera verificación.

## 13. Evidencia inspeccionada

Repositorio `alexandre-aparicio/bee-cuore`, rama `agente-dos`:

| Archivo | Blob SHA | Evidencia |
|---|---|---|
| `docker-compose.yml` | `ff50ab296df855180b12828a436ae24e2759f245` | Servicios, redes, healthchecks y volúmenes persistentes. |
| `docker-compose.prod.yml` | `b9d1a3afdf3b2bf8b1b26145e194429c10168a1d` | Perfil de producción y publicación web detrás de reverse proxy. |
| `instalacion-limpia.sh` | `9cb1583de7566d363801c6aa6a4809bde7763439` | Instalación limpia y eliminación validada de volúmenes. |
| `.env.production.example` | `0c1e5cca6f398744d056946083b43e0844a39e2d` | Variables de entorno y secretos requeridos/opcionales. |
| `docs/mongodb-9-angular22-deployment.md` | `995b56c62549924e59fd9eff5487b7879f93ee3e` | Actualización preservando datos y límites del instalador destructivo. |
| `docs/mvp-deployment.md` | `1e222f6a0219fa2d5bad92674e40e7a5873989b8` | Despliegue, backup lógico MongoDB, restore de prueba y checklist de producción. |
| `src/index.ts` | `d634f698bd801886b61512dc670024b2fd55cbbf` | Inicialización del backend, validación de entorno, health endpoint y dependencias. |
| `Dockerfile` | `fb1fcac06c29842523b607e6f5042bec1c98f2a1` | Build multi-stage, usuario no privilegiado, directorios persistentes y healthcheck. |
| `src/core/environment.ts` | `fb1ddeae9a36889b4d61860036116c73b4e069d0` | Validación de JWT, claves MFA/MCP y conexión MongoDB. |
| `src/core/plugin-migrations.ts` | `36f427403e59cfae9001cc9480569363e28be2c7` | Runner de migraciones de módulos, no migraciones globales del core. |
| `src/plugins/organizations/organizations.plugin.ts` | `1e21d130d95b364c6d61f66cfbfd0dd718ec11d2` | Índices y backfills de organizaciones/memberships durante inicialización. |
| `src/plugins/files/files.plugin.ts` | `7394ef1c987535f2da6f522751704ddbfec95b5d` | Metadatos MongoDB y contenido binario persistido en filesystem. |
| `src/core/plugin-services.ts` | Inspeccionado en `agente-dos` | Contrato interno `FilesStorageService` y registro de servicios entre plugins. |
| `src/plugins/documents/files-storage.adapter.ts` | `25f39c3d6fd99656e4ec6318a3facd631f862e7b` | Documents consume Files mediante el contrato, sin rutas físicas. |
| `test/files.integration.test.ts` | `6479c12395dda1dbf6c42ffc633c14b9ac822b10` | Cobertura definida para aislamiento, ACL, referencias opacas, MIME, cuotas y ciclo de vida. |
| `src/plugins/company-cloud-storage/company-cloud-storage.plugin.ts` | `13705d2e5611b00104e7e635ea1cd64e0035cb75` | Importación de Drive a través de `files.storage`. |
| `src/plugins/company-cloud-storage/README.md` | `903a9c773c77bc700b826ef08ce2fce66f04e5a7` | Dependencias y flujo de importación a Private Files. |
| `docs/company-cloud-storage.md` | `09cfcb928ee30e32d2a8062e10dc4e0e8ce632fd` | Separación entre proveedor cloud y almacén privado. |
| `src/plugins/mail/mail.plugin.ts` | `b1568c5b0baaddf92dd2b5cb271c1bd861a5d49a` | Credenciales de correo cifradas con clave externa BEE_MAIL_ENCRYPTION_KEY. |

No se ejecutaron scripts, builds, backups, restauraciones ni CI durante esta auditoría. Los hallazgos describen archivos inspeccionados, no una verificación operativa del sistema.

## 14. Alineación normativa con Bee Cuore V2

Esta especificación es la autoridad Lite para el perfil de instalación y operación. No redefine los contratos transversales compartidos:

- [V2-ADR-007 — Platform Identity y Super Organization](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/platform-identity-and-super-organization-boundary.md): Lite no instala Control Plane ni crea Super Organization; su bootstrap sí crea un Tenant cliente real.
- [V2-ADR-006 — Execution Context y seguridad universal](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/execution-context-and-universal-security-enforcement.md): todo proceso HTTP, worker, job y módulo opera con contexto tipado y validado.
- [Contrato universal Query + MCP](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/universal-module-data-query-and-mcp-integration-contract.md): las consultas y tools de instalación/módulos usan los runtimes únicos; no se crean caminos raw.
- [Contrato de identidad Lite](../../01-architecture/identity-and-accounts.md): Global Account, Credential Authority, Session Authority, TenantMembership y bootstrap Owner.
- [Contrato universal de módulos](../module-engine/module-runtime-contract.md): lifecycle, jobs y migraciones de módulos.

### Reglas de tenancy y localizaciones en operaciones

1. Una instalación Lite tiene exactamente un Tenant operativo y una organización vinculada.
2. Puede gestionar varias localizaciones dentro del Tenant; una localización no crea un Tenant.
3. `tenantId` es la frontera de aislamiento de datos, archivos, sesiones y ejecución. `locationId` es un scope adicional cuando el dominio lo requiere.
4. Los backups y restores preservan conjuntamente el Tenant, sus memberships, localizaciones, datos, archivos, paquetes y referencias; no se reasignan datos entre Tenants.
5. Los jobs y workers reconstruyen el contexto autorizado al ejecutar. Un job persistido no conserva permiso indefinido por el mero hecho de haber sido creado.
6. La sesión compartida se valida mediante Session Authority y Revocation Coordinator; no se crean sesiones locales por réplica ni políticas paralelas.
7. Secretos de JWT, MFA, MCP, Files y otros dominios tienen owners y ciclos de rotación propios; el instalador los custodia como configuración protegida, no los interpreta ni los reutiliza como una clave universal.
8. La instalación no ejecuta GitHub Actions ni workflows de desarrollo como parte del runtime del producto.

**Estado:** alineación documental de instalación/operación aplicada. La arquitectura descrita sigue sin acreditar implementación ni pruebas de recuperación, despliegue o escalado en Lite.


## 15. Contrato único de bootstrap y readiness

La instalación Lite adopta el contrato compartido V2 de [Instalación y bootstrap](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/shared-installation-and-bootstrap-contract.md). El instalador valida el perfil, configuración y dependencias; no crea cuentas, memberships ni entidades de dominio por acceso directo al almacenamiento.

El Bootstrap Coordinator ejecuta/reconcilia los pasos mediante sus owners, mantiene estado durable, exclusión mutua, idempotency keys, receipts/checkpoints y estado de recuperación. Si no existe transacción común entre owners, se utiliza una saga durable. Un timeout exige consultar el receipt antes de repetir una escritura. No se borran entidades a ciegas como compensación.

La instalación no se declara lista hasta que el Tenant único, organización, Global Account Owner, credenciales, TenantMembership Owner, contexto de ejecución y dependencias esenciales satisfagan sus invariantes. Un estado recovery_required bloquea readiness de escritura. Cambiar variables de entorno después del bootstrap no reinicia ni reemplaza credenciales.

El bootstrap de Lite nunca crea Super Organization, PlatformMembership, PlatformUserContext ni tenant técnico default. El bootstrap de plataforma Bee Cuore es un perfil distinto del mismo contrato, sin Tenant cliente artificial. El alta posterior de empresas/tenants clientes es lifecycle de Control Plane, no bootstrap inicial de proveedor.

**Estado:** adopción documental realizada; diseño ejecutable, implementación y validación runtime pendientes.
