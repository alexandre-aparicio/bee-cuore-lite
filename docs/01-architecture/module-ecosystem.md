# Sistema universal de módulos — Bee Cuore Lite

## Estado y autoridad del documento

- **Ámbito:** contrato arquitectónico y especificación objetivo del sistema de módulos de Bee Cuore Lite.
- **Rama:** `main` (documentación global).
- **Estado:** especificación consolidada; no implica que el motor esté implementado en Lite.
- **Principio rector:** reutilizar el ecosistema y los contratos comunes de Bee Cuore, simplificando únicamente lo que corresponde al perfil single-tenant de Lite: exactamente un Tenant por instalación y varias localizaciones dentro de él.
- **Fuentes auditadas:** ramas recientes de `alexandre-aparicio/bee-cuore` indicadas al final.
- **Evidencia:** se separa lo documentado, lo presente en código, lo cubierto por pruebas existentes y lo que sigue pendiente de ejecución o aceptación en producción.

Este documento es la autoridad transversal del ecosistema de módulos, pero no sustituye los contratos especializados. Para evitar que una misma regla evolucione en varios sitios, se aplica esta jerarquía:

| Materia | Documento de autoridad |
|---|---|
| Principios globales, tipos de módulo y visión del ecosistema | Este documento, en `main` |
| Campos, validación y compatibilidad del paquete/manifiesto | [Contrato de manifiesto v1](../features/module-engine/module-manifest-v1.md) |
| Registro, estados, capacidades, permisos y carga del runtime | [Contrato del runtime](../features/module-engine/module-runtime-contract.md) |
| Instalación/actualización del producto, migraciones del core, backup y operación multi-instancia | [Instalación y operación](../features/installation-operations/installation-operations-architecture.md) |
| Contrato de eventos y entrega realtime | [Comunicaciones y tiempo real](../features/communications-realtime/communications-realtime-architecture.md) |
| Contratos HTTP públicos y cliente/SDK de consumo | [Contratos de API y SDK](../features/api-and-sdk-contracts/api-and-sdk-architecture.md) |
| Identidad, sesiones y recuperación | [Identidad y cuentas](identity-and-accounts.md) |
| Parties e identidad de negocio | Bee Identity — módulo core compartido obligatorio; dueño de parties tenant-scoped |
| Relaciones entre parties | Bee Relationships — módulo core compartido obligatorio; no sustituye membership ni autorización |
| Global Account profile y Account Identity Link | Bee Accounts — módulo core compartido obligatorio; no posee credenciales ni parties |
| Tenant, localizaciones, membership y roles Lite | [Modelo Tenant](tenant-model.md) y [Roles y permisos](users-roles-and-permissions.md) |
| Consultas y MCP | [Contrato universal Query + MCP](universal-query-and-mcp-runtime-contract.md); el contrato normativo compartido permanece en Bee Cuore V2 |
| Referencias públicas e IDs | OpaqueReferenceCodec compartido V2; resolver/desenmascarar no autoriza. Los DTOs y tools aplican la política del owner. |

Las tablas y descripciones de este documento resumen las materias especializadas; no crean una segunda definición normativa. Si dos documentos parecen discrepar, prevalece la autoridad indicada para esa materia y se corrige el resumen dependiente antes de implementar.

> **Objetivo de calidad:** que instalar, actualizar, activar, desactivar o retirar un módulo sea una operación controlada, recuperable, auditable y compatible con el resto de la plataforma. «100 %» es un objetivo de calidad, no una afirmación de que el sistema ya esté implementado o libre de fallos.

---

## 1. Decisión arquitectónica principal

Bee Cuore Lite tendrá **un único sistema universal de módulos**, compatible con el ecosistema de Bee Cuore.

El contrato universal de consultas y Bee MCP adoptado por Lite se especifica en [universal-query-and-mcp-runtime-contract.md](universal-query-and-mcp-runtime-contract.md). Su autoridad normativa compartida permanece en el contrato de Bee Cuore V2. Todos los módulos deben utilizar esos mismos contratos.

No se crearán sistemas paralelos para módulos nativos, plugins ZIP, módulos oficiales, módulos de terceros o módulos privados. Todos deberán converger en:

1. Un identificador y una versión inmutables.
2. Un manifiesto canónico y versionado.
3. Un paquete reproducible con inventario y digest.
4. Un contrato común de capacidades, dependencias, permisos y ciclo de vida.
5. Un registro/runtime único que resuelva disponibilidad, instalación, activación y salud.
6. Una política común de confianza, firma, compatibilidad y entitlement.
7. Un sistema único de auditoría, trabajos durables y recuperación.

Los mecanismos internos de ejecución pueden ser diferentes —backend, remoto Angular o iframe heredado—, pero se declaran como transportes del mismo contrato de módulo. El transporte nunca define por sí solo la identidad, los permisos, la confianza ni el estado de instalación.

### 1.1 Lite y Bee Cuore

| Aspecto | Bee Cuore Lite | Bee Cuore |
|---|---|---|
| Modelo de producto | Un Tenant por instalación, una organización y varias localizaciones | Plataforma multi-tenant; una empresa puede agrupar varios Tenants aislados |
| Contexto de datos | Tenant único resuelto por el servidor; location scope adicional | Tenant efectivo resuelto por el servidor; location scope adicional |
| Paquete, manifiesto y firma | Contrato compartido | Contrato compartido |
| Runtime y ciclo de vida | Motor universal | Motor universal |
| Permisos | Roles de Lite y permisos del módulo | Roles, permisos y contexto multitenant |
| Entitlements | Locales o comerciales, si aplican | Planes, operador y grants por tenant |
| Gestión | Owner/Admin de la instalación | Operador y administradores autorizados |

