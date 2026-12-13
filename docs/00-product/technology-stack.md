# Estado tecnológico actual de Bee Cuore

## Estado del documento

- **Ámbito:** inventario tecnológico de referencia para Bee Cuore Lite.
- **Rama:** `main`.
- **Estado:** inventario documental; no establece versiones objetivo ni autoriza actualizaciones.
- **Referencia auditada:** `alexandre-aparicio/bee-cuore`, rama `agente-dos`.
- **Fecha de revisión:** 2026-12-13.

Este documento recoge únicamente las versiones y configuraciones observadas en los archivos auditados de Bee Cuore `agente-dos`. Bee Cuore Lite deberá tomar este inventario como referencia inicial, pero no se deben actualizar dependencias, imágenes ni servicios hasta comprobar la compatibilidad con el VPS y con el entorno real de despliegue.

**Importante:** las versiones declaradas en archivos de configuración no demuestran por sí solas qué versiones están instaladas o ejecutándose en producción. Para certificar el entorno desplegado será necesario inspeccionar el VPS y los contenedores en ejecución.

## 1. Versiones observadas

| Tecnología | Configuración observada en Bee Cuore `agente-dos` | Archivo / ámbito |
|---|---|---|
| MongoDB | Imagen Docker `mongo:9.0.4` | `docker-compose.yml` |
| Node.js | Imagen `node:22-alpine` en build y producción | `Dockerfile` |
| Angular framework | `22.2.7` | `apps/web/package.json` |
| Angular CLI | `22.2.7` | `apps/web/package.json` |
| Angular CDK | `22.2.7` | `apps/web/package.json` |
| Angular Architects Native Federation | `22.2.5` | `apps/web/package.json` |
| TypeScript frontend | `6.0.3` | `apps/web/package.json` |
| Tailwind CSS | `4.3.5` | `apps/web/package.json` |
| Fastify | `^5.2.1` | `package.json` |
| MongoDB Node.js Driver | `^7.9.1` | `package.json` |
| TypeScript backend | `^5.8.2` | `package.json` |
| `@types/node` | `^22.13.4` | `package.json` |

Los rangos con el prefijo `^` se muestran tal como están declarados en el manifiesto; no representan necesariamente la versión exacta resuelta en el lockfile o instalada.

## 2. Criterio de referencia para Bee Cuore Lite

1. Mantener como referencia inicial las versiones que utiliza Bee Cuore, sin introducir actualizaciones independientes en Lite.
2. No sustituir etiquetas de imágenes ni rangos de dependencias por versiones más recientes sin una evaluación técnica previa.
3. No asumir que una versión disponible o marcada como LTS es adecuada para el VPS actual.
4. Mantener los lockfiles y utilizar instalaciones reproducibles, como `npm ci` cuando corresponda.
5. Cualquier cambio de versión debe revisarse en conjunto para backend, frontend, módulos remotos, drivers y herramientas de build.
6. Registrar por separado las versiones declaradas en el repositorio y las versiones realmente desplegadas.

## 3. Compatibilidad con el VPS: pendiente de auditoría

Antes de plantear cualquier actualización o cambio de stack hay que conocer las limitaciones reales del servidor. Como mínimo, auditar:

- Distribución y versión del sistema operativo del host.
- Versión del kernel.
- Arquitectura de CPU y arquitecturas soportadas por las imágenes Docker.
- Versión de Docker Engine y Docker Compose.
- Memoria RAM, CPU, espacio disponible y almacenamiento de MongoDB.
- Imágenes y versiones de los contenedores actualmente desplegados.
- Configuración de volúmenes, redes, puertos y variables de entorno.
- Backups disponibles y procedimiento probado de restauración.
- Compatibilidad de las versiones actuales con el hardware y el sistema operativo.

Hasta completar esta auditoría, **no se propone subir Node.js, MongoDB, Angular ni ninguna otra dependencia**. Tampoco se declara que las versiones configuradas en el repositorio estén ya desplegadas en el VPS.

## 4. Alcance de la siguiente revisión documental

Cuando se audite la configuración correspondiente, se añadirán al inventario las versiones reales de:

- Docker Engine y Docker Compose.
- npm y lockfile utilizado.
- RxJS y demás dependencias principales de Angular.
- Librerías backend y herramientas de compilación.
- Sistema operativo y arquitecturas soportadas.
- CI/CD, estrategia de backups y procedimiento de actualización.

Cada dato deberá proceder de un archivo o de una comprobación identificable. Lo que no se haya auditado quedará expresamente marcado como pendiente, sin completar huecos mediante suposiciones.

## 5. Fuentes de la auditoría

- Repositorio Bee Cuore, rama `agente-dos`: https://github.com/alexandre-aparicio/bee-cuore/tree/agente-dos
- Archivos revisados: `package.json`, `apps/web/package.json`, `Dockerfile` y `docker-compose.yml`.
