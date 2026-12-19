# Contrato de manifiesto v1 — Bee Cuore Lite

## Estado

- **Rama:** `main`.
- **Tipo:** especificación técnica; contrato TypeScript equivalente y validador estricto implementados, aún no conectados al runtime.
- **Base normativa:** `main/docs/01-architecture/module-ecosystem.md`.
- **Referencia de implementación:** ramas modulares recientes de `alexandre-aparicio/bee-cuore`.
- **Objetivo:** fijar un contrato común, validable y extensible para módulos integrados con el host y módulos distribuidos como paquetes.
- **No implica:** que Package Intake, Module Registry, Capability Registry, Trust Manager, Runtime Loader o Lifecycle Manager estén implementados en Lite.

Este documento define el contrato de manifiesto v1. Se ha implementado un validador TypeScript equivalente con tipos compartidos en src/module-runtime/contracts/module-manifest.contract.ts. Los fixtures de conformidad y la integración con Package Intake/Module Registry siguen pendientes.

---

## 1. Decisiones de diseño

1. **Un manifiesto para todos los módulos.** Un módulo del sistema, oficial, de terceros o privado usa el mismo modelo lógico. El origen del código no cambia sus permisos, dependencias o ciclo de vida.
2. **Identidad separada de distribución.** `moduleId` y `publisherId` son estables; nombre visible, URL, repositorio o clave pueden cambiar.
3. **Versión única.** `version` del manifiesto es la fuente de verdad de la release. El nombre del ZIP, catálogo, etiquetas y metadatos de build se generan desde ella. Si un `package.json` técnico necesita versión, el build comprueba igualdad; no se mantiene como segunda autoridad.
4. **Schema versionado.** `manifestVersion` identifica el contrato, no la versión del módulo. Una migración de esquema no es una actualización funcional del módulo.
5. **Compatibilidad explícita.** El manifiesto declara ediciones, rango del runtime/API y capacidades requeridas/opcionales. No basta con declarar «Lite compatible».
6. **Dependencias diferenciadas.** Dependencias de módulos, servicios del host y capacidades no son la misma cosa y usan propiedades separadas.
7. **Permisos namespaced.** Cada permiso pertenece al módulo. Los grants por defecto son recomendaciones iniciales, no autorización efectiva.
8. **Datos propiedad del módulo.** El manifiesto declara colecciones, migraciones y ámbito; el runtime aplica el contexto de instalación/organización desde el servidor.
9. **Transportes explícitos.** El backend y el frontend se declaran de forma inequívoca. No se puede declarar simultáneamente iframe y Native Federation en un mismo frontend.
10. **Integridad fuera del manifiesto.** El digest y las firmas se transportan en un envelope separado para evitar autorreferencia/circularidad del hash. El manifiesto declara el perfil de artefacto, pero no se firma a sí mismo incluyendo su propio digest.
11. **Desconocido no significa permitido.** Se rechazan campos desconocidos en namespaces críticos. Solo se ignoran extensiones declaradas expresamente como opcionales y namespaced.
12. **No se ejecuta durante validación.** El manifiesto y el paquete se validan en cuarentena antes de importar cualquier código.

---

## 2. Identidad y metadatos

| Campo | Tipo | Obligatorio | Regla |
|---|---|---:|---|
| `manifestVersion` | integer | Sí | Inicialmente `1`. |
| `moduleId` | string | Sí | ID global, minúsculas, estable e inmutable; patrón namespaced acordado. |
| `publisherId` | string | Sí | Identidad estable del publicador; no es una clave criptográfica. |
| `version` | string | Sí | SemVer completa `major.minor.patch`, prerelease opcional; una release publicada es inmutable. |
| `displayName` | string | Sí | Nombre visible, no usado como identidad. |
| `description` | string | Sí | Descripción breve. |
| `category` | string | Sí | Categoría del catálogo, validada contra valores permitidos o namespace controlado. |
| `icon` | object | No | Referencia a asset incluido y declarado; no URL remota arbitraria. |
| `homepage` | string | No | URL informativa HTTPS. |
| `documentation` | string | No | URL informativa HTTPS. |
| `license` | object | Sí | Identificador y referencia del texto de licencia; no concede entitlement. |
| `releaseNotes` | string | No | Resumen de cambios de la release. |