Lite no tendrá un Control Plane ni un modelo de operador multi-tenant. Sí conserva un Tenant explícito como frontera de datos y seguridad. Las localizaciones se modelan dentro de ese Tenant y no crean Tenants adicionales. Los módulos que requieran capacidades exclusivas de plataforma Bee Cuore no podrán declararse compatibles con Lite.

### 1.2 Unificar los dos patrones que aparecen en Bee Cuore

La auditoría encuentra dos patrones que hoy conviven:

- **Native modules:** descriptores registrados en código, con permisos y entitlements declarados en un registro nativo.
- **Business plugins / ZIP:** manifiesto de paquete, catálogo, instalación dentro del Tenant, migraciones y carga de backend/frontend.

Son implementaciones reales de necesidades relacionadas, pero no constituyen todavía un único contrato completo de extremo a extremo. Lite no debe reproducir esa separación como dos productos distintos.

En Lite, un módulo del núcleo puede distribuirse junto con el host y un módulo funcional puede llegar como paquete externo; ambos se representan mediante el mismo descriptor/contrato y pasan por el mismo registro de capacidades, permisos, disponibilidad y salud. La diferencia es el origen y el transporte de entrega, no el modelo conceptual ni las reglas de seguridad.

---

## 2. Qué demuestra la auditoría de Bee Cuore

La siguiente matriz distingue evidencia de diseño y evidencia de código. Los archivos de prueba encontrados demuestran que existen casos automatizados; **no demuestran por sí solos que CI se haya ejecutado con éxito**.

| Área | Evidencia en Bee Cuore | Estado de evidencia | Decisión para Lite |
|---|---|---|---|
| Identidad y manifiesto | `plugin-package.ts`, `plugin-package.test.ts` | Implementado en código y con pruebas presentes | Adoptar un manifiesto canónico versionado y ampliarlo con los contratos compartidos |
| Dependencias | `plugin-manager.ts`, resolver en `plugin-entitlements.ts`, pruebas de manager/paquete | Resolución, orden topológico y detección de ciclos implementados | Resolver todo el grafo antes de modificar el sistema |
| Paquetes ZIP | `plugin-zip-installer.ts`, `plugin-zip-installer.test.ts` | Validación, extracción en staging y verificación implementadas en esa rama | Reutilizar el enfoque; añadir el perfil de confianza multi-editor y la atestación de release |
| Firma e integridad | Digest SHA-256, firma del publicador y revalidación al arrancar | Implementado para el flujo ZIP observado; el trust store completo no | Separar integridad, identidad, confianza, certificación y entitlement |
| Trabajos de instalación | `plugin-install-jobs.ts`, `plugin-install-jobs.test.ts` | Persistencia, deduplicación, lease, recuperación y reintentos implementados | Mantener trabajos durables; adaptar el ámbito a instalación Lite |
| Migraciones | `plugin-migrations.ts`, pruebas en `plugin-package.test.ts` | Checksum inmutable, idempotencia y compensación presentes | Adoptar con política explícita para cambios no reversibles |
| Entitlements | `plugin-entitlements.ts`, `native-module-lifecycle.ts` | Modelo de grants/planes y estados efectivos implementados en Cuore | Mantener el contrato; simplificar los ámbitos comerciales en Lite |
| Registro nativo | `native-module-registry.ts` | Registro de descriptores, permisos y entitlements en código | Integrarlo en el registro universal, no crear un segundo catálogo |
| Frontend | `plugin-package.ts`, `building-plugins.md`, pruebas de arquitectura | Native Federation y transporte iframe existen como patrones diferentes; migración no completa | Definir un único contrato con transportes explícitos y política de confianza |
| Extensiones padre/hijo | `module-extension-architecture.md` | Arquitectura especificada; no equivale a runtime universal completo | Adoptar el contrato público y programar su implementación como capacidad posterior |
| Publicación y certificación | `module-publishing-signing-architecture.md` | Diseño de publisher registry, revisión y atestación propuesto | Mantener separados firma del editor y sello de certificación |
| Marketplace comercial | `plugin-marketplace.md` | Algunas operaciones y colas implementadas; checkout y partes de distribución pendientes según la rama | No bloquear el motor base por un App Store comercial completo |

### 2.1 Detalle de lo implementado en la referencia

**Manifiesto y validación**

El validador observado comprueba, entre otros aspectos:

- ID de módulo y versión semántica.
- Dependencias y rangos de versión admitidos.
- Servicios del host permitidos y sin duplicados.
- Permisos dentro del namespace del módulo.
- Rutas backend/frontend seguras.
- Configuración de Native Federation coherente.
- Allowlist de assets y prefijos API.
- Colecciones y migraciones sin duplicados.
- Digest, firma y storage key declarados.

**Resolución de dependencias**

El runtime ordena módulos por dependencias, admite relaciones transitivas y detecta dependencias ausentes y ciclos. La resolución de versión tiene pruebas para rangos exactos, caret, tilde, comparadores y alternativas.

**Recepción ZIP**

