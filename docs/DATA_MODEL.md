# Modelo de datos

Estado: **contratos Fase 0 definidos; implementación pendiente**. Responsable: agente `architect` con soporte de `teams-data` y `pwa-storage`.

## Entidades

| Modelo | Campos esenciales |
|---|---|
| `Team` | id, nombre, conferencia, división, colores, emblema original, plantilla, equipaciones, original/personalizado |
| `Player` | id, nombre, dorsal, posición, atributos (tiro, velocidad, pase, defensa, mate, rebote), sprite |
| `Uniform` | id, plantilla, colores, nombre |
| `Court` | id, nombre, colores por capa (suelo, líneas, exterior, zonas, semicírculos, círculo central, línea central), original/personalizado |
| `Match` | id, equipos, configuración, estado, posesión, cronómetro, cuarto, estadísticas |
| `MatchSettings` | duración de cuarto, dificultad, equipaciones, pista, modo |
| `MatchResult` | marcador, cuartos, ganador, estadísticas finales |
| `PlayerStatistics` / `TeamStatistics` | puntos, tiros, pases, rebotes, robos, tapones, etc. |
| `Season` | id, año, equipos, calendario, clasificación, progreso |
| `Schedule` | lista de partidos locales/visitantes con fechas simuladas |
| `Standings` | posiciones por división/conferencia, récords |
| `PlayoffBracket` | 16 equipos, series al mejor de siete, ventaja de campo, campeón |
| `GameSave` | partido en curso serializable |
| `UserSettings` | música, ambiente, efectos, volumen, preferencias de控制 |

## Separación de datos

Los datos **originales** (incluidos los 30 equipos) se distinguen de los **personalizados** por una bandera o namespace. Nunca se elimina un original por accidente; las eliminaciones se limitan a creados por el usuario.

## Migraciones

- IndexedDB versionado con Dexie.
- Migraciones **aditivas**: nunca borrar tablas ni campos con partidas o configuraciones existentes.
- Antes de migrar, comprobar la versión guardada y aplicar transformaciones sucesivas.
- Una actualización no puede destruir partidas ni configuraciones guardadas.

## Exportación e importación

Formato JSON versionado con el número de esquema y la versión de PixelDunk. La importación valida y fusiona sin sobrescribir sin confirmación.

## Estado de implementación

Modelos **definidos en papel**, sin tipos TypeScript aún. Se materializarán en Fase 1-3 y se documentarán aquí con sus tipos definitivos.
