# Sistema de versionado de PixelDunk

Versión inicial: **1.0.0**. Formato: `MAJOR.MINOR.PATCH`.

## Fuente de verdad

`src/version.ts` contiene la única versión canónica. De ella se derivan:

- `package.json` (`version`)
- `CHANGELOG.md` (entrada de la entrega)
- `docs/VERSIONING.md` (versión actual indicada arriba)
- La versión visible en la interfaz (`PIXELDUNK v1.0.0`)

No duplicar la versión manualmente en numerosos archivos. Si se generan archivos derivados, hacerlo desde `src/version.ts`.

## Reglas

### Feature — incrementa el segundo número en 0.1

`1.0.0` → `1.1.0` → `1.2.0`

Incluye: nuevas funcionalidades, modos, editores, mecánicas y capacidades relevantes.

### Fix — incrementa el tercer número en 0.0.1

`1.0.0` → `1.0.1` → `1.0.2`

Incluye: corrección de errores, comportamiento, visuales, compatibilidad y rendimiento sin nuevas funcionalidades.

### Cambios mixtos

Si hay funcionalidades nuevas y correcciones: incrementar MINOR y reiniciar PATCH a 0.

`1.2.3` → `1.3.0`

Documentar ambos tipos de cambios en `CHANGELOG.md`.

### Cambios internos

Documentación, refactorizaciones internas y mantenimiento sin cambio funcional: **no incrementan** la versión pública.

### MAJOR

No cambiar salvo ruptura importante de compatibilidad debidamente justificada y documentada en `docs/DECISIONS.md`.

## Agregación por entrega

No incrementar por cada pequeño commit. Una entrega funcional integrada equivale a un único incremento. El `orchestrator` clasifica el cambio y documenta el criterio.

## Procedimiento antes de finalizar una entrega

1. Identificar y clasificar cambios (feature / fix / mantenimiento).
2. Calcular la nueva versión según estas reglas.
3. Actualizar `src/version.ts`.
4. Sincronizar `package.json` si existe.
5. Añadir entrada a `CHANGELOG.md` con versión, fecha, tipo, descripción, añadidos, correcciones y cambios técnicos.
6. Verificar que la versión visible coincida.
7. Ejecutar pruebas.
8. Confirmar que no existen inconsistencias.

## Estado actual

| Versión | Fecha | Motivo |
|---|---|---|
| 1.0.2 | 2026-12-18 | Fix: corregido ReferenceError de `onRefresh` en HUD |
| 1.0.1 | 2026-12-18 | Fix: corregido ReferenceError en MatchScreen y reinicio mediante F5 |
| 1.0.0 | 2026-12-16 | Versión inicial; Fase 0 (auditoría, documentación y agentes), sin cambio funcional de juego |
