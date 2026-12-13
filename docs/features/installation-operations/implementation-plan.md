# Feature: instalación y operación de Bee Cuore Lite

## Estado

- **Rama:** `feat/installation-operations`
- **Referencia:** Bee Cuore `agente-dos`
- **Tipo:** operación del producto completo.
- **Estado:** auditoría documental y especificación; no implementado ni verificado en Lite.
- **Dependencias:** stack tecnológico, identidad/bootstrap, Tenant, motor de módulos y almacenamiento persistente.

## Objetivo

Definir un ciclo de operación reproducible y recuperable para una instalación Lite: instalación inicial, configuración, actualización del core, backup, restore, diagnóstico y reinicialización segura.

## Especificación

- [Arquitectura de instalación y operación](installation-operations-architecture.md)

## Límites para evitar duplicaciones

Esta feature no vuelve a especificar:
- credenciales, cuenta inicial Owner, login, sesiones o MFA (identidad y cuentas);
- creación del Tenant, organización y membership (modelo organizativo);
- instalación, actualización, migraciones y recuperación de módulos (motor de módulos);
- firma, confianza, certificación y entitlements de paquetes (ecosistema de módulos).

El foco es el ciclo de vida de la aplicación completa y de sus datos persistentes.

## Plan de trabajo

### Fase 1. Auditoría del despliegue de referencia

1. Revisar Dockerfiles, Compose, variables de entorno y volúmenes.
2. Revisar scripts de instalación limpia y actualización.
3. Revisar healthchecks, endpoint de salud y arranque del backend.
4. Revisar procedimientos de backup/restore y qué almacenes incluyen.
5. Separar comandos demostrados en código de recomendaciones documentales.
6. Registrar brechas sin asumir que scripts se han ejecutado.

**Criterio de salida:** inventario con archivos/SHA, flujo actual, datos persistentes y riesgos.

### Fase 2. Contrato de instalación Lite

1. [x] Evaluar Docker Compose single-host como perfil inicial, frente a instalación nativa y orquestación multi-host.
2. [x] Documentar Compose single-host como propuesta recomendada, sin ratificarla todavía.
3. [x] Definir la ruta arquitectónica de evolución desde una instalación inicial pequeña hacia despliegues cloud escalables.
4. [x] Establecer requisitos de portabilidad: backend sin estado local obligatorio, almacenamiento desacoplado, coordinación de workers/migraciones, configuración externa y readiness.
5. [x] Auditar Files de Bee Cuore y documentar el contrato de servicio y la separación propuesta entre dominio, metadatos y adaptador binario.\n6. [ ] Definir e implementar ports/adaptadores concretos y pruebas de contrato cuando se autorice implementación.
6. [ ] Confirmar perfil soportado tras auditar el VPS y la baseline tecnológica Lite.
7. [ ] Definir requisitos mínimos medidos del host y configuración previa.
8. [ ] Definir secuencia de servicios y readiness.
9. [ ] Coordinar bootstrap con identidad y Tenant sin duplicar su lógica.
10. [ ] Definir idempotencia, reintentos y comportamiento ante fallos parciales.

**Criterio de salida:** instalación limpia reproducible y segura, con ownership claro entre instalador y bootstrap.

### Fase 2A. Estado compartido y ejecución multi-instancia

