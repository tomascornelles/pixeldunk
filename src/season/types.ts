/**
 * PixelDunk — Tipos de competiciones (temporada, clasificación, playoffs) (Fase 4).
 *
 * Este archivo NO depende de React, Phaser ni de la persistencia. Define los
 * contratos del motor de competiciones fuera de la UI.
 *
 * Nota: `PartidoResultado` es un tipo ligero local (marcador y ganador). No se
 * importa `MatchResult` de `src/storage/db.ts` para no acoplar la capa de
 * competiciones a la capa de persistencia (regla de separación de módulos).
 */

import type { Team } from '../data/types.ts';

/** Resultado resumido de un partido (desacoplado de la persistencia). */
export interface PartidoResultado {
  puntosHome: number;
  puntosAway: number;
  ganador: 'home' | 'away';
}

/** Entrada del calendario de temporada regular. */
export interface ScheduleEntry {
  id: string;
  jornada: number;
  homeTeamId: string;
  awayTeamId: string;
  played: boolean;
  result?: PartidoResultado;
}

/** Fila de clasificación de un equipo. */
export interface StandingRow {
  teamId: string;
  conferencia: 'Este' | 'Oeste';
  division: Team['division'];
  partidosJugados: number;
  victorias: number;
  derrotas: number;
  porcentaje: number;
  puntosAFavor: number;
  puntosEnContra: number;
  diferenciaPuntos: number;
}

/** Partido individual dentro de una serie de playoffs (sede puede variar por juego). */
export interface PartidoSerieJuego {
  numero: number;
  localId: string;
  visitanteId: string;
  puntosLocal: number;
  puntosVisitante: number;
  ganador: 'local' | 'visitante';
  completado: boolean;
}

/** Serie al mejor de siete de playoffs. */
export interface PlayoffSeries {
  id: string;
  ronda: 'cuartos' | 'semifinalesConferencia' | 'finalesConferencia' | 'finales';
  equipoLocalId: string;   // equipo con ventaja de campo (mejor clasificado)
  equipoVisitanteId: string;
  juegos: PartidoSerieJuego[];
  victoriasLocal: number;
  victoriasVisitante: number;
  ganadorId: string | null;
  completada: boolean;
}

/** Cuadro completo de playoffs (16 equipos, sin Play-In). */
export interface PlayoffBracket {
  este: {
    cuartos: PlayoffSeries[];
    semifinales: PlayoffSeries[];
    final: PlayoffSeries | null;
  };
  oeste: {
    cuartos: PlayoffSeries[];
    semifinales: PlayoffSeries[];
    final: PlayoffSeries | null;
  };
  finales: PlayoffSeries | null;
  campeonId: string | null;
}

/** Estado de una temporada. */
export interface SeasonState {
  temporada: string;
  estado: 'regular' | 'playoffs' | 'finalizada';
  jornadaActual: number;
  schedule: readonly ScheduleEntry[];
  standings: {
    porDivision: Record<Team['division'], StandingRow[]>;
    porConferencia: Record<'Este' | 'Oeste', StandingRow[]>;
  };
  playoffs: PlayoffBracket;
}