### 2.1 Identificadores

- `moduleId` no cambia al renombrar el módulo, transferirlo a otro editor o cambiar el nombre comercial.
- `publisherId` identifica al responsable de publicar la release.
- La clave de firma tiene su propio `keyId`, con rotación y revocación independientes.
- No se reutiliza un `moduleId` retirado para otro producto.
- Un cambio de publicador exige un procedimiento de transferencia de propiedad auditable; no se cambia silenciosamente la identidad del editor.

---

## 3. Compatibilidad y capacidades

Ejemplo conceptual:

```json
{
  "compatibility": {
    "editions": ["lite", "cuore"],
    "runtime": { "min": "1.0.0", "maxExclusive": "2.0.0" },
    "api": { "min": "1.0.0", "maxExclusive": "2.0.0" },
    "requiredCapabilities": ["storage.files.v1", "identity.current-user.v1"],
    "optionalCapabilities": ["events.publish.v1"]
  }
}
```

Reglas:

- `editions` contiene una o ambas ediciones admitidas: `lite`, `cuore`.
- Los rangos son inclusivos por mínimo y exclusivos por máximo para evitar ambigüedad.
- Runtime y API tienen versiones distintas: una release del host puede cambiar sin romper necesariamente el contrato público de API.
- Cada capacidad tiene ID namespaced y versión explícita.
- Una capacidad requerida desconocida o ausente bloquea instalación/activación.
- Una capacidad opcional desconocida se ignora, pero no puede ser invocada por el módulo.
- Una capacidad disponible no concede permisos sobre recursos.
- No se aceptan nombres de servicios arbitrarios como si fueran capacidades válidas: el registro del host es la autoridad.

El catálogo inicial de capacidades se definirá en el contrato de runtime del motor. No se fijan aquí nombres internos del código Bee Cuore como `mongoDbName`, `sessionIdSecret` o `pluginPackagePath`: son detalles de configuración del host y no APIs que un módulo deba recibir directamente.

---

## 4. Dependencias

Ejemplo:

```json
{
  "dependencies": [
    {
      "moduleId": "bee-files",
      "version": ">=1.2.0 <2.0.0",
      "optional": false
    }
  ]
}
```

- `moduleId` debe ser único dentro del array.
- `version` utiliza un subconjunto SemVer documentado y probado; no expresiones arbitrarias.
- `optional` por defecto es `false`.
- Dependencias transitivas se resuelven antes de modificar el sistema.
- Los ciclos, rangos incompatibles, dependencias ausentes y conflictos bloquean el plan.
- Una dependencia opcional ausente no bloquea la funcionalidad principal.
- Las dependencias entre módulos no sustituyen las declaraciones de capacidades.
- No se permite descargar e instalar dependencias globales Node/Angular desde el paquete.

---

## 5. Backend y frontend

### 5.1 Backend

Contrato propuesto:

```json
{
  "backend": {
    "transport": "host-process",
    "entrypoint": "backend/index.mjs",
    "apiVersion": "1.0.0",
    "requiredCapabilities": ["database.module-scope.v1", "audit.write.v1"]
  }
}
```

El primer runtime backend propuesto es el proceso host Node/Fastify, con registro encapsulado por módulo. Esto **no es sandbox**. El módulo ejecuta código con los privilegios del proceso, por lo que solo puede cargarse tras validar paquete, firma, confianza, compatibilidad y política local. Si Lite necesita ejecutar módulos de publicadores no confiables, será necesario diseñar aislamiento real fuera del proceso; no se afirmará que Fastify encapsulation lo proporciona.

Reglas:
- entrypoint relativo, sin traversal, rutas absolutas ni enlaces simbólicos;
- formato ES module compatible con runtime del host;
- imports externos limitados al baseline y dependencias permitidas;
- servicios del host mediante APIs versionadas, no secretos ni acceso global;
- rutas y hooks montados bajo scope propio;
- autorización en cada handler/servicio y contexto de organización derivado del servidor.

### 5.2 Frontend

Propuesta v1: Native Federation como transporte frontend principal de módulos Angular.