1. [x] Auditar persistencia de sesiones, refresh token, rotación y revocación en Bee Cuore.
2. [x] Identificar estado realtime local: tickets, suscriptores SSE, cuotas y bus de eventos.
3. [x] Auditar jobs durables, claims, leases, heartbeat, reintentos y recuperación de workers.
4. [x] Separar los contratos de runtime de módulos (`jobs.schedule.v1`) de la infraestructura operativa del core.
5. [x] Documentar requisitos de sesión compartida, caché no autoritativa, pub/sub y jobs distribuidos.
6. [ ] Definir el almacén compartido de sesiones según la baseline de identidad y datos Lite.
7. [ ] Definir mecanismo compartido de tickets, pub/sub y límites globales cuando las features realtime lo requieran.
8. [ ] Cerrar el contrato de jobs del core y su relación con la capacidad de módulos, sin duplicar interfaces.
9. [ ] Decidir si hace falta broker externo o si el almacén de datos soporta inicialmente el volumen.
10. [ ] Definir semántica de scheduler y recuperación de ejecuciones periódicas cuando existan casos de uso.
11. [ ] Implementar y probar con dos o más réplicas, concurrencia, pérdida de lease, caída de worker y desconexión realtime cuando se autorice la fase de implementación.

**Criterio de salida:** las sesiones, los trabajos y los eventos declarados como compartidos mantienen su semántica con varias réplicas; la caché puede perderse sin pérdida de datos ni alteración de autorización.

### Fase 3. Persistencia y backup

1. [x] Inventariar base de datos, archivos, paquetes, configuración y secretos necesarios.
2. [x] Definir la unidad de recuperación y el manifiesto que vincula todos los componentes.
3. [x] Especificar coordinador, lease y barrera de escritura para obtener un punto consistente.
4. [x] Definir captura coordinada, checksums, cifrado y estados completed/incomplete.
5. [x] Especificar verificación, custodia de secretos y recuperación fuera del host.
6. [x] Definir restauración aislada y validaciones cruzadas entre metadatos y almacenes.
7. [x] Comparar mongodump/oplog, snapshots de filesystem, copia fría y servicios gestionados con sus condiciones.
8. [x] Documentar como candidato v1 una copia fría coordinada durante mantenimiento, sin fijarla como decisión hasta medirla.
9. [ ] Confirmar perfil de despliegue, herramienta concreta y duración de parada aceptable.
10. [ ] Elegir destino remoto, formato de cifrado, política de claves y retención.
11. [ ] Definir estrategia full/incremental, frecuencia, alertas y restore drills.

**Criterio de salida:** backup verificable de un punto consistente que reconstruye todos los almacenes y secretos necesarios, demostrado mediante restore drill.

### Fase 4. Restore y recuperación

1. [x] Definir restauración aislada desde un manifiesto de backup completo.
2. [x] Definir orden de restauración y verificación cruzada de base de datos, archivos y paquetes.
3. [x] Definir tratamiento de secretos y claves necesarias para descifrar.
4. [ ] Diseñar y ejecutar restore drill aislado con artefactos reales y medir tiempos.
5. [ ] Definir runbook de recuperación de producción y conservación de evidencia.
6. [ ] Acordar RPO/RTO por perfil.
7. [ ] Definir invalidación de sesiones/secretos potencialmente comprometidos tras restaurar.

**Criterio de salida:** prueba de restauración reproducible, sin sobrescribir producción, con integridad funcional demostrada.

### Fase 5. Actualización del core

1. [x] Definir principios de actualización no destructiva y separación de rollback de binarios/datos.
2. [x] Especificar coordinador global de migraciones del core y su estado persistente.
3. [x] Especificar preflight, backup previo por riesgo, activación, validación y recuperación ante fallos.
4. [x] Definir manifiesto de release, compatibilidad, promoción de artefactos y protección frente a concurrencia.
5. [ ] Elegir registro de artefactos, mecanismo de firma y canal de distribución.
6. [ ] Implementar y probar el flujo completo en Lite cuando se autorice la fase de implementación.

**Criterio de salida:** actualización probada entre versiones soportadas sin pérdida de persistencia.

### Fase 5A. Contrato de migraciones globales del core

