# Estado tecnológico actual de Bee Cuore

## Estado del documento

- **Ámbito:** inventario tecnológico y reglas de compatibilidad para Bee Cuore Lite.
- **Rama:** `main`.
- **Estado:** documentación del estado observado y criterios para evitar incompatibilidades; no establece actualizaciones.
- **Referencia auditada:** `alexandre-aparicio/bee-cuore`, rama `agente-dos`.
- **Fecha de revisión:** 2026-12-13.

Este documento recoge configuraciones y versiones observadas en los archivos de Bee Cuore `agente-dos`. No se debe actualizar ninguna dependencia, imagen o servicio hasta comprobar su compatibilidad con los módulos y con el VPS.

Las versiones declaradas en el repositorio no demuestran por sí solas qué versiones están instaladas o ejecutándose en producción. La auditoría del VPS sigue pendiente.

## 1. Versiones observadas

| Tecnología | Configuración observada | Archivo / ámbito |
|---|---|---|
| MongoDB | Imagen Docker `mongo:9.0.4` | `docker-compose.yml` |
| Node.js backend | Imagen `node:22-alpine` en build y producción | `Dockerfile` |
| Node.js frontend build | Imagen `node:22.22.3-bookworm-slim` | `apps/web/Dockerfile` |
| Nginx frontend | `nginxinc/nginx-unprivileged:alpine` | `apps/web/Dockerfile` |
| Angular framework | `22.2.7` | `apps/web/package.json` |
| Angular CLI | `22.2.7` | `apps/web/package.json` |
| Angular CDK | `22.2.7` | `apps/web/package.json` |
| Angular Architects Native Federation | `22.2.5` | `apps/web/package.json` |
| TypeScript frontend | `6.0.3` | `apps/web/package.json` |
| RxJS | `7.8.2` | `apps/web/package.json` |
| Tailwind CSS | `4.3.5` | `apps/web/package.json` |
| Fastify | Declarado `^5.2.1`; lockfile resuelve `5.12.8` | `package.json`, `package-lock.json` |
| MongoDB Node.js Driver | Declarado `^7.9.1`; lockfile resuelve `7.9.1` | `package.json`, `package-lock.json` |
| TypeScript backend | Declarado `^5.8.2`; lockfile resuelve `5.9.3` | `package.json`, `package-lock.json` |
| `@types/node` | Declarado `^22.13.4` | `package.json` |
| Formato de lockfile npm | `lockfileVersion: 3` en ambos lockfiles | `package-lock.json`, `apps/web/package-lock.json` |

Las versiones exactas resueltas se han consultado en los lockfiles versionados. Los rangos con prefijo `^` se muestran como están declarados en los manifiestos. No se ha identificado una versión exacta de npm en los archivos revisados.

## 2. Contenedores y composición

La configuración auditada define tres servicios principales:

| Servicio | Construcción / imagen | Función |
|---|---|---|
| `mongodb` | `mongo:9.0.4` | Base de datos con volumen persistente y healthcheck. |
| `bee-core` | Dockerfile raíz | API Node.js/Fastify; puerto interno 3000; volúmenes para ficheros y paquetes de plugins. |
| `web` | Dockerfile de `apps/web` | Aplicación Angular compilada y servida mediante Nginx no privilegiado; puerto interno 8080. |

El Compose base publica el frontend mediante `BEE_WEB_PORT` (por defecto 8080). En `docker-compose.prod.yml` se configura por defecto el puerto host 3011 hacia el 8080 del contenedor web. En producción, la API no publica directamente su puerto al host y queda accesible dentro de la red de Compose.

Los nombres de contenedor configurados son `bee-core-mongodb`, `bee-core` y `bee-core-web`. Los volúmenes declarados son `bee_core_mongodb_data`, `bee_core_files` y `bee_core_plugins`.

## 3. Imágenes de compilación y ejecución

Bee Cuore utiliza imágenes distintas según la función:

- Backend: `node:22-alpine` para compilar y ejecutar.
- Frontend: `node:22.22.3-bookworm-slim` para compilar Angular.
- Frontend en producción: `nginxinc/nginx-unprivileged:alpine` para servir los archivos generados.

Esta separación es habitual en aplicaciones Docker. El contenedor Node del frontend se utiliza durante la compilación; no permanece ejecutando Angular en producción. Nginx sirve los archivos estáticos resultantes. Por tanto, que la etapa de compilación utilice Debian y el servidor final Alpine no provoca por sí mismo diferencias de ejecución en el navegador.

