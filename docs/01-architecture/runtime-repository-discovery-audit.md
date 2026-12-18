> **Resultado supersedido (2026-12-18):** la hipótesis de que Lite necesitaba localizar o integrar un runtime compartido desde Cuore es obsoleta. El repositorio `bee-cuore-lite`, rama `main`, contiene su runtime y authorities independientes. Cuore y Lite no comparten paquetes ni runtime; la referencia Cuore sirve solo para contratos. Este informe se conserva como evidencia histórica de descubrimiento y no debe usarse como instrucción vigente.

# Auditoría de descubrimiento del runtime — Bee Cuore Lite

- Fecha: 15-12-2026.
- Repositorio documental: `alexandre-aparicio/bee-cuore-lite`.
- Rama normativa inspeccionada: `main`.
- Alcance: inspección de árboles Git y ramas disponibles; no es una búsqueda exhaustiva de repositorios privados no conectados a esta integración.

## 1. Resultado

**No se ha identificado un runtime ejecutable dentro de este repositorio ni en ninguna de sus ramas disponibles.**

Se inspeccionaron las 11 ramas publicadas:

| Rama | Entradas del árbol | Archivos fuente/configuración ejecutable |
|---|---:|---:|
| `main` | 50 | 0 |
| `feat/api-and-sdk-contracts` | 14 | 0 |
| `feat/communications-realtime` | 14 | 0 |
| `feat/identity-and-accounts` | 12 | 0 |
| `feat/implementation-roadmap` | 11 | 0 |
| `feat/installation-operations` | 14 | 0 |
| `feat/module-engine` | 15 | 0 |
| `feat/system-modules-catalog` | 14 | 0 |
| `feat/template-engine` | 13 | 0 |
| `feat/tenant-organization-model` | 13 | 0 |
| `feat/v2-architecture-alignment` | 11 | 0 |

La búsqueda se centró en archivos `.ts`, `.tsx`, `.js`, `.mjs`, `.cjs` y `.json`, incluidos manifests de proyecto habituales. Ninguna rama contiene esos archivos. Esto no prueba que no exista software en otro repositorio.

## 2. Repositorios conectados revisados

La búsqueda de repositorios disponibles para esta integración devuelve:

- `bee-cuore`
- `bee-cuore-lite`
- `bee-cuore-devices`
- `bee-moobile`
- `bee-moobile-connected`
- `bee-moobile-connected-resources`
- `bee-moobile-connected-time-tracking`
- `robo_bee_theme_20`
- `robo_bee_theme_sandbox_20_bp`

Ningún repositorio adicional aparece identificado por nombre como runtime de Bee Cuore Lite. Los repositorios de dispositivos y aplicaciones móviles no deben asumirse como runtime Core sin evidencia de su contenido y responsabilidad.

## 3. Consecuencia técnica

No se debe implementar un Core, Template Runtime ni catálogo UI alternativo dentro de este repositorio documental. Hacerlo crearía una segunda arquitectura y contradiría la decisión de compartir motores y contratos.

La integración de Lite requiere identificar el repositorio de software que realmente contiene el runtime, fijar su rama y commit, y realizar primero una reconciliación de fuentes y contratos contra Bee Cuore V2. Si el runtime compartido se distribuye desde el propio repositorio Bee Cuore, deberá documentarse esa topología de distribución; no debe inferirse ni copiarse código manualmente sin decisión arquitectónica.

## 4. Próximo gate

- [x] Inspeccionar todas las ramas del repositorio Lite.
- [x] Contar fuentes/configuración ejecutable reconocible en cada árbol.
- [x] Revisar los repositorios conectados disponibles.
- [ ] Identificar y auditar la implementación propia del runtime Lite en `bee-cuore-lite/main`.
- [ ] Fijar rama y commit fuente.
- [ ] Comparar dependencias, contratos, manifests y perfil de edición.
- [ ] Mantener implementación Lite independiente y auditar paridad contractual sin importar el runtime Cuore.
- [ ] Build y validaciones solo con autorización expresa.

## 5. Restricciones

No se ejecutaron Actions, tests, builds, workflows, migraciones ni despliegues. La inspección fue de solo lectura.