El instalador observado aplica límites de tamaño y cantidad de entradas, rechaza ZIP64 y entradas cifradas no admitidas, rutas absolutas/traversal, nombres duplicados, symlinks, archivos especiales, compresión no admitida, ratios excesivos y discrepancias CRC/tamaño. Extrae a staging y promueve el directorio versionado mediante rename. Revalida el paquete almacenado antes de aceptar una repetición y vuelve a comprobarlo al arrancar antes de importar el backend.

**Firma**

La implementación observada calcula SHA-256 sobre el inventario de archivos y verifica una firma del publicador sobre identidad, versión y digest. La configuración de esa rama utiliza una clave pública configurada; eso no equivale a un trust store multi-editor con rotación y revocación administrables.

**Trabajos durables**

La cola observada guarda acción, organización, módulo, actor, intentos, estado, fechas, worker y vencimiento de lease. Evita duplicar trabajos activos, recupera leases vencidos y evita que un worker antiguo finalice un trabajo después de perder la propiedad. Hay reintentos con backoff y límite de intentos.

**Migraciones**

Las migraciones tienen ID y SHA-256 inmutables, se ejecutan dentro del ámbito de organización, registran estado y evitan volver a ejecutar migraciones aplicadas. Si falla una migración o un hook posterior, el sistema puede intentar compensar en orden inverso. La falta o fallo del handler de compensación queda registrada como `rollback_failed`; no debe presentarse como rollback exitoso.

**Límites reales del frontend**

- Native Federation carga remotos Angular dentro del documento y del entorno JavaScript del host. Comparte dependencias singleton; no es un sandbox.
- El iframe heredado es un transporte distinto. El puente puede limitar APIs y no entregar el bearer token al iframe, pero no convierte el backend en código aislado.
- La documentación de Bee Cuore indica que la migración de todos los módulos de negocio a remotos empaquetados no estaba completa en las ramas auditadas.

### 2.2 Contradicciones y madurez documental

En las ramas auditadas hay documentos de Marketplace que describen etapas anteriores y declaran pendientes la verificación criptográfica, el heartbeat, la actualización o el rollback, mientras que ramas posteriores contienen código para algunas de esas capacidades.

Por ello, la documentación Lite no copiará frases de estado aisladas. La referencia se clasifica por evidencia:

- **Diseñado:** existe una especificación arquitectónica.
- **Implementado en Bee Cuore:** existe código en una rama concreta.
- **Pruebas presentes:** existen tests que cubren el comportamiento.
- **Ejecución verificada:** solo cuando se dispone del resultado real de CI/test con commit SHA.
- **Aceptado en producción:** solo con evidencia de despliegue/aceptación del entorno.

En esta auditoría se inspeccionó código y tests de las ramas indicadas, pero no se ejecutó CI ni se hizo una aceptación VPS. No se afirma que esas pruebas estén verdes ni que Lite tenga ya esas capacidades.

---

## 3. Modelo de módulo y propiedad

Todo módulo tiene:

- ID global, estable e inmutable.
- Editor/publicador.
- Versión semántica inmutable.
- Versión de esquema del manifiesto.
- Ediciones y versiones de runtime/API compatibles.
- Capacidades requeridas y proporcionadas.
- Dependencias y relaciones de extensión.
- Permisos.
- Entrypoints y transporte.
- Propiedad de datos, migraciones y configuración.
- Hooks de ciclo de vida.
- Política de activación.
- Licencia/entitlement, si aplica.
- Inventario, digest, firma y procedencia.

### 3.1 Tipos de módulo

1. **Módulos de sistema:** esenciales para el host. Su ciclo de vida lo controla el núcleo y no pueden retirarse desde la gestión ordinaria.
2. **Módulos funcionales oficiales:** publicados por Bee Cuore.
3. **Módulos de terceros:** publicados por un editor externo.
4. **Módulos privados/locales:** desarrollados para la instalación y firmados por una clave local confiada.
5. **Módulos padre e hijos:** un módulo puede publicar puntos de extensión y otro contribuir a ellos. No es una categoría de confianza distinta.

El tipo de origen no altera el contrato de permisos, datos ni ciclo de vida.

### 3.2 Propiedad de datos

- Cada módulo es dueño de sus colecciones, índices, esquema, repositorios, servicios, configuración y migraciones.
- Un módulo no consulta ni modifica directamente colecciones privadas de otro módulo.
- La integración se realiza mediante servicios, APIs, eventos o capacidades públicas versionadas.
- El contexto de Tenant se obtiene del contexto autenticado y validado del servidor. Nunca se confía en un `tenantId` enviado por el navegador; `locationId` es un scope adicional validado dentro del Tenant.
- La retirada del módulo no elimina sus datos por defecto.
- Los módulos de sistema pueden ofrecer servicios compartidos, pero su propiedad y contrato deben estar documentados.

---

## 4. Contrato del manifiesto y paquete

### 4.1 Fuente única de verdad

El manifiesto es la fuente de verdad de la release. El builder, ZIP, registro, catálogo y UI deben derivar de él. No se mantendrán versiones o listas de permisos/rutas duplicadas manualmente en varios sitios.

Una versión publicada nunca se sobrescribe. Cualquier corrección produce una nueva versión.

### 4.2 Campos obligatorios del contrato

El esquema canónico de Lite debe incluir:

| Grupo | Datos |
|---|---|
| Identidad | `id`, `name`, `publisherId`, `version`, `manifestVersion` |
| Producto | ediciones compatibles, categoría, descripción, licencia |
| Runtime | versión mínima/máxima, API y capacidades requeridas |
| Dependencias | módulos obligatorios/opcionales y rangos semver |
| Servicios | capacidades requeridas y proporcionadas |
| Seguridad | permisos, ámbito, red/API, jobs y recursos permitidos |
| Backend | transporte y entrypoint |
| Frontend | transporte, remoteEntry o entrypoint iframe, nombre remoto, módulo expuesto, rutas y assets |
| Datos | colecciones, propiedad, ámbito, configuración y migraciones |
| Lifecycle | hooks de install/update/disable/uninstall y política de activación |
| Extensiones | padres, contratos y contribuciones declaradas |
| Comercial | licencia y entitlement requerido/alcance |
| Integridad | inventario de archivos, SHA-256, firma y metadatos de procedencia |

El manifiesto debe validarse con un esquema versionado. Los campos críticos desconocidos se rechazan. La compatibilidad hacia delante solo se permite para campos que el esquema marque expresamente como opcionales.

### 4.3 Paquete canónico

La estructura exacta se congelará al definir el schema v1. Como principio:

- manifiesto en la raíz;
- backend y frontend dentro de carpetas declaradas;
- migraciones versionadas;
- assets declarados;
- README y metadatos de release;
- inventario/digest y envelope de firma;
- sin secretos, datos de clientes ni claves privadas.

El instalador debe validar el archivo completo en cuarentena antes de ejecutar o importar cualquier código.

### 4.4 Compatibilidad

La compatibilidad requiere comprobar edición, runtime, API, capacidades, dependencias, transporte frontend, esquema de datos y migraciones. Un ZIP firmado que no sea compatible se rechaza con un error específico y accionable.

Los módulos no pueden instalar ni actualizar Node.js, Angular, MongoDB, librerías globales, drivers ni servicios base del host.

---

## 5. Runtime universal y capacidades

El motor se compone de límites internos claros, aunque en Lite pueda desplegarse como un único proceso:

1. **Package Intake:** recepción, cuarentena y validación de artefactos.
2. **Manifest Validator:** esquema, identidad, compatibilidad y declaraciones.
3. **Trust Manager:** claves, firma, confianza local, revocación y certificación.
4. **Dependency Resolver:** grafo, rangos, ciclos y orden.
5. **Module Registry:** identidad, releases y descriptor activo.
6. **Lifecycle Manager:** instalación, actualización, activación, desactivación y retirada.
7. **Job Worker:** operaciones durables, lease, heartbeat, retry y recuperación.
8. **Migration Runner:** migraciones idempotentes, checksum y compensación.
9. **Capability Registry:** servicios, eventos, rutas, permisos y puntos de extensión.
10. **Entitlement Evaluator:** disponibilidad comercial y límites, cuando existan.
11. **Health/Audit:** salud, errores, transiciones y trazabilidad.

### 5.1 Registro único

El registro debe exponer un descriptor normalizado por módulo, tanto si procede del núcleo como de un ZIP. No debe existir un catálogo de permisos distinto del catálogo de módulos ni un registro frontend que contenga excepciones por ID de módulo.

El descriptor normalizado incluye identidad, versión, origen, capacidades, dependencias, permisos, transporte, estado y salud. El runtime rechaza IDs duplicados, permisos duplicados, capacidades no soportadas y declaraciones fuera del namespace del módulo.

### 5.2 Capacidades del host

El host publica una lista explícita y versionada de capacidades. Un módulo solo recibe los servicios declarados y autorizados. No recibe acceso indiscriminado al contexto completo ni secretos del host.

La lista inicial se definirá en la rama de implementación. Debe cubrir como mínimo identidad/contexto de Tenant, autorización, Query Runtime, Bee MCP Runtime, persistencia scoped, logging, auditoría, eventos, jobs, archivos y navegación, solo cuando Lite implemente realmente cada servicio.

---

## 6. Dependencias, extensiones e integración

### 6.1 Tipos de relación

| Relación | Qué significa |
|---|---|
| Obligatoria | El módulo no funciona sin el módulo/capacidad requerido |
| Opcional | Añade funcionalidad, pero su ausencia no bloquea el módulo |
| Extensión padre/hijo | Contribuye a un punto público de otro módulo |
| Integración entre pares | Usa APIs/eventos públicos sin inyectar UI |

Una extensión implica una dependencia compatible con el padre, pero una dependencia no concede permiso para inyectar UI ni alterar su comportamiento.

### 6.2 Resolución

Antes de instalar o actualizar:

1. Resolver todo el grafo transitivo.
2. Comprobar existencia y rangos de versión.
3. Detectar ciclos y conflictos.
4. Calcular orden de instalación/actualización.
5. Comprobar que la retirada no deja dependientes activos.
6. Mostrar el plan completo al administrador.
7. No modificar datos hasta que la resolución termine correctamente.

Las dependencias opcionales no bloquean la funcionalidad principal.

### 6.3 Extensiones padre/hijo

Un padre publica puntos de extensión con:

- ID namespaced y versión semántica de contrato.
- Ubicación y tipos de contribución permitidos.
- Esquema de contexto de solo lectura y configuración.
- Permisos y alcance.
- Reglas de orden y conflicto.
- Política de fallo.
- Política de deprecación y compatibilidad.