La etiqueta `node:22-alpine` no fija un parche concreto ni una versión exacta de Alpine. La imagen Nginx también utiliza una etiqueta `alpine` no fijada a un parche. No se debe asumir que sus contenidos permanecen idénticos entre descargas.

## 4. Compatibilidad entre plataforma y módulos

La prioridad para Bee Cuore Lite es que los módulos instalables no introduzcan discordancias con la plataforma. La compatibilidad se debe garantizar mediante contratos y procesos de compilación, no obligando a que todos los contenedores usen la misma distribución Linux.

### 4.1 Módulos frontend y Native Federation

Los módulos frontend que se integran como remotos deben:

- Compilarse con la misma línea compatible de Angular y Native Federation que utiliza la plataforma.
- Respetar las versiones y configuración de dependencias compartidas definidas por la plataforma.
- No empaquetar copias incompatibles de Angular, Angular CDK o librerías que la plataforma espera compartir.
- Declarar y validar explícitamente las dependencias compartidas, sus versiones y sus reglas de singleton cuando corresponda.
- Probarse contra la versión de shell/host con la que se van a instalar y ejecutar.

En el estado auditado, el frontend principal utiliza Angular `22.2.7`, CDK `22.2.7` y Native Federation `22.2.5`. Estos valores son la referencia observada, no una invitación a actualizar.


### 4.1.1 Configuración de federación observada en Bee Cuore

La revisión de `agente-dos` confirma los siguientes mecanismos en el código actual:

- El host declara el nombre de federación `bee-core-host` en `apps/web/federation.config.mjs`.
- El host comparte dependencias mediante `shareAll`, con `singleton: true`, `strictVersion: true` y `requiredVersion: "auto"`. Para los paquetes Angular principales aplica además `includeSecondaries: { keepAll: true }`.
- Los remotos revisados (Connected Devices, Time Tracking y Company Cloud Storage) resuelven el adaptador Native Federation desde el paquete del host, en lugar de declarar una instalación independiente del adaptador en cada paquete remoto.
- Los remotos revisados exponen un componente Angular mediante `./Component` y filtran Angular CDK de las dependencias compartidas cuando el módulo no lo utiliza.
- Los remotos revisados omiten entradas de RxJS como `rxjs/ajax`, `rxjs/fetch`, `rxjs/testing` y `rxjs/webSocket`, y utilizan las opciones de compilación de Native Federation definidas en sus configuraciones.
- Los manifiestos frontend de esos remotos son deliberadamente mínimos; la dependencia efectiva del adaptador y de las versiones compartidas se obtiene del host durante la compilación.

**Regla de compatibilidad para Lite:** no basta con comparar el número de versión Angular declarado por un módulo. El proceso de publicación/instalación deberá comprobar el contrato de federación completo: versión compatible del adaptador, dependencias singleton compartidas, paquetes secundarios, dependencias excluidas, componente expuesto y resultado de carga real contra el host de destino. Las dependencias compartidas deben proceder de una única baseline controlada por la plataforma.

**Inconsistencia documental detectada en Bee Cuore:** `docs/architecture/adr-native-angular-plugin-federation.md` todavía describe Angular 19.2.15 y Native Federation 19.x, mientras que los manifiestos actuales revisados declaran Angular 22.2.7 y Native Federation 22.2.5. El ADR también se identifica como prototipo. Por tanto, ese ADR histórico no se debe utilizar como fuente de versiones actuales ni como prueba de que todos sus criterios de aceptación estén verificados. Queda pendiente reconciliarlo con el código y con el estado real de CI antes de trasladar cualquier conclusión de madurez a Lite.


### 4.1.2 Compilación y empaquetado de módulos frontend

La auditoría de los scripts de `agente-dos` muestra que la compilación de los remotos utiliza las dependencias instaladas en `apps/web/node_modules`:

- Cada script de construcción de remoto comprueba que existen las dependencias del host.
- Si el remoto no tiene un directorio `node_modules`, crea temporalmente un enlace al `apps/web/node_modules` del host y lo retira al terminar si fue creado por el propio script.
- Si ya existe un enlace hacia otra ubicación, la compilación se detiene para evitar utilizar dependencias distintas accidentalmente.
- El script raíz `build:plugin-packages` compila el backend y los remotos configurados antes de construir los ZIP.

El empaquetador `scripts/build-plugin-packages.mjs` construye los ZIP, recoge los artefactos frontend de Native Federation, genera el manifiesto `bee-plugin.json`, calcula el digest del contenido y firma el paquete. Comprueba que las claves pública y privada corresponden y que los metadatos del manifiesto del módulo coinciden con la definición del empaquetador. También elimina ZIP de versiones anteriores de los identificadores que gestiona para evitar que quede un artefacto obsoleto junto al actual.

