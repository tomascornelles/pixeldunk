# Equipos y jugadores

Estado: **Fase 0: requisitos definidos; datos aún NO cargados**. Responsable: agente `teams-data`.

## Requisitos

- 30 equipos NBA desde el inicio: nombre, conferencia, división, colores, plantilla, jugadores, dorsales, posiciones, atributos y equipaciones.
- Dos conferencias y seis divisiones.
- Atributos 1-100: tiro, velocidad, pase, defensa, mate y rebote. Deben afectar realmente a la simulación.
- Tres equipaciones por equipo, distinguibles durante los partidos.

## Datos reales — investigación realizada (2026-12-16, Fase 3)

Agente responsable: `teams-data`. Temporada de referencia identificada: **2024-25** (estructura de equipos, conferencias y divisiones).

| Fuente | URL | Términos | ¿Usable en el juego? |
|---|---|---|---|
| NBA.com Terms of Use | https://www.nba.com/termsofuse | Prohíbe uso de estadísticas en juegos/fantasy/comercial y bases de datos comprehensivas | **No** |
| Sports Reference / Basketball-Reference | https://www.sports-reference.com/termsofuse.html | "All rights reserved. Use without license… expressly prohibited" | **No** |
| Brescou NBA dataset (MIT) | https://github.com/Brescou/NBA-dataset-stats-player-team | MIT, pero contiene estadísticas 1996-2023, no rosters de temporada con dorsales/posiciones verificables | Parcial; no sirve para plantillas |
| awesome-nba-data | https://github.com/JovaniPink/awesome-nba-data | Catálogo; advierte que una URL que responde no equivale a permiso de recolectar/republicar | Sólo referencia |

**Decisión:** no existe fuente legalmente usable que autorice incluir nombres reales de jugadores en un videojuego. Por tanto:

- Se incluyen los **30 equipos** con nombres, conferencia, división y colores aproximados (hechos públicos / uso nominativo).
- Las `plantilla` están **vacías** y se marcan como laguna, con un importador pendiente para cuando exista fuente autorizada.
- No se inventa ningún nombre de jugador real. Los atributos por rol en `src/data/attributes.ts` son una **plantilla de simulación**, no dato real.
- Emblemas originales basados en iniciales; sin logotipos descargados.

**Fecha de consulta:** 16 de diciembre de 2026. **Limitación principal:** sin nombres de jugadores verificados; el importador queda para una entrega futura con fuente licenciada.

Detalle contractual: `src/data/teams.ts`, `src/data/attributes.ts` y `src/data/teams.test.ts` (11 pruebas).

## Recursos

No descargar logotipos oficiales ni recursos protegidos sin autorización. Usar emblemas originales, iniciales y colores identificativos. Ver `docs/ASSETS.md`.

## Editores previstos (Fase 3)

- Editor de equipos: crear, duplicar, editar, renombrar, colores, emblemas, plantillas, jugadores, dorsales, posiciones y atributos; eliminar personalizados; proteger originales.
- Editor de equipaciones: elegir plantilla, modificar colores, previsualizar y guardar tres conjuntos.
- Editor de pistas: capas independientes (suelo, líneas, exterior, zonas de canasta, semicírculos, círculo central, línea central); crear, duplicar, renombrar, colorear, previsualizar y eliminar personalizadas; sin publicidad ni textos decorativos.
