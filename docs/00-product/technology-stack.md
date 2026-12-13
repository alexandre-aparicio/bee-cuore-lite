# Estándar tecnológico de Bee Cuore Lite

## Estado

- **Ámbito:** decisión tecnológica global.
- **Rama:** `main`.
- **Estado:** propuesta de baseline para validar antes de implementar.
- **Referencia técnica:** `alexandre-aparicio/bee-cuore`, rama `agente-dos`.
- **Fecha de revisión:** 2026-12-13.

Este documento establece la base tecnológica común que debe utilizar Bee Cuore Lite y que debe mantenerse alineada con Bee Cuore. Las versiones aquí indicadas son una propuesta de baseline, no una afirmación de que Lite ya esté implementado ni de que el cambio de runtime haya sido probado en Bee Cuore.

## 1. Principio de paridad tecnológica

Bee Cuore y Bee Cuore Lite deben compartir, siempre que sea técnicamente viable:

- la misma generación principal de Node.js;
- la misma versión principal de MongoDB;
- la misma versión principal de Angular;
- las mismas versiones de TypeScript y herramientas de compilación cuando compartan código;
- los mismos contratos de drivers, APIs y módulos.

No se mantendrán dos stacks por comodidad ni se actualizará Lite de forma aislada. Una actualización tecnológica debe evaluarse para ambas ediciones y documentar cualquier excepción justificada.

La paridad de stack no significa que todas las dependencias tengan que ser idénticas: los paquetes exclusivos de una edición pueden diferir, pero no deben romper los contratos compartidos.

## 2. Baseline propuesto a 13 de diciembre de 2026

| Tecnología | Versión objetivo | Política |
|---|---:|---|
| MongoDB Community Server | 9.0.9 | Último parche publicado de la serie estable 9.0 consultado en la fecha de revisión. |
| Node.js | 26.15.0 LTS | Línea Active LTS; no utilizar versiones Current, Alpha ni EOL en producción. |
| Angular | 22.2.7 | Versión que ya aparece fijada en el frontend de Bee Cuore `agente-dos`. |
| TypeScript | 6.0.3 | Versión fijada en el frontend de Bee Cuore `agente-dos`; validar compatibilidad con Angular CLI/build. |
| MongoDB Node.js Driver | 7.9.1 o parche compatible posterior | Bee Cuore declara actualmente `^7.9.1`; Lite debe usar una versión compatible y bloqueada por lockfile. |

### Criterio de selección

- MongoDB 9.0.9 es el parche más reciente de la serie estable 9.0 identificado en las notas oficiales a la fecha de revisión. Bee Cuore `agente-dos` utiliza actualmente la imagen `mongo:9.0.4`; por tanto, el objetivo es actualizar el baseline común al último parche validado, no copiar el parche antiguo.
- Node.js 26.15.0 pertenece a la línea 26 Active LTS. Bee Cuore todavía construye y ejecuta el backend con `node:22-alpine`; debe evaluarse y validarse su migración a Node 26 antes de declarar paridad efectiva.
- Angular 22.2.7 y TypeScript 6.0.3 están fijados actualmente en `apps/web/package.json` de Bee Cuore `agente-dos`. Lite debe partir de esa misma línea y conservar la compatibilidad del conjunto Angular/CLI/build.
- Los números exactos de parche se revisarán antes de cada release. Las actualizaciones de seguridad dentro de una línea aprobada deben incorporarse mediante PR y pruebas.

## 3. Evidencia observada en Bee Cuore `agente-dos`

Auditoría de los archivos de la rama `agente-dos`:

### Backend

En `package.json`:
- Fastify `^5.2.1`.
- Driver MongoDB `^7.9.1`.
- TypeScript `^5.8.2`.
- `@types/node` `^22.13.4`.

En `Dockerfile`:
- Etapas de build y producción basadas en `node:22-alpine).

### Frontend

En `apps/web/package.json`:
- Angular framework y CLI `22.2.7`.
- Angular CDK `22.2.7`.
- Angular Architects Native Federation `22.2.5`.
- TypeScript `6.0.3).
- Tailwind CSS `4.3.5`.

### Base de datos

En `docker-compose.yml`:
- Imagen actual `mongo:9.0.4).

Esta evidencia describe el estado de los archivos auditados en Bee Cuore `agente-dos`; no certifica qué versiones están desplegadas en producción.

## 4. Política de versiones y dependencias

1. **Versiones fijadas:** las imágenes de producción y las dependencias directas deben fijar una versión reproducible. Evitar etiquetas `latest`.
2. **Lockfiles obligatorios:** mantener el lockfile correspondiente y utilizar instalaciones reproducibles (`npm ci` cuando se use npm).
3. **Parcheo:** actualizar parches de seguridad de las líneas aprobadas con prioridad.
4. **Cambios de major:** requieren revisión de compatibilidad, notas de migración, pruebas completas y actualización coordinada de Bee Cuore y Lite.
5. **LTS para Node.js:** producción y CI utilizarán una línea LTS soportada. No se utilizarán Current, Alpha ni versiones EOL como baseline de producción.
6. **Angular:** utilizar una versión soportada oficialmente. La actualización de major requiere revisar Angular, CLI, build system, CDK, Native Federation, TypeScript y RxJS como conjunto.
7. **MongoDB:** utilizar una versión estable soportada para despliegue autogestionado. Antes de actualizar, verificar disponibilidad de Community Server, compatibilidad del driver, FCV, índices, backup y ruta de downgrade/rollback.
8. **Imágenes de contenedor:** fijar la versión exacta y, para releases reproducibles, valorar fijar también el digest. No depender de una etiqueta flotante.
9. **Compatibilidad de módulos:** los módulos y paquetes remotos deben construirse y probarse contra el baseline común documentado.

## 5. Matriz de validación antes de adoptar el baseline

El baseline propuesto no se considerará aprobado para producción hasta completar:

- Build backend con Node.js 26 LTS.
- Tests backend e integración con MongoDB 9.0.9.
- Build Angular de producción con Angular 22.2.7 y TypeScript 6.0.3.
- Pruebas de Native Federation y de todos los remotos/plugins.
- Pruebas de instalación limpia, actualización y restauración de backup.
- Ejecución de CI en Bee Cuore y Lite con las versiones objetivo.
- Revisión de compatibilidad de dependencias nativas, imágenes Alpine y arquitecturas soportadas.
- Registro de los SHAs y resultados de CI que acrediten la validación.

Hasta completar esa matriz, el estado será **baseline propuesto, pendiente de validación**.

## 6. Alcance tecnológico que debe documentarse después

Este estándar inicial cubre MongoDB, Node.js, Angular y TypeScript. La documentación global deberá ampliarse con:

- sistema operativo y arquitecturas soportadas;
- Docker Engine y Docker Compose;
- npm y estrategia de lockfiles;
- Fastify y librerías backend;
- RxJS, Angular CDK y Native Federation;
- Tailwind CSS y pipeline de estilos;
- estrategia de CI/CD y análisis de dependencias;
- backups, restauración y política de actualizaciones.

## 7. Fuentes oficiales consultadas

- MongoDB 9.0 release notes: https://www.mongodb.com/docs/manual/release-notes/9.0/
- MongoDB release notes y estado de versiones: https://www.mongodb.com/docs/manual/release-notes/
- Node.js releases: https://nodejs.org/en/about/previous-releases/
- Node.js release schedule: https://github.com/nodejs/Release
- Angular releases y soporte: https://angular.dev/reference/releases
- Repositorio Bee Cuore, rama `agente-dos`: https://github.com/alexandre-aparicio/bee-cuore/tree/agente-dos
