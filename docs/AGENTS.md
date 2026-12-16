# Agentes de PixelDunk

## Modelos asignados (obligatorios)

| Rol | Modelo |
|---|---|
| Planificación y coordinación | `opencode-go/hy4-flash` |
| Implementación (todos los especialistas) | `opencode/nemotron-3.5-super-vl-free` |

La sesión de planificación actual corre con `opencode/hy4-flash-free`, también verificado en `opencode models`. No se modificó la configuración global de OpenCode (`model: ollama/qwen2.5:1.5b`).

Si algún modelo no está disponible, informar y esperar instrucciones. No sustituciones silenciosas.

## Agentes existentes

Archivos en `.opencode/agents/`. Formato V2: Markdown con frontmatter `description`, `mode`, `model`, `color`; cuerpo = prompt del sistema.

| ID | Modo | Modelo | Responsabilidades |
|---|---|---|---|
| `orchestrator` | primary | hy4-flash | Coordinar, planificar, dividir tareas, controlar dependencias, revisar entregas, documentar, versionar |
| `architect` | subagent | nemotron-3.5-super-vl-free | Tecnologías, estructura, contratos, datos, dependencias |
| `gameplay` | subagent | nemotron-3.5-super-vl-free | Motor, física, balón, posesión, acciones, reglas, animaciones |
| `basketball-ai` | subagent | nemotron-3.5-super-vl-free | IA ofensiva/defensiva, compañeros, rivales, dificultad |
| `pixel-art-ui` | subagent | nemotron-3.5-super-vl-free | Menús, HUD, sprites, animaciones, editores, responsive |
| `teams-data` | subagent | nemotron-3.5-super-vl-free | 30 equipos, plantillas, atributos, equipaciones, editor |
| `pwa-storage` | subagent | nemotron-3.5-super-vl-free | PWA, offline, IndexedDB, guardado, export/import |
| `qa-testing` | subagent | nemotron-3.5-super-vl-free | Pruebas unitarias, integración, E2E, visuales, móvil, offline |

## Skills por agente

| Skill | Agentes | Uso |
|---|---|---|
| `frontend-design` | `pixel-art-ui`, `qa-testing` | Dirección de diseño deliberada, paleta, tipografía, composición |
| `anti-ui-slop` | `pixel-art-ui`, `qa-testing` | Contrato de diseño, estados reales, contar controles inertes, puerta de acabado |
| `web-design-guidelines` | `pixel-art-ui`, `qa-testing` | Accesibilidad y mejores prácticas; sustituye a `modern-design-guidelines` (no instalada) |
| `graphify` | `orchestrator`, `architect` | Relaciones entre módulos, dependencias y arquitectura |

Nota: el prompt menciona `aunti-ui-slop`; el identificador real instalado es `anti-ui-slop`. Ver `docs/DECISIONS.md` D-004 y D-005.

## Permisos

Los agentes subagent trabajan dentro del workspace. `orchestrator` puede delegar y editar documentación. No se otorga acceso a la configuración global de OpenCode ni a credenciales. Los permisos detallados se definen en `opencode.jsonc` y en el frontmatter de cada agente cuando es necesario.

## Dependencias entre agentes

```
orchestrator
 ├── architect (contratos) ──► gameplay, basketball-ai, pixel-art-ui
 ├── teams-data ──► gameplay (atributos), pixel-art-ui (equipaciones)
 ├── gameplay ──► basketball-ai (estado), qa-testing (pruebas)
 ├── basketball-ai ──► gameplay (intenciones)
 ├── pwa-storage ──► data/modelos
 └── qa-testing ──► verifica entregas de todos
```

## Forma de delegación

Llamar al subagent con el ID exacto y un prompt que contenga: objetivo, archivos permitidos, contrato de entrada/salida, criterios de aceptación, prueba asociada y dependencias. Ver `.opencode/instructions/DELEGATION.md`.

## Protocolo de colaboración

1. El coordinador define contratos antes de integrar módulos.
2. Un agente por archivo; comunicar siempre qué archivos se modifican.
3. No llamar agentes sin tarea concreta; controlar recursos.
4. El coordinador revisa entregas; QA verifica funcionamiento real.
5. Ninguna tarea se marca completada sin verificación.

## Incorporar un nuevo agente

1. Crear `.opencode/agents/<id>.md` con frontmatter V2 (`description`, `mode`, `model`, `color`).
2. Asignar modelo según la regla obligatoria (nunca sustituir).
3. Añadir entrada en `opencode.jsonc` si requiere ajustes de permisos o modelo.
4. Actualizar esta tabla, `AGENTS.md` raíz y `.opencode/plans/MASTER_PLAN.md`.
5. Definir sus dependencias y contratos antes de asignarle tareas.