```json
{
  "frontend": {
    "transport": "native-federation",
    "remoteEntry": "frontend/remoteEntry.json",
    "remoteName": "inventoryRemote",
    "exposedModule": "./Component",
    "routes": [
      { "path": "/inventory", "component": "inventory-home" }
    ],
    "assets": ["frontend/remoteEntry.json", "frontend/main.js", "frontend/styles.css"]
  }
}
```

Reglas:
- versión Angular/Native Federation compatible con la baseline del host; el manifiesto declara contrato, el build valida dependencias compartidas reales;
- Angular y dependencias compartidas singleton/strict según la configuración del host;
- remoteEntry, remoteName y exposedModule son obligatorios para este transporte;
- los assets son una allowlist exacta; no se sirven archivos arbitrarios del directorio;
- las rutas son únicas, relativas al router del host y no pueden colisionar con rutas reservadas;
- el frontend no otorga permisos ni sustituye guards backend;
- Native Federation comparte contexto JS del documento host y **no es sandbox**.

Iframe queda fuera del transporte estándar v1. Si se necesita por compatibilidad con un módulo concreto, se añadirá como transporte separado y explícito, con contrato de mensajes, CSP, allowlist API y sin entregar el token bearer. No se declarará un mismo frontend como iframe y Native Federation simultáneamente.

---

## 6. Permisos y roles por edición

Cada permiso declara:

- `key`: namespace del módulo, por ejemplo `inventory.items.read`;
- `resource` y `action`;
- etiqueta traducible o clave i18n;
- sensibilidad y asignabilidad a roles personalizados, si el modelo de Lite lo permite;
- grants iniciales recomendados por edición.

Ejemplo:

```json
{
  "permissions": [
    {
      "key": "com.example.inventory.items.read",
      "resource": "items",
      "action": "read",
      "label": "permissions.inventory.items.read",
      "sensitive": false,
      "defaultGrants": {
        "lite": {
          "owner": true,
          "admin": true,
          "member": true,
          "guest": false
        },
        "cuore": {
          "owner": true,
          "admin": true,
          "manager": true,
          "member": false
        }
      }
    }
  ]
}
```

Decisiones para Lite:

- Roles iniciales: `Owner`, `Admin`, `Member`, `Guest`.
- El contrato no impone roles de Bee Cuore que Lite no tenga, como `manager`.
- Los grants por defecto son sugerencias aplicadas al instalar; un administrador autorizado puede revisarlos según la política de permisos de Lite.
- La ausencia de una clave de rol en una edición significa que no se concede ese permiso por defecto.
- Los roles y permisos efectivos se comprueban en backend en cada operación.
- No se acepta un permiso fuera del namespace del módulo ni duplicados.

La estructura por edición permite que un mismo paquete sea compatible con ambos productos sin asumir que tienen idéntico catálogo de roles.

---

## 7. Datos, migraciones y configuración

Ejemplo:

```json
{
  "data": {
    "scope": "tenant",
    "collections": ["inventory_items", "inventory_locations"],
    "settingsSchema": {},
    "migrations": [
      {
        "id": "2027-01-create-items",
        "phase": "install",
        "checksum": "64-lowercase-hex-sha256",
        "reversible": true
      }
    ]
  }
}
```

Reglas:
- El módulo declara únicamente colecciones que posee. El scope admite tenant o platform; en Lite, tenant se resuelve al único Tenant de la instalación. Una Location es un sub-scope derivado del contexto, no un scope de instalación alternativo.
- Los nombres deben respetar namespace/prefijo reservado para evitar colisiones.
- El runtime aplica índices y migraciones mediante APIs controladas.
- Cada migración tiene ID estable, checksum y fase `install`, `upgrade` o `uninstall`.
- Una migración aplicada no puede cambiar de contenido manteniendo el mismo ID.
- `reversible: true` requiere handler de compensación presente y probado; la bandera sola no demuestra reversibilidad.
- Los cambios irreversibles deben declararse y requerir estrategia de backup/forward recovery.
- Los datos se conservan al desinstalar por defecto. El borrado/exportación es un flujo separado, explícito y autorizado.
- La configuración se valida con un schema; los secretos se guardan mediante el servicio seguro del host, nunca dentro del manifiesto.

---

## 8. Extensiones

El manifiesto puede declarar:

- módulos padre requeridos y rango del contrato de extensión;
- IDs de puntos de extensión públicos;
- tipo de contribución y payload tipado;
- prioridad/orden solo si el padre lo admite.

La dependencia con el padre debe declararse también en `dependencies`. El runtime valida que el punto de extensión existe, está publicado y admite esa contribución. No se admiten selectores CSS, componentes privados, monkey-patching ni hooks internos.

El contrato detallado padre/hijo se mantiene en la especificación de extensiones. Si esa capacidad no está habilitada en Lite v1, el validador debe rechazar declaraciones de extensión como no soportadas, no ignorarlas silenciosamente.

---

## 9. Licencia, entitlement y confianza

Son conceptos separados:

- `license` identifica condiciones legales de uso/redistribución.
- `commercial.entitlement` declara si el módulo requiere un derecho comercial y el alcance soportado.
- `publisherId` identifica al publicador.
- La firma del publicador acredita aprobación del artefacto por su clave.
- La atestación de Bee Cuore acredita aceptación de esa release bajo una política de publicación.
- La confianza local decide si esta instalación permite cargar ese publicador/clave.
- La compatibilidad determina si el runtime puede ejecutar la release.

En Lite single-organization, no se copiará el flujo de grants por tenant ni el catálogo de planes de Bee Cuore. El motor debe permitir módulos locales sin dependencia de un Marketplace comercial. El entitlement local/remoto se integra mediante un adaptador posterior y no se usa como sustituto de firma o confianza.

### 9.1 Envelope de integridad y firma

El artefacto incluye `module.json` y los archivos declarados. Un envelope separado acompaña al ZIP y contiene, como mínimo:

- algoritmo y versión del perfil criptográfico;
- `moduleId`, `publisherId`, `version`;
- digest SHA-256 del artefacto según inventario canónico;
- digest del manifiesto;
- inventario ordenado de rutas, tamaños y digests;
- `keyId` y firma del publicador;
- atestación de plataforma opcional y separada.

La serialización canónica, domain separation, algoritmo y política de rotación deben cerrarse en el perfil criptográfico antes de producción. No se debe firmar una representación JSON ambigua ni incluir en el digest el propio envelope que contiene ese digest.

La verificación local recalcula inventario y digest; no confía en hashes declarados sin recomputarlos.

---

## 10. Campos prohibidos y reglas de validación

El manifiesto no puede contener:

- claves privadas, tokens, contraseñas ni secretos;
- rutas absolutas, rutas de host o rutas con traversal;
- URLs ejecutables o imports remotos no declarados;
- identificadores de organización/usuario que intenten fijar contexto;
- permisos globales fuera del namespace;
- versiones de Node, Angular o MongoDB que ordenen al host instalar/upgradear;
- rutas de acceso a colecciones privadas de otros módulos;
- scripts de lifecycle que se ejecuten durante validación;
- configuración para desactivar guards, CSP, firma o auditoría.

El validador debe rechazar:
- tipos incorrectos, campos requeridos ausentes y propiedades críticas desconocidas;
- IDs, versiones, rangos o namespaces inválidos;
- duplicados en dependencias, permisos, rutas, colecciones, migraciones o assets;
- dependencias circulares o no resueltas;
- transporte frontend inconsistente;
- entrypoints o assets no presentes en el inventario;
- capacidades obligatorias desconocidas;
- incompatibilidad de edición/runtime/API;
- migraciones con ID/checksum duplicados o alterados;
- permisos que no pertenezcan al módulo;
- declaraciones de extensión no soportadas.

La validación de manifiesto es solo una fase. Después se valida el ZIP, el digest, la firma, la confianza, el grafo, las capacidades reales y la autorización del actor.

---

## 11. Ejemplo integral ilustrativo

El siguiente ejemplo es orientativo: no se considera un manifiesto instalable hasta que Package Intake contraste entrypoints/assets con el inventario real, se resuelvan capacidades/confianza y existan fixtures de conformidad.