Contribuciones admitidas podrán incluir acciones, tabs, paneles, widgets, campos, suscriptores de eventos, validadores, pasos de workflow y adaptadores. No se aceptan selectores CSS, nombres de componentes privados ni hooks arbitrarios como APIs.

El runtime compone contribuciones de forma determinista. Un hijo desactivado pierde sus contribuciones; el padre y otros hijos siguen funcionando. Una contribución nunca sustituye a otra salvo que el contrato del padre permita expresamente esa operación.

**Estado:** arquitectura definida en Bee Cuore; esquema final y registro universal de contribuciones pendientes de implementación y pruebas integrales en Lite.

---

## 7. Seguridad, confianza, certificación y licencias

Son controles independientes y deben mostrarse por separado:

| Control | Pregunta |
|---|---|
| Integridad | ¿Los bytes coinciden con el digest firmado? |
| Firma | ¿Qué clave de editor aprobó esta release? |
| Identidad | ¿A qué publicador pertenece esa clave? |
| Confianza local | ¿Esta instalación permite ejecutar a ese publicador? |
| Revisión/certificación | ¿Bee Cuore revisó esta release bajo su programa? |
| Compatibilidad | ¿Funciona con esta edición, runtime y capacidades? |
| Entitlement | ¿La instalación tiene derecho comercial a usarla? |
| Activación | ¿Owner/Admin la habilitó? |

Una firma válida no demuestra que el módulo sea seguro, no concede una licencia y no equivale a certificación. La certificación Bee Cuore es una afirmación de revisión de la plataforma, no un requisito para que un módulo privado local pueda ser confiado por su instalación.

### 7.1 Claves

- Cada publicador controla su clave privada.
- Las claves oficiales de Bee Cuore se mantienen fuera del servidor público, preferiblemente en KMS/HSM o mecanismo equivalente.
- Lite permite claves locales para desarrollo privado.
- La clave local se confía solo en la instalación que la acepta, salvo exportación y aceptación explícitas.
- Se soportan rotación, revocación, expiración y trazabilidad.
- Nunca se incluyen claves privadas en el ZIP, imagen Docker, repositorio o instalación cliente.

La firma del editor cubre la release exacta. La plataforma puede añadir una atestación separada que identifica el artefacto revisado/publicado. No debe reescribir el ZIP de terceros y atribuir al editor la firma de bytes modificados.

### 7.2 Confianza local

El Owner/Admin puede:

- aceptar o revocar una clave local;
- permitir módulos de un publicador confiable;
- bloquear un editor o release revocado;
- consultar el motivo y la procedencia de la confianza.

La política de confianza debe ser explícita y auditable. No habrá confianza automática por aparecer en un catálogo, por ser gratuito o por tener una firma matemáticamente válida.

### 7.3 Entitlements

El motor debe funcionar con módulos locales gratuitos sin depender de un App Store. Cuando haya módulos comerciales, el entitlement autoriza el uso dentro de un alcance definido. No se confunde con paquete instalado, confianza o activación.

En Lite se adopta el modelo común de V2-ADR-002, con los scopes aplicables a la edición: instalación, Tenant único, módulo y capacidad. Lite no necesita operator/deployment entitlement de SaaS ni un Control Plane comercial multi-tenant. El namespace de entitlement no sustituye al Tenant scope de datos.

La resolución distingue siempre:
- Registered/compatible: el runtime conoce el descriptor y la edición/API lo soporta.
- Entitled: existe un derecho válido para instalación/Tenant/módulo/capacidad cuando corresponda.
- Provisioned/activated/ready: la capacidad está disponible, activada y sus dependencias listas.
- Authorized: el actor tiene permiso y ACL para la operación concreta.

La disponibilidad efectiva no se reduce a un booleano. Instalación, compatibilidad, entitlement, activación/readiness y autorización son dimensiones independientes. Perder un entitlement bloquea nuevas operaciones protegidas según política, pero no borra automáticamente datos ni configuración.

Los cinco módulos oficiales del Grupo C son opcionales instalables en Lite. Bee MCP, Bee Devices y Bee AI Providers requieren entitlements independientes. Bee Documents y Bee Contacts pueden ofrecer perfiles funcionales Lite con sus propios límites. La instalación de un paquete no crea entitlement; un entitlement no concede permisos al usuario.

