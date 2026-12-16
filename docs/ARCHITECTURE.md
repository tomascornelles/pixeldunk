# Arquitectura de PixelDunk

## Visión general

PixelDunk separa estrictamente la **simulación deportiva** de la **interfaz**. El motor es un módulo puro de TypeScript que avanza con un paso temporal fijo de 1/60 s, independientemente de la frecuencia de renderizado. React gestiona menús y HUD; Phaser 3 dibuja la pista, sprites y balón; Zustand mantiene estado de UI; Dexie persiste datos en IndexedDB.

```
Entrada (táctil / teclado / IA)
          │
          ▼
   ┌─────────────┐   comandos   ┌──────────────────┐
   │  UI (React) │ ───────────► │  Motor (puro)    │
   │  HUD/menús  │ ◄─────────── │  step(dt) 60 Hz  │
   └─────────────┘   snapshot   └──────────────────┘
          │                            │
          │                            ▼
   ┌─────────────┐              ┌──────────────────┐
   │  Zustand    │              │ IA (intenciones) │
   │  estado UI  │              │ compañeros/rival │
   └─────────────┘              └──────────────────┘
          │
          ▼
   ┌────────────────────────────────────────────────┐
   │ Datos (equipos, temporadas) + Dexie/IndexedDB  │
   └────────────────────────────────────────────────┘
```

## Tecnologías

| Capa | Tecnología | Justificación |
|---|---|---|
| Lenguaje | TypeScript estricto | Contratos seguros entre módulos |
| Build | Vite | Arranque rápido, PWA y testing integrados |
| UI | React | Pantallas, HUD, editores |
| Renderizado | Phaser 3 | Sprites, cámara, animaciones 2D |
| Estado UI | Zustand | Estado ligero y predecible |
| Persistencia | Dexie (IndexedDB) | Offline y grandes volúmenes de datos |
| PWA | plugin Vite compatible | Service worker y manifest |
| Pruebas | Vitest + Playwright | Unitario e E2E real |

Cualquier modificación del stack debe aprobarse y documentarse en `docs/DECISIONS.md`.

## Estructura de carpetas prevista

```
src/
├── version.ts              # Fuente de verdad de versión
├── engine/                 # Motor puro (sin React/Phaser)
│   ├── simulation.ts       # step(dt), estado del partido
│   ├── physics.ts          # movimiento, colisiones, límites
│   ├── ball.ts             # balón, trayectoria, altura, rebote
│   ├── actions.ts          # pase, tiro, mate, robo, tapón...
│   ├── rules.ts            # marcador, cuartos, faltas, prórroga
│   └── types.ts            # contratos del motor
├── ai/                     # IA ofensiva/defensiva y dificultad
├── data/                   # equipos, jugadores, temporadas, playoffs
├── game/                   # puente Phaser ↔ motor (render, cámara, sprites)
├── state/                  # stores de Zustand
├── ui/                     # pantallas y HUD de React
├── storage/                # Dexie, migraciones, export/import
├── audio/                  # música y efectos originales
└── assets/                 # sprites, iconos, fuentes
```

## Contratos entre módulos (Fase 0)

- `engine/step(dt, commands): MatchState` — avanza la simulación. No depende de frameworks.
- `ai/decide(state, role, difficulty): Intent[]` — la IA produce intenciones; el motor las ejecuta.
- `data/Team` y `data/Player` — importados por el motor vía atributos normalizados (1-100).
- `storage` — expone repositorios; la UI nunca escribe en IndexedDB directamente.
- `ui` — sólo lee snapshots y envía comandos al motor.

Los contratos definitivos se materializan en TypeScript en Fase 1 por el agente `architect`.

## Flujo de datos

1. La entrada del usuario (táctil/teclado) y las intenciones de IA se convierten en comandos.
2. El bucle fijo a 60 Hz aplica comandos y actualiza física, balón, posesión y reglas.
3. Cada frame se publica un snapshot inmutable para la UI y el renderizador.
4. Phaser interpola posiciones para un render suave; la cámara sigue balón/acción.
5. Los resultados y estados persistentes se guardan en Dexie.

## Persistencia

Dexie con tablas versionadas y migraciones aditivas. Ninguna migración puede destruir partidas o configuraciones guardadas. Ver `docs/DATA_MODEL.md` y `docs/PWA.md`.

## Rendimiento

- Paso fijo desacoplado del render; acumulador con límite para evitar espiral de muerte.
- Reutilización de objetos en el motor para minimizar GC en móviles.
- Sprites en atlas y cámara con interpolación suave.
- Objetivo: 60 fps estables en móviles de gama media.

## Estado de implementación

Arquitectura **definida**, aún **no implementada**. Fase 1 creará el esqueleto real de `src/engine/`.