```json
{
  "manifestVersion": 1,
  "moduleId": "com.example.inventory",
  "publisherId": "example-publisher",
  "version": "1.0.0",
  "displayName": "Inventory",
  "description": "Inventory management module.",
  "category": "operations",
  "license": { "id": "commercial", "textFile": "LICENSE.txt" },
  "compatibility": {
    "editions": ["lite", "cuore"],
    "runtime": { "min": "1.0.0", "maxExclusive": "2.0.0" },
    "api": { "min": "1.0.0", "maxExclusive": "2.0.0" },
    "requiredCapabilities": ["database.module-scope.v1", "audit.write.v1"],
    "optionalCapabilities": ["events.publish.v1"]
  },
  "dependencies": [],
  "permissions": [
    {
      "key": "inventory.items.read",
      "resource": "items",
      "action": "read",
      "label": "permissions.inventory.items.read",
      "sensitive": false,
      "defaultGrants": {
        "lite": { "owner": true, "admin": true, "member": true, "guest": false },
        "cuore": { "owner": true, "admin": true, "manager": true, "member": false }
      }
    }
  ],
  "backend": {
    "transport": "host-process",
    "entrypoint": "backend/index.mjs",
    "apiVersion": "1.0.0",
    "requiredCapabilities": ["database.module-scope.v1", "audit.write.v1"]
  },
  "frontend": {
    "transport": "native-federation",
    "remoteEntry": "frontend/remoteEntry.json",
    "remoteName": "inventoryRemote",
    "exposedModule": "./Component",
    "routes": [{ "path": "/inventory", "component": "inventory-home" }],
    "assets": ["frontend/remoteEntry.json", "frontend/main.js", "frontend/styles.css"]
  },
  "data": {
    "scope": "installation-organization",
    "collections": ["inventory_items", "inventory_locations"],
    "settingsSchema": {},
    "migrations": []
  },
  "lifecycle": {
    "activationPolicy": "manual",
    "hooks": {
      "install": "backend/lifecycle/install.mjs",
      "upgrade": "backend/lifecycle/upgrade.mjs",
      "deactivate": "backend/lifecycle/deactivate.mjs",
      "uninstall": "backend/lifecycle/uninstall.mjs"
    }
  },
  "extensions": [],
  "commercial": { "entitlementRequired": false },
  "resources": {
    "jobs": [],
    "events": [],
    "network": []
  }
}
```

---

## 12. Compatibilidad con el formato actual de Bee Cuore

La implementación observada en `src/core/plugin-package.ts` usa `BeeBusinessPluginManifest` con campos como `id`, `publisher`, `compatibility.minRuntimeVersion`, `backend.entrypoint`, `frontend.routes`, `collections`, `migrations` y `package.sha256/signature/storageKey`.

El registro nativo observado en `src/core/native-module-registry.ts` mantiene otro descriptor con dependencias, entitlements y permisos. Los manifiestos de plugin fuente, como `src/plugins/connected-devices/plugin.manifest.ts`, tienen todavía una forma distinta y más pequeña.

Lite no debe copiar estas tres formas como contratos paralelos. Se necesita un **adaptador de importación/migración** para las versiones existentes y un modelo normalizado único en runtime.

Diferencias deliberadas del contrato v1 propuesto:

- `moduleId` reemplaza la identidad genérica `id` en el manifiesto publicado.
- `publisherId` separa la identidad estable del nombre visible `publisher`.
- `manifestVersion` separa la versión del esquema de la versión del módulo.
- Roles/grants se declaran por edición para soportar Lite Owner/Admin/Member/Guest y el catálogo diferente de Cuore.
- Las capacidades versionadas reemplazan la exposición directa de claves de configuración del host.
- El envelope criptográfico separado evita autorreferencia y separa firma de editor y atestación de plataforma.
- Entitlements comerciales son opcionales y se resuelven mediante un adaptador, no con el modelo tenant de Cuore.
- La declaración frontend usa un único transporte explícito.

No se debe migrar ni descartar el formato existente hasta tener fixtures reales de todos los paquetes que Lite vaya a aceptar y pruebas de compatibilidad.

---

## 13. Decisiones cerradas para el contrato v1 y decisiones diferidas

Decisiones ratificadas para el contrato declarativo v1:

