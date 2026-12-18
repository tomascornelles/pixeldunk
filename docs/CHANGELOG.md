# Changelog

Historial cronológico. Formato: `MAJOR.MINOR.PATCH` según `docs/VERSIONING.md`.

## 1.0.2 — 2026-12-18

**Tipo:** fix.

**Descripción:** corregido un `ReferenceError` al renderizar el HUD.

**Correcciones:**
- Incluido `onRefresh` en la desestructuración de propiedades de `HUD`, permitiendo que el botón de reinicio invoque el callback recibido.

**Pruebas:** `npm run build`.

## 1.0.1 — 2026-12-18

**Tipo:** fix.

**Descripción:** corregido un `ReferenceError` al cargar la pantalla de partido.

**Correcciones:**
- Movido `handleRefresh` al ámbito de `MatchScreen` y eliminadas referencias a `justPressed` fuera del componente.
- F5 ahora reinicia el partido sin recargar la página.

**Pruebas:** `npm run build` correcto. `npm test -- --run` falla en pruebas del motor y temporada ajenas a este cambio.

## 1.0.0 — 2026-12-16

**Tipo:** inicial / mantenimiento (sin cambio funcional de juego).

**Descripción:** Fase 0 de PixelDunk: auditoría del entorno, verificación de modelos y skills, creación de agentes especializados, configuración de OpenCode, planes, instrucciones y documentación inicial.

**Añadido:**
- Ocho agentes de OpenCode en `.opencode/agents/` con modelos asignados.
- `opencode.jsonc` con `default_agent: orchestrator`.
- `AGENTS.md`, `.opencode/plans/`, `.opencode/instructions/`.
- Documentación inicial en `docs/` (15 archivos).
- `src/version.ts` como fuente de verdad de versión.

**Correcciones:** ninguna (proyecto nuevo).

**Cambios técnicos relevantes:**
- Arquitectura definida: motor puro a 60 Hz, React para interfaz, Phaser 3 para renderizado 2D, Zustand y Dexie.
- Registro de la ausencia de la skill `modern-design-guidelines`; se usa `web-design-guidelines` como sustituta documentada.

**Pruebas:** verificación de entorno (`opencode --version`, `opencode models`) y lectura de skills. Sin pruebas de juego aún.

**Estado del juego:** pendiente de Fase 1 (prototipo jugable).
