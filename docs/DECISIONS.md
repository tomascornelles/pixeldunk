# Decisiones técnicas

Registro de decisiones con alternativas, razón y consecuencias. Se actualiza en cada entrega relevante.

## D-001 — Separación motor puro / UI

- **Decisión:** el motor de partido es TypeScript puro, sin dependencias de React ni Phaser; expone `step(dt, commands)`.
- **Alternativas:** motor acoplado a Phaser; toda la lógica en componentes React.
- **Razón:** requirement explícito de no mezclar lógica deportiva con visuales; facilita pruebas deterministas y render independiente.
- **Consecuencias:** se necesita un puente (`src/game/`) y snapshots; coste inicial mayor, mayor estabilidad.

## D-002 — Paso temporal fijo a 60 Hz

- **Decisión:** simulación a 1/60 s con acumulador, renderizado desacoplado.
- **Alternativas:** step variable por frame; 30 Hz.
- **Razón:** comportamiento reproducible y estable en dispositivos lentos.
- **Consecuencias:** requiere interpolación para render suave.

## D-003 — Modelos y asignación de agentes

- **Decisión:** `opencode-go/hy4-flash` para `orchestrator`; `opencode/nemotron-3.5-super-vl-free` para los siete especialistas.
- **Razón:** instrucción obligatoria del prompt maestro.
- **Consecuencias:** no se realizan sustituciones silenciosas; si un modelo falta, se informa y se espera.

## D-004 — Ausencia de `modern-design-guidelines`

- **Decisión:** usar `web-design-guidelines` (instalada) como sustituta documentada. No inventar contenido de la skill ausente.
- **Alternativas:** crear una skill falsa con ese nombre; ignorar la auditoría de diseño.
- **Razón:** honestidad y disponibilidad real en `~/.agents/skills/`.
- **Consecuencias:** las revisiones de UI se hacen con `frontend-design`, `anti-ui-slop` y `web-design-guidelines`.

## D-005 — Nombre real de la skill anti-slop

- **Decisión:** la skill instalada es `anti-ui-slop`; el prompt la denomina `aunti-ui-slop`.
- **Razón:** no existe una skill con el nombre del prompt; se usa el identificador real.
- **Consecuencias:** documentado en `AGENTS.md` y en el agente `pixel-art-ui`.

## D-006 — Versión como fuente única

- **Decisión:** `src/version.ts` es la fuente de verdad; el resto se deriva.
- **Razón:** evitar inconsistencias entre package.json, UI y documentación.
- **Consecuencias:** cualquier cambio de versión parte de ese archivo.

## D-007 — Datos NBA

- **Decisión:** incluir los 30 equipos (nombres, conferencias, divisiones y colores aproximados) con temporada de referencia 2024-25; dejar las plantillas de jugadores vacías hasta contar con una fuente legalmente autorizada, e identificar la laguna en `docs/TEAMS_AND_PLAYERS.md`.
- **Alternativas:** usar Basketball-Reference o NBA.com sin licencia; inventar nombres genéricos presentados como reales.
- **Razón:** NBA.com prohíbe uso de sus estadísticas en juegos; Sports Reference reserva todos los derechos; el dataset MIT disponible son estadísticas, no rosters verificables. No se puede inventar ni presentar datos ficticios como reales.
- **Consecuencias:** se crea `src/data/attributes.ts` como plantilla de simulación (no dato real) y queda pendiente un importador de jugadores con fuente licenciada. Investigación y URLs en `docs/TEAMS_AND_PLAYERS.md` (consulta 2026-12-16).

## D-008 — Atributos por rol sin jugadores reales

- **Decisión:** mientras no haya plantillas licenciadas, los partidos usarán atributos derivados de la plantilla por rol (PG/SG/SF/PF/C) con valores 1-100.
- **Razón:** permite que el motor sea jugable y que los atributos afecten realmente a la simulación sin falsificar datos reales.
- **Consecuencias:** cuando se importen jugadores autorizados, sus atributos reales sustituirán a la plantilla; el cambio se documenta como feature.