1. moduleId: minúsculas, segmentos separados por punto o guion, al menos dos segmentos; patrón ^[a-z0-9]+(?:[.-][a-z0-9]+)+$. publisherId es un slug estable en minúsculas con punto/guion opcional.
2. SemVer completa para releases. Los rangos de runtime/API usan min inclusivo y maxExclusive exclusivo. Dependencias admiten versión exacta, ^x.y.z, ~x.y.z o intervalo >=x.y.z <a.b.c.
3. Los IDs de capacidades son namespaced y versionados, terminados en .vN. El validador comprueba sintaxis; Capability Registry comprobará disponibilidad real.
4. Cada permiso debe estar namespaced bajo moduleId. Los grants por defecto son parciales, por edición y limitados a roles conocidos; no son autorización efectiva.
5. Backend v1: host-process únicamente. No es sandbox; el loader exigirá confianza local explícita antes de importar código.
6. Frontend v1: native-federation únicamente. Iframe queda fuera del contrato v1.
7. Extensiones padre/hijo no se admiten en v1; una declaración no vacía se rechaza.
8. Entitlement comercial se declara con commercial.entitlementRequired, pero no se concede ni evalúa en el validador. El runtime bloqueará activación si es requerido y no hay resolver efectivo.
9. Al menos uno de backend o frontend debe existir. Entrypoints/assets son rutas relativas seguras y se comprobarán contra el inventario real durante Package Intake.
10. Data scope solo admite tenant o platform. En Lite, tenant se resuelve al único Tenant de la instalación; Location es un sub-scope del contexto, nunca un selector aportado por el módulo.

Decisiones diferidas a Fase B:
- Perfil criptográfico, serialización canónica, domain separation, rotación y revocación de claves.
- Límites ZIP exactos, tamaños y ratios.
- Trust Store, certificación oficial y política de aceptación de publicadores.
- La baseline efectiva de runtime/API y el catálogo de capacidades se publicarán desde los registries del host; no se codifican como permisos ni como servicios privados dentro del manifiesto.

El validador actual cubre estructura y sintaxis. No verifica el paquete, la existencia de capacidades, la firma, la confianza, el entitlement ni el grafo de dependencias.

---

## 14. Evidencia de referencia

Repositorio: `alexandre-aparicio/bee-cuore`.

- Rama `feat/module-trust-certification`.
- `src/core/plugin-package.ts`, blob SHA `58f3b68afef3708c6b4848aa118d7f609242bd83`: tipos y validador del manifiesto de paquete ZIP.
- `src/plugins/plugin-manifest-registry.ts`, blob SHA `7f0f7861dbba4de9be33502bcf42181c1c7fc346`: catálogo/planes y metadatos de paquetes.
- `src/core/native-module-registry.ts`, blob SHA `a7782e1974a4b6039352ea046807a101492fc534`: descriptor y registro de módulos nativos.
- `src/core/native-module-lifecycle.ts`, blob SHA `16e88352b4693d7f29f6dddc48e6d3ac3a3c1c70`: disponibilidad/entitlement por tenant.
- `src/plugins/connected-devices/plugin.manifest.ts`, blob SHA `c119fddf88878ccb18b73b4502787b6010ff2e0f`: manifiesto de fuente de plugin, distinto del paquete publicado.
- Rama `feat/module-publishing-signing`, `docs/module-publishing-signing-architecture.md`, blob SHA `96109b8c39a46f015be038c120d170a31bbf0639`: publisher identity, firma de editor, atestación de plataforma y formato canónico propuesto.

**Límite:** se ha leído código y documentación de referencia. No se han ejecutado tests ni CI en esta tarea. Las decisiones de contrato v1 de la sección 13 quedan ratificadas; las decisiones criptográficas y los límites ZIP se cierran en Fase B.


## Estado de implementación — MOD-A1 (19-12-2026)

El contrato TypeScript equivalente y el validador están en src/module-runtime/contracts/module-manifest.contract.ts. El validador:
- aplica allowlists estrictas de campos;
- valida identidad, SemVer, compatibilidad, capacidades, dependencias, permisos, transportes, rutas, assets, datos y migraciones;
- falla cerrado ante extensiones no soportadas y campos desconocidos;
- no importa ni ejecuta entrypoints;
- devuelve una copia defensiva congelada cuando la declaración es válida.

No se considera todavía integrado: Package Intake, Module Registry, Capability Registry, fixtures y lifecycle siguen pendientes. No se han ejecutado build/typecheck/tests.