1. Definir catálogo inmutable de migraciones con ID, checksum, dependencias y versiones de esquema.
2. Definir registro persistente global independiente de las migraciones de módulos.
3. Definir lease exclusivo, heartbeat, expiración y recuperación de ejecutores caídos.
4. Definir modos transaccional y por lotes con checkpoints reanudables.
5. Definir preflight, verificación posterior y bloqueo de readiness ante estados inseguros.
6. Definir estrategias retry-safe, compensating, restore-required e irreversible.
7. Definir compatibilidad de esquema por release y condiciones de rollback de binario.
8. Elegir la interfaz de mantenimiento (CLI o proceso dedicado) según el perfil de despliegue.

**Criterio de salida:** contrato de migraciones del core completo, sin duplicar el runner de migraciones de módulos, y con comportamiento definido para concurrencia, fallo y recuperación.

### Fase 5B. Contrato de publicación y actualización del core

1. Definir formato/versionado de release y manifiesto inmutable.
2. Vincular commit, schema version, migraciones, runtime y digests de imágenes.
3. Definir CI bloqueante, provenance, firma y publicación de artefactos.
4. Definir canales y política de promoción sin reconstrucción.
5. Diseñar preflight, backup requerido, activación y smoke checks.
6. Definir exclusión mutua y protección contra actualizaciones concurrentes.
7. Definir matriz de recuperación para fallos antes/durante/después de migraciones.
8. Definir política de compatibilidad y saltos de versión soportados.

**Criterio de salida:** una release verificable y un procedimiento de actualización/recuperación que preserve datos y separe CI de validación operativa.

### Fase 6. Diagnóstico y cierre

1. Definir liveness/readiness y estado de dependencias.
2. Definir logs, correlación, rotación y alertas.
3. Ejecutar pruebas de instalación, actualización, backup y restore.
4. Ejecutar CI y registrar SHA y resultados.
5. Revisar documentación de operador y recuperación.

**Criterio de salida:** procedimientos reproducibles y verificados, CI verde y runbooks probados.

### Auditoría técnica adicional (cerrada documentalmente)

- [x] Confirmar que los archivos de usuario viven en filesystem y que MongoDB solo conserva metadatos/referencias.\n- [x] Auditar el servicio Files, sus consumidores y sus límites de portabilidad; documentar el port de almacenamiento binario propuesto para Lite.\n- [ ] Implementar adaptador de filesystem y pruebas contractuales comunes antes de añadir proveedores cloud.
- [x] Confirmar que los paquetes instalados tienen filesystem y registro/versiones en MongoDB.
- [x] Inventariar las claves de cifrado/firma observadas y su impacto en recuperación.
- [x] Distinguir migraciones de módulos del mecanismo de migración global del core.
- [x] Especificar el registro, descriptor, coordinador, exclusión mutua y estrategias de recuperación de migraciones del core.
- [ ] Elegir la interfaz operativa y cerrar compatibilidad de releases para el ejecutor.
- [ ] Definir política de continuidad/rotación de claves y recuperación de secretos.
- [x] Especificar snapshot/ventana consistente y barrera de escritura para backup coordinado de MongoDB + archivos + paquetes.
- [ ] Elegir e implementar el mecanismo de snapshot/backup concreto y verificarlo con restore drill.

## Riesgos principales

- Respaldar solo MongoDB y omitir archivos, paquetes o claves.
- Perder claves de cifrado y volver irrecuperables datos que sí están en el backup.
- Ejecutar una instalación limpia cuando se pretendía actualizar.
- Hacer rollback de imagen después de una migración incompatible sin restaurar datos.
- Combinar backup de base de datos y archivos de momentos distintos.
- Ejecutar bootstrap de Owner desde el instalador duplicando responsabilidades de identidad.
- Exponer healthchecks, logs o diagnósticos con secretos.
- Declarar recuperación operativa sin haber realizado un restore drill.

## Regla de trabajo

Esta rama contiene exclusivamente la especificación y el plan de operación del producto completo. No modifica código funcional, no crea scripts destructivos, no despliega ni sincroniza otras ramas. La implementación requiere autorización y criterios de aceptación cerrados.
