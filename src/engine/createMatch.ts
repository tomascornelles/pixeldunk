/**
 * PixelDunk — Creación de un partido.
 *
 * Genera el estado inicial: 10 jugadores (5 home / 5 away), posiciones
 * iniciales razonables, balón en posesión del equipo local, fase 'tipoff',
 * reloj y cuarto inicializados, estadísticas a cero y RNG determinista por
 * la semilla de configuración.
 */

import {
  MatchConfig,
  MatchState,
  MatchSnapshot,
  MatchPhase,
  CourtGeometry,
  PlayerState,
  BallState,
  MatchStatistics,
  TeamStatistics,
  MatchEvent,
  PlayerRole,
  AnimationState,
  PlayerAttributes,
} from './types';

/** Geometría por defecto: bounds 0..280 x 0..150, aros en x=0 y x=280, y=75, 3 puntos ~67. */
export const DEFAULT_COURT: CourtGeometry = {
  bounds: { min: { x: 0, y: 0 }, max: { x: 280, y: 150 } },
  hoop: { position: { x: 0, y: 75 }, height: 305, radius: 0.12 },
  threePointLine: {
    center: { x: 0, y: 75 },
    radius: 67,
    startAngle: 0,
    endAngle: Math.PI * 2,
    straightDistance: 0,
  },
  centerCircle: { center: { x: 140, y: 75 }, radius: 12 },
  centerLine: { start: { x: 140, y: 0 }, end: { x: 140, y: 150 } },
  paint: {
    local: { min: { x: 0, y: 58 }, max: { x: 52, y: 92 } },
    visitor: { min: { x: 228, y: 58 }, max: { x: 280, y: 92 } },
  },
  restrictedArea: {
    local: { center: { x: 0, y: 75 }, radius: 12 },
    visitor: { center: { x: 280, y: 75 }, radius: 12 },
  },
};

const DEFAULT_ATTRIBUTES: PlayerAttributes = {
  shooting: 75,
  speed: 75,
  passing: 75,
  defense: 75,
  dunk: 75,
  rebound: 75,
};

function emptyTeamStats(): TeamStatistics {
  return {
    points: 0,
    fieldGoalsMade: 0,
    fieldGoalsAttempted: 0,
    threePointersMade: 0,
    threePointersAttempted: 0,
    freeThrowsMade: 0,
    freeThrowsAttempted: 0,
    rebounds: 0,
    offensiveRebounds: 0,
    defensiveRebounds: 0,
    assists: 0,
    steals: 0,
    blocks: 0,
    turnovers: 0,
    personalFouls: 0,
  };
}

function makePlayer(
  id: string,
  teamId: string,
  number: number,
  role: PlayerRole,
  pos: { x: number; y: number },
  attributes: PlayerAttributes,
  isUserControlled: boolean,
): PlayerState {
  return {
    id,
    teamId,
    number,
    position: { x: pos.x, y: pos.y },
    velocity: { x: 0, y: 0 },
    facing: { x: 1, y: 0 },
    attributes,
    role,
    animationState: 'idle',
    isUserControlled,
  };
}

export function createMatch(config: MatchConfig): MatchState {
  const homeTeamId = config.homeTeamId;
  const awayTeamId = config.awayTeamId;
  const court = DEFAULT_COURT;
  const quarter = 1;
  const clockSeconds = config.quarterLengthSeconds;

  // Formación inicial: equipo local a la izquierda (ataque hacia x=280),
  // equipo visitante a la derecha (ataque hacia x=0).
  const homeSlots: Array<{ role: PlayerRole; number: number; pos: { x: number; y: number } }> = [
    { role: 'PG', number: 1, pos: { x: 110, y: 60 } },
    { role: 'SG', number: 2, pos: { x: 110, y: 90 } },
    { role: 'SF', number: 3, pos: { x: 85, y: 75 } },
    { role: 'PF', number: 4, pos: { x: 72, y: 60 } },
    { role: 'C', number: 5, pos: { x: 122, y: 75 } },
  ];
  const awaySlots: Array<{ role: PlayerRole; number: number; pos: { x: number; y: number } }> = [
    { role: 'PG', number: 1, pos: { x: 170, y: 60 } },
    { role: 'SG', number: 2, pos: { x: 170, y: 90 } },
    { role: 'SF', number: 3, pos: { x: 195, y: 75 } },
    { role: 'PF', number: 4, pos: { x: 208, y: 60 } },
    { role: 'C', number: 5, pos: { x: 158, y: 75 } },
  ];

  const homePlayers = homeSlots.map((s, i) =>
    makePlayer(
      `home-${i}`,
      homeTeamId,
      s.number,
      s.role,
      s.pos,
      DEFAULT_ATTRIBUTES,
      i === 0, // el base local es el jugador controlado por el usuario
    ),
  );
  const awayPlayers = awaySlots.map((s, i) =>
    makePlayer(`away-${i}`, awayTeamId, s.number, s.role, s.pos, DEFAULT_ATTRIBUTES, false),
  );

  const players = [...homePlayers, ...awayPlayers];
  const controlledPlayerId = homePlayers[0].id;
  const ballOwner = controlledPlayerId;

  const ball: BallState = {
    position: { x: players[0].position.x, y: players[0].position.y },
    height: 0,
    velocity: { x: 0, y: 0 },
    ownerId: ballOwner,
    state: 'held',
  };

  const statistics: MatchStatistics = {
    home: emptyTeamStats(),
    away: emptyTeamStats(),
  };

  const events: MatchEvent[] = [
    {
      id: 'evt-0',
      timestamp: 0,
      type: 'tipoff',
      teamId: homeTeamId,
      playerId: controlledPlayerId,
      description: 'Inicio del partido: salto inicial',
    },
  ];

  const snapshot: MatchSnapshot = {
    phase: 'tipoff' as MatchPhase,
    quarter,
    clockSeconds,
    score: { home: 0, away: 0 },
    possessionTeamId: homeTeamId,
    players,
    ball,
    controlledPlayerId,
    statistics,
    events,
    sequence: 0,
  };

  return { snapshot, version: 1 };
}
