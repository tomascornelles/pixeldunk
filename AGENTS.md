# PixelDunk — Instrucciones para agentes

Proyecto: **PixelDunk v1.0.0**, videojuego de baloncesto arcade 5 contra 5, PWA, estética pixel art 16-bit de los años 90.

## Regla de oro

La prioridad absoluta es un **partido 5 contra 5 realmente jugable**. No entregar interfaces estáticas ni prototipos decorativos. No afirmar que una función está terminada sin probarla.

## Asignación de modelos (obligatoria)

- Planificación / coordinación: `opencode-go/hy4-flash` — agente `orchestrator` (primary).
- Implementación: `opencode/nemotron-3.5-super-vl-free` — todos los especialistas.

No intercambiar modelos por iniciativa propia. Si un modelo no está disponible, informar y esperar instrucciones.

## Agentes

Definidos en `.opencode/agents/`. El detalle está en `docs/AGENTS.md`.

| Agente | Modelo | Función |
|---|---|---|
| orchestrator | hy4-flash | Coordinación, plan, versiones, documentación |
| architect | nemotron-3.5-super-vl-free | Arquitectura y contratos |
| gameplay | nemotron-3.5-super-vl-free | Motor, física, balón, reglas |
| basketball-ai | nemotron-3.5-super-vl-free | IA ofensiva/defensiva y dificultad |
| pixel-art-ui | nemotron-3.5-super-vl-free | Interfaz, HUD, sprites, editores |
| teams-data | nemotron-3.5-super-vl-free | 30 equipos, jugadores, atributos |
| pwa-storage | nemotron-3.5-super-vl-free | PWA, offline, IndexedDB |
| qa-testing | nemotron-3.5-super-vl-free | Pruebas y verificación real |

## Skills

- Instaladas y obligatorias cuando corresponda: `frontend-design`, `anti-ui-slop` (el prompt la llama `aunti-ui-slop`), `graphify`.
- `web-design-guidelines` está instalada y se usa como sustituta documentada de `modern-design-guidelines`, que NO está instalada. No inventar su contenido.

## Convenciones

- Idioma: español.
- TypeScript estricto; motor puro e independiente de React/Phaser.
- Simulación con paso temporal fijo a 60 Hz.
- Una entrega lógica = un incremento de versión según `docs/VERSIONING.md`.
- Fuente de verdad de la versión: `src/version.ts`.
- Toda entrega debe comunicar: funciones completadas, archivos creados, agentes participantes, pruebas ejecutadas y resultado, versión actual, pendientes y siguiente fase.