**Riesgo de mantenimiento identificado:** las versiones de los paquetes se encuentran declaradas explícitamente en la lista `PACKAGES` del empaquetador, mientras que los metadatos también existen en los manifiestos propios de cada módulo. El proceso detecta diferencias entre ambos, pero mantener dos fuentes editables de versión sigue exigiendo actualizar ambas coordinadamente. Para Lite, el diseño deberá definir una única fuente de verdad para la versión del módulo y derivar de ella el nombre del ZIP, el manifiesto y los metadatos de publicación.

**Regla de instalación para Lite:** un ZIP válido criptográficamente no demuestra por sí solo compatibilidad con el runtime. Antes de activar el paquete se deben validar versión de plataforma, runtime backend, contrato de federación frontend, dependencias de módulos, servicios requeridos, migraciones y permisos. La instalación debe rechazar incompatibilidades sin modificar versiones globales ni activar parcialmente el módulo.

### 4.2 Módulos backend

Los módulos backend que se cargan dentro del proceso de Bee Cuore deben respetar el runtime Node.js y los contratos de la API/plataforma:

- Utilizar las APIs y dependencias backend compatibles con el runtime Node.js de la plataforma.
- Evitar instalar versiones privadas incompatibles de dependencias que deban compartirse con el core.
- Declarar las dependencias propias y sus rangos de compatibilidad.
- Si incorporan dependencias nativas o binarios, compilarlos para la arquitectura, sistema base y ABI de Node.js del entorno de ejecución.
- Validar instalación, arranque, actualización y desinstalación en un entorno equivalente al de producción.

Un módulo no debe asumir que puede ejecutarse con cualquier versión de Node.js solo porque haya podido compilarse en otro equipo.

### 4.3 Paquetes, manifiestos y validación

El formato de paquete instalable deberá declarar, cuando corresponda, compatibilidad mínima/máxima con la versión de Bee Cuore, runtime Node.js, Angular/Native Federation y APIs de módulos. El instalador deberá validar estos requisitos antes de activar un módulo y comunicar incompatibilidades de forma explícita.

No se debe permitir que un módulo actualice por su cuenta dependencias globales del core ni que cambie las versiones del runtime compartido.

## 5. Criterio de referencia para Bee Cuore Lite

1. Mantener como referencia inicial el stack y las versiones observadas en Bee Cuore.
2. No actualizar Lite de forma independiente respecto a Bee Cuore en dependencias compartidas o contratos de módulos.
3. No cambiar las imágenes de compilación o ejecución por uniformidad estética.
4. Mantener lockfiles y utilizar instalaciones reproducibles, como `npm ci`.
5. Todo cambio de versión debe probarse con el core y con los módulos oficiales/remotos afectados.
6. Registrar por separado versiones declaradas, versiones resueltas en lockfiles e imágenes realmente desplegadas.
7. No permitir que la instalación de un módulo modifique el runtime, las dependencias globales o la configuración base del servidor.
8. Antes de publicar un módulo, ejecutar pruebas de compatibilidad e instalación en un entorno equivalente al VPS de destino.

## 6. Auditoría del VPS pendiente

Antes de plantear cambios hay que comprobar en el servidor:

- Distribución y versión del sistema operativo host y kernel.
- Arquitectura de CPU y arquitecturas soportadas por las imágenes Docker.
- Versiones de Docker Engine y Docker Compose.
- Memoria RAM, CPU, espacio libre y almacenamiento disponible para MongoDB.
- Imágenes, digests y versiones reales de los contenedores desplegados.
- Configuración de volúmenes, redes, puertos y variables de entorno.
- Backups disponibles y procedimiento probado de restauración.
- Compatibilidad del stack y de los módulos instalados con el hardware y sistema operativo.

Hasta completar esta auditoría, no se propone subir Node.js, MongoDB, Angular ni ninguna otra dependencia. Tampoco se declara que las versiones configuradas en el repositorio sean las que están actualmente ejecutándose en el VPS.

## 7. Fuentes de la auditoría

Repositorio Bee Cuore, rama `agente-dos`:

https://github.com/alexandre-aparicio/bee-cuore/tree/agente-dos

Archivos revisados:

- `package.json` y `package-lock.json`.
- `apps/web/package.json` y `apps/web/package-lock.json`.
- `Dockerfile` y `apps/web/Dockerfile`.
- `docker-compose.yml`, `docker-compose.prod.yml` y `docker-compose.ci.yml`.
- Manifiestos frontend de Connected Devices, Time Tracking y Company Cloud Storage.
