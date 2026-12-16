# Pruebas y calidad

Estado: **estrategia Fase 0 definida; sin pruebas de juego aún**. Responsable: agente `qa-testing`.

## Herramientas

- Unitarias e integración: Vitest (motor determinista con semillas).
- Extremo a extremo: Playwright (flujos reales en navegador, incluido offline).
- Auditoría visual: `anti-ui-slop` y `web-design-guidelines`; revisión `frontend-design`.

## Cobertura requerida

Inicio, selección de equipos, inicio de partido, movimiento, pases, lanzamientos, puntuación, rebotes, posesión, cuartos, final, pausa, reanudación, cambio de jugador, guardado, recuperación, editor de equipos, editor de pistas, calendario, clasificación, simulación, playoffs y offline.

Dispositivos: móvil vertical, móvil horizontal, tablet y escritorio.

Comprobaciones: rendimiento, memoria, estabilidad, consola sin errores, accesibilidad, foco visible y zonas táctiles cómodas.

## Reglas

1. Ninguna entrega se marca completada sin verificación real.
2. Ningún botón decorativo; ninguna pantalla con contenido ficticio presentado como funcional.
3. Toda corrección añade una prueba que cubra la regresión.
4. Los resultados se registran aquí con: qué se probó, entorno, comando, resultado y fallos.

## Resultados

### Fase 0 (2026-12-16)

- `opencode --version` → v2.4.5 ✅
- `opencode models` → `opencode-go/hy4-flash` y `opencode/nemotron-3.5-super-vl-free` presentes ✅
- Skills localizadas y leídas ✅
- Pruebas de juego: **no ejecutadas** (sin código de juego aún).

### Fase 1 (resultados parciales, 2026-12-16)

- `npx vitest run src/data/teams.test.ts` → 11/11 ✅ (30 equipos, 2 conferencias, 6 divisiones, ids únicos).
- `npm test` con IA + datos → 18/18 ✅.
- `npx vitest run src/storage/storage.test.ts` → 15/15 ✅ tras instalar `fake-indexeddb` y cargarlo en `src/test/setup.ts`. Antes 12 pruebas se omitían por falta de IndexedDB en jsdom; ahora guardado, recuperación, export/import y migraciones se verifican con una base real simulada.
- Verificación de persistencia: `importData` sin confirmación devuelve `requires_confirmation`; conflicto de esquema/versión no escribe nada; el contenedor de exportación usa `VERSION` de `src/version.ts`.

Pendiente: motor (`gameplay`), UI (`pixel-art-ui`), temporada/playoffs (`architect`) y E2E (`qa-testing`).
