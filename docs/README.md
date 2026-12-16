# PixelDunk

Videojuego de baloncesto arcade 5 contra 5, PWA, con estética pixel art de 16 bits inspirada en los videojuegos deportivos de los 90.

Versión actual: **1.0.0** (fuente de verdad: `src/version.ts`).

## Estado del proyecto

Fase 0 (auditoría) completada; Fase 1 (prototipo jugable) pendiente. Consultar `.opencode/plans/MASTER_PLAN.md` y `docs/ROADMAP.md`.

## Prioridad

Un partido 5 contra 5 **realmente jugable** antes que menús o editores. Las funcionalidades no terminadas se listan como pendientes en `docs/ROADMAP.md`; nunca se presentan como implementadas.

## Documentación

| Documento | Contenido |
|---|---|
| `DESIGN.md` | Identidad visual, paleta, tipografías, componentes y coherencia |
| `ARCHITECTURE.md` | Tecnologías, módulos, contratos y flujo de datos |
| `AGENTS.md` | Agentes, modelos, permisos y protocolo de colaboración |
| `GAMEPLAY.md` | Motor y mecánicas de partido |
| `GAME_RULES.md` | Reglas de baloncesto implementadas |
| `BASKETBALL_AI.md` | IA ofensiva, defensiva y dificultad |
| `TEAMS_AND_PLAYERS.md` | Equipos NBA, plantillas, fuentes y licencias |
| `DATA_MODEL.md` | Modelos de datos y migraciones |
| `PWA.md` | Instalación, offline y persistencia |
| `TESTING.md` | Estrategia y resultados de pruebas |
| `VERSIONING.md` | Sistema de versionado obligatorio |
| `CHANGELOG.md` | Historial cronológico |
| `ROADMAP.md` | Fases y funcionalidades pendientes |
| `DECISIONS.md` | Decisiones técnicas y alternativas |
| `ASSETS.md` | Recursos gráficos y sonoros |

## Arranque rápido (Fase 1)

Requiere Node.js y npm. Una vez creado `package.json`:

```bash
npm install
npm run dev
npm test
```

Consulta `docs/TESTING.md` antes de dar una entrega por terminada.