Referencia normativa: [V2-ADR-002 — modelo común de capacidades, entitlements y licencias](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/capabilities-entitlements-and-licensing.md) y [V2-ADR-003 — distribución de módulos de sistema](https://github.com/alexandre-aparicio/bee-cuore/blob/v2/docs/01-architecture/module-distribution-and-system-modules.md).

---

## 8. Estados y ciclo de vida

No se usará una única propiedad booleana `installed`. El estado efectivo resulta de varias dimensiones:

1. **Release:** disponible, retirada, revocada o inválida.
2. **Confianza:** confiada, pendiente, bloqueada o revocada.
3. **Compatibilidad:** compatible o incompatible con motivo.
4. **Derecho:** permitido, no requerido, expirado o revocado.
5. **Instalación:** no instalada, en cola, instalando, instalada, actualizando, desinstalando o fallida.
6. **Activación:** activa, inactiva o bloqueada.
7. **Runtime:** pendiente, cargando, saludable o fallido.

La UI debe presentar un estado principal y una explicación; internamente se conservan las dimensiones para evitar transiciones ambiguas.

### 8.1 Descubrir y planificar

- Mostrar la versión, publicador, firma, confianza, compatibilidad, permisos, dependencias, licencia y origen.
- Calcular el plan de instalación y sus consecuencias.
- Comprobar autorización del actor.
- Rechazar incompatibilidades antes de escribir.
- Solicitar confirmación cuando haya permisos sensibles o migraciones relevantes.

### 8.2 Instalar

1. Crear trabajo durable con ID, actor, módulo, versión, acción y correlación.
2. Descargar/recibir en cuarentena.
3. Aplicar límites y validar ZIP, manifiesto, digest, firma, trust, compatibilidad y dependencias.
4. No ejecutar código en cuarentena.
5. Promover atómicamente a almacenamiento versionado e inmutable.
6. Reclamar trabajo con lease y heartbeat.
7. Ejecutar migraciones idempotentes en orden.
8. Ejecutar hooks de instalación.
9. Registrar descriptor, rutas, permisos y contribuciones.
10. Marcar instalada y activar según política solo después de completar todo.
11. Registrar auditoría y resultado.

La API responde con aceptación asíncrona (por ejemplo, HTTP 202 y job ID) y el cliente consulta el progreso. No se mantiene una petición HTTP abierta para trabajos largos.

### 8.3 Actualizar

- Cada release es inmutable.
- Conservar la versión previa hasta que la nueva supere todas las comprobaciones.
- Verificar compatibilidad, dependientes y plan de migración.
- Ejecutar solo migraciones de actualización aplicables.
- Pasar la versión anterior al hook de actualización.
- Cambiar la versión activa únicamente al completar el proceso.
- Si falla, compensar en orden inverso cuando sea seguro.
- Si no existe compensación o falla, dejar `rollback_failed` y estado recuperable.
- No borrar la versión anterior ni datos del módulo como efecto secundario del fallo.

### 8.4 Desactivar

- Impedir nuevas rutas, acciones, jobs y contribuciones.
- Mantener paquete y datos.
- No ejecutar nuevos trabajos del módulo.
- Permitir reactivación solo si la release, confianza, compatibilidad y dependencias siguen válidas.

### 8.5 Desinstalar

- Bloquear la retirada de módulos de sistema.
- Impedir retirar un módulo requerido por otro activo.
- Ejecutar hook de retirada y migraciones declaradas.
- Revocar rutas, permisos efectivos, contribuciones y jobs.
- Conservar datos por defecto; exportación y borrado son operaciones explícitas y separadas.
- Si falla el hook, no marcar como desinstalado.
- La retirada nunca debe borrar datos por revocación de entitlement, editor o certificación.

---

## 9. Trabajos durables y recuperación

Las operaciones largas son trabajos persistentes. Un trabajo contiene como mínimo:

- ID, módulo, versión y acción;
- instalación Lite y actor que lo solicitó;
- estado, intentos, fechas y progreso;
- worker propietario, lease y heartbeat;
- resultado, error y correlación de auditoría.

Reglas:

- Una sola operación activa incompatible por módulo e instalación.
- Las solicitudes duplicadas devuelven el trabajo activo en vez de iniciar otro.
- Los leases vencen y pueden ser reclamados por otro worker.
- Un worker que perdió el lease no puede renovar, completar ni fallar el trabajo.
- Los reintentos usan backoff y límite definido.
- El trabajo sobrevive a reinicios del proceso.
- Los fallos terminales liberan la clave de deduplicación.
- El estado puede consultarse desde el panel por un administrador autorizado.

Bee Cuore tiene una implementación de referencia con leases, recuperación, deduplicación y reintentos. Lite debe conservar ese patrón y adaptarlo al Tenant único de la instalación, sin crear una cola ni un scope de datos alternativo.

---

## 10. Frontend y backend: transportes explícitos

### 10.1 Backend

Los módulos backend ejecutados dentro del proceso del host son código confiable con privilegios del proceso. Una firma valida origen e integridad; no crea sandbox.

- Entry point explícito y verificado.
- Servicios del host allowlisted.
- Secretos mínimos y nunca acceso al JWT signing secret.
- Contexto de Tenant derivado del servidor; localización como scope adicional cuando corresponda.
- Autorización en cada handler.
- Repositorios scoped.
- Dependencias compatibles con el runtime.
- No modificar paquetes globales ni servicios del host.

Si Lite necesita ejecutar código de terceros no plenamente confiable, deberá diseñar un aislamiento real separado (proceso/servicio y políticas de recursos/red). No se prometerá aislamiento que no exista.

### 10.2 Angular Native Federation

- RemoteEntry, remoteName, exposedModule, rutas y assets declarados.
- Angular/framework compartidos según baseline del host, con singleton y strict version cuando corresponda.
- Build y runtime compatibles.
- Solo cargar código de publicadores/releases autorizados.
- El host conserva autorización backend; el frontend no otorga permisos.

Native Federation comparte el documento y el entorno JS del host; no es un sandbox.

### 10.3 Iframe heredado

Puede mantenerse como transporte de compatibilidad para HTML/JS aislado, con CSP, allowlist de assets y puente de mensajes limitado. El token del host no se entrega al iframe. El backend sigue siendo una frontera distinta y confiable.

No se mezclarán las declaraciones de iframe y Native Federation en un mismo entrypoint ambiguo.

---

## 11. Permisos y seguridad de datos

- Cada módulo declara permisos con namespace propio.
- El registro valida unicidad y pertenencia al módulo.
- El Owner/Admin administra grants mediante el catálogo central.
- Cada API comprueba permiso, estado efectivo del módulo y acceso al recurso.
- La UI solo oculta o muestra opciones; nunca sustituye autorización.
- Las dependencias no heredan permisos.
- El módulo recibe solo servicios/capacidades declarados.
- Toda consulta de datos se limita al Tenant resuelto por el servidor y, cuando proceda, a una localización validada.
- Se auditan cambios de confianza, grants, instalación, activación, actualización y retirada.

---

## 12. Observabilidad y experiencia de administración

La gestión de módulos debe permitir consultar:

- ID, nombre, versión y editor.
- origen (oficial, tercero o local);
- digest, firma, clave y estado de confianza;
- certificación, si existe;
- compatibilidad y dependencias;
- permisos y capacidades solicitadas;
- estado de instalación, activación y salud;
- trabajo actual, progreso, intentos y error accionable;
- migraciones aplicadas y estado de compensación;
- historial de versiones y auditoría.

Los errores deben identificar causa y solución posible: runtime incompatible, dependencia ausente, firma inválida, clave revocada, permiso no concedido, migración fallida, lease perdido, extensión no compatible, etc.

No se mostrarán estados engañosos como «Instalado» cuando el paquete solo se ha subido o cuando el runtime aún no ha cargado.

---

## 13. Pruebas y criterios de aceptación obligatorios

Un módulo y el motor no se consideran listos por compilar. El conjunto mínimo de aceptación incluye:

### Paquete y confianza
- Manifiesto inválido, ID/version duplicados y campos críticos desconocidos.
- Digest alterado, firma incorrecta, clave desconocida y clave revocada.
- Rotación y revocación de claves.
- ZIP con traversal, rutas absolutas, symlinks, archivos especiales, rutas duplicadas/case-colliding, ZIP truncado, CRC incorrecto, compresión excesiva y límites excedidos.
- Re-subida idéntica idempotente y misma versión con bytes distintos rechazada.
- Ningún código ejecutado durante la validación.

### Compatibilidad y dependencias
- Edición/runtime/API incompatible.
- Dependencia ausente, opcional, transitiva, rango incompatible y ciclo.
- Orden determinista.
- No retirar una dependencia con dependientes activos.
- Plan sin escrituras cuando hay conflicto.

### Lifecycle y recuperación
- Instalación limpia y repetida.
- Activación manual/automática.
- Desactivación y reactivación.
- Actualización y fallo antes/después de migrar.
- Desinstalación y fallo de hook.
- Reinicio de API/worker durante el trabajo.
- Lease expirado, heartbeat, worker obsoleto y recuperación.
- Reintentos y error terminal.
- Concurrencia de solicitudes duplicadas.
- Ningún estado parcial ni falso éxito.

### Datos y permisos
- Aislamiento por Tenant y segmentación adicional por localización cuando corresponda.
- Acceso cruzado entre módulos denegado.
- Permiso comprobado en backend.
- Entitlement revocado sin borrar datos.
- Desinstalación conserva datos por defecto.

### Frontend y extensiones
- RemoteEntry y chunks reales en el host.
- Versiones singleton/strict de Angular.
- Rutas y assets allowlisted.
- Iframe sin token y puente limitado.
- Extensión incompatible o duplicada rechazada.
- Fallo de un hijo no rompe padre ni otros hijos.

### Calidad de entrega
Cada resultado debe indicar commit SHA, workflow/test, entorno, comandos ejecutados y resultado. Los gates de CI, build Angular, tests backend, integración MongoDB y aceptación en VPS se documentan por separado.

---

## 14. Plan de construcción de Lite

El orden evita construir módulos funcionales sobre contratos inestables.

| Fase | Entregable | Salida exigida |
|---|---|---|
| 0. Contrato | Manifiesto v1, IDs, estados, capacidades y transportes | Schema congelado y fixtures válidos/ inválidos |
| 1. Registro | Descriptor universal y catálogo interno | Módulos nativos y empaquetados normalizados |
| 2. Seguridad | ZIP intake, digest, firma y trust store | Rechazo seguro antes de ejecutar |
| 3. Dependencias | Resolver transitivo y plan de operaciones | Sin ciclos, conflictos ni cambios parciales |
| 4. Lifecycle | Jobs, leases, instalación, activación y retirada | Recuperación tras reinicios y concurrencia |
| 5. Datos | Migraciones, checksums y compensación | Upgrade repetible y fallos recuperables |
| 6. Runtime | Backend y transporte frontend soportado | Carga y autorización real |
| 7. Extensiones | Puntos públicos padre/hijo | Composición determinista y aislamiento de fallos |
| 8. Administración | UI de catálogo, confianza, permisos y jobs | Diagnóstico y auditoría comprensibles |
| 9. Endurecimiento | CI, pruebas de seguridad y aceptación VPS | Evidencia completa antes de producción |

El primer release debe limitar deliberadamente los transportes y capacidades que realmente se pueden probar. Es preferible soportar bien un conjunto pequeño de módulos que declarar compatibilidad universal sin aislamiento, rollback o pruebas suficientes.

---

## 15. Decisiones de Lite pendientes de cerrar

Estas decisiones no deben ocultarse ni resolverse por accidente durante la implementación:

1. Si v1 admite backend empaquetado, Native Federation, iframe heredado o solo una selección de ellos.
2. Schema exacto del manifiesto v1 y política de evolución.
3. Catálogo inicial de capacidades del host.
4. Si el primer release acepta solo módulos oficiales/locales o también terceros.
5. Modelo de trust store, rotación y revocación.
6. Qué significa «Certificado por Bee Cuore» y quién puede emitir esa atestación.
7. Si entitlement comercial entra en v1 o se deja preparado sin bloquear módulos locales.
8. Límites de CPU, memoria, disco, red y concurrencia para jobs/módulos.
9. Política de backup, retención y exportación de datos al retirar un módulo.
10. Contrato de extensión padre/hijo v1.
11. Estrategia de migraciones irreversibles y recuperación manual.
12. Gates exactos de CI y entorno VPS de aceptación.

---

## 16. Fuentes auditadas y trazabilidad

Repositorio de referencia: `alexandre-aparicio/bee-cuore`.

### Ramas recientes relevantes revisadas

- `feat/module-trust-certification`
- `feat/module-ecosystem`
- `feat/module-publishing-signing`
- `feat/connected-devices-0.4.0-release`
- `chore/remove-dead-time-tracking-host-code`
- `feat/connected-devices-plugin`
- `docs/reconcile-async-plugin-lifecycle`
- `docs/roadmap-after-async-uninstall`
- `docs/roadmap-after-install-queue`
- `docs/reconcile-durable-plugin-install`

Estas son las diez ramas recientes relevantes para el ecosistema modular y su ciclo de vida identificadas en la revisión anterior; no se afirma que sean el orden cronológico global de todas las ramas del repositorio.

### Documentación de arquitectura

- `feat/module-ecosystem/docs/module-ecosystem-architecture.md`: ecosistema común Lite/Cuore, publicación, trust, licencias y runtime universal. Especificación propuesta.
- `feat/module-publishing-signing/docs/module-extension-architecture.md`: contrato padre/hijo y puntos de extensión. Especificación propuesta.
- `feat/module-publishing-signing/docs/module-publishing-signing-architecture.md`: publisher identity, firma, atestación, cuarentena y releases inmutables. Especificación propuesta.
- `feat/module-trust-certification/docs/plugin-package-architecture.md`: flujo ZIP, estados, transporte frontend y limitaciones.
- `feat/module-trust-certification/docs/building-plugins.md`: guía de desarrollo, autorización, datos y Native Federation.
- `feat/module-trust-certification/docs/plugin-marketplace.md` y `docs/reconcile-async-plugin-lifecycle/docs/plugin-marketplace.md`: evolución y limitaciones del Marketplace y lifecycle.

### Código contrastado en `feat/module-trust-certification`

| Archivo | SHA del blob revisado |
|---|---|
| `src/core/plugin-install-jobs.ts` | `e6f1017e4b9a74ae1c4c1b6c2fe43736553429ae` |
| `src/core/plugin-manager.ts` | `202cc6fa97de58cf6396a79bd86d3b829869fcd6` |
| `src/core/plugin-migrations.ts` | `36f427403e59cfae9001cc9480569363e28be2c7` |
| `src/core/plugin-package.ts` | `58f3b68afef3708c6b4848aa118d7f609242bd83` |
| `src/core/plugin-zip-installer.ts` | `43c924debf58ab344108d7cad1687db2f0409b6c` |
| `src/core/plugin-entitlements.ts` | `5ef101519bfb990df0aa432b18a1aa64ca9a90b2` |
| `src/core/native-module-lifecycle.ts` | `16e88352b4693d7f29f6dddc48e6d3ac3a3c1c70` |
| `src/core/native-module-registry.ts` | `a7782e1974a4b6039352ea046807a101492fc534` |

### Pruebas encontradas

- `test/plugin-install-jobs.test.ts`: deduplicación, lease vencido, recuperación, workers obsoletos, reintentos y lifecycle jobs.
- `test/plugin-zip-installer.test.ts`: extracción, path traversal, firma alterada, symlinks y paquete firmado.
- `test/plugin-manager.test.ts`: aislamiento de configuración, dependencias, orden y servicios.
- `test/plugin-package.test.ts`: manifiesto, rangos semver, dependencias, migraciones, checksums y compensación.
- `test/plugin-architecture.test.ts`: independencia del host, Native Federation, registro frontend genérico y permisos.

**Límite de auditoría:** se revisó contenido de ramas, código y casos de prueba. No se ejecutó el conjunto de tests, CI ni despliegue VPS durante esta tarea. Por tanto, no se declara que Bee Cuore o Lite tengan todos estos comportamientos verificados en producción.

---

## 17. Regla final

El sistema de módulos de Lite se considerará correcto cuando todos los tipos de módulo utilicen el mismo contrato, ninguna operación pueda dejar el sistema en un estado ambiguo, los permisos se comprueben en backend, los datos sobrevivan a fallos y retiradas, y cada release sea reproducible, compatible, verificable y auditable.

La documentación de Bee Cuore aporta una base importante ya implementada y mejoras arquitectónicas valiosas. Lite debe aprovechar ambas, pero solo marcará una capacidad como lista cuando esté implementada y probada en el propio repositorio y entorno de Lite.
