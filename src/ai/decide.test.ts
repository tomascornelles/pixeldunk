/**
 * PixelDunk — Pruebas de `decideIntents` (IA de baloncesto).
 *
 * Cubre el contrato de Fase 1:
 *  - No hay intenciones para el jugador controlado por el usuario.
 *  - Con 10 jugadores se generan intenciones para los otros 9.
 *  - En posesión de home aparece al menos una intención ofensiva.
 *  - Con balón suelto aparece REBOUND.
 *  - hard genera más intenciones defensivas/agresivas que easy.
 *  - Comportamiento determinista con la misma semilla.
 *
 * Ejecutar: npx vitest run src/ai/decide.test.ts
 */

import { describe, it, expect } from 'vitest';
import { decideIntents } from './decide';
import type {
  MatchSnapshot,
  Intent,
  PlayerState,
  BallState,
  Difficulty,
  MatchStatistics,
  TeamStatistics,
} from '../engine/types';

// ---------------------------------------------------------------------------
// Helpers de construcción de snapshots de prueba
// ---------------------------------------------------------------------------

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

function createPlayer(
  id: string,
  teamId: string,
  position: { x: number; y: number },
  isUserControlled = false,
  attributesOverride?: Partial<{
    shooting: number;
    defense: number;
    passing: number;
  }>,
): PlayerState {
  return {
    id,
    teamId,
    number: parseInt(id.split('_')[1], 10) + 1,
    position,
    velocity: { x: 0, y: 0 },
    facing: { x: 1, y: 0 },
    attributes: {
      shooting: 70,
      speed: 70,
      passing: 70,
      defense: 70,
      dunk: 70,
      rebound: 70,
      ...attributesOverride,
    },
    role: 'PG',
    animationState: 'idle',
    isUserControlled,
  };
}

function createSnapshot(overrides: {
  possessionTeamId: string | null;
  ballOwnerId: string | null;
  ballState: BallState['state'];
  controlledPlayerId: string | null;
  userTeamId: string;
  sequence?: number;
}): MatchSnapshot {
  const { possessionTeamId, ballOwnerId, ballState, controlledPlayerId, userTeamId, sequence = 0 } = overrides;

  const homePlayers: PlayerState[] = [];
  const awayPlayers: PlayerState[] = [];

  // 5 jugadores home
  for (let i = 0; i < 5; i++) {
    homePlayers.push(
      createPlayer(
        `home_${i}`,
        'home',
        { x: 10 + i * 12, y: 20 },
        controlledPlayerId === `home_${i}` && userTeamId === 'home',
      ),
    );
  }

  // 5 jugadores away
  for (let i = 0; i < 5; i++) {
    awayPlayers.push(
      createPlayer(
        `away_${i}`,
        'away',
        { x: 88 - i * 12, y: 30 },
        controlledPlayerId === `away_${i}` && userTeamId === 'away',
      ),
    );
  }

  const ball: BallState = {
    position: { x: 20, y: 25 },
    height: 0,
    velocity: { x: 0, y: 0 },
    ownerId: ballOwnerId,
    state: ballState,
  };

  return {
    phase: 'playing',
    quarter: 1,
    clockSeconds: 600,
    score: { home: 0, away: 0 },
    possessionTeamId,
    players: [...homePlayers, ...awayPlayers],
    ball,
    controlledPlayerId,
    statistics: {
      home: emptyTeamStats(),
      away: emptyTeamStats(),
    },
    events: [],
    sequence,
  };
}

const OFFENSIVE_TYPES: Intent['type'][] = [
  'PASS_TO',
  'SHOOT_AT',
  'CUT',
  'MOVE_TO',
  'SCREEN',
];

const DEFENSIVE_AGGRESSIVE_TYPES: Intent['type'][] = ['DEFEND', 'STEAL', 'BLOCK'];

// Generador de números aleatorios determinista para pruebas.
function fixedRng(value: number): () => number {
  return () => value;
}

// ---------------------------------------------------------------------------
// Pruebas
// ---------------------------------------------------------------------------

describe('decideIntents', () => {
  it('no devuelve intenciones para el jugador controlado por el usuario', () => {
    const snapshot = createSnapshot({
      possessionTeamId: 'home',
      ballOwnerId: 'home_1',
      ballState: 'held',
      controlledPlayerId: 'home_0',
      userTeamId: 'home',
      sequence: 0,
    });

    const intents = decideIntents(snapshot, 'normal', fixedRng(0.5));

    for (const intent of intents) {
      const playerId =
        'playerId' in intent
          ? intent.playerId
          : 'passerId' in intent
            ? intent.passerId
            : intent.playerId;
      expect(playerId).not.toBe('home_0');
    }
  });

  it('con 10 jugadores devuelve intenciones para los otros 9', () => {
    const snapshot = createSnapshot({
      possessionTeamId: 'home',
      ballOwnerId: 'home_1',
      ballState: 'held',
      controlledPlayerId: 'home_0',
      userTeamId: 'home',
      sequence: 0,
    });

    const intents = decideIntents(snapshot, 'normal', fixedRng(0.5));
    expect(intents.length).toBe(9);
  });

  it('en posesión de home aparece al menos una intención ofensiva', () => {
    const snapshot = createSnapshot({
      possessionTeamId: 'home',
      ballOwnerId: 'home_1',
      ballState: 'held',
      controlledPlayerId: 'home_0',
      userTeamId: 'home',
      sequence: 0,
    });

    const intents = decideIntents(snapshot, 'normal', fixedRng(0.3));
    const hasOffensive = intents.some(i => OFFENSIVE_TYPES.includes(i.type));
    expect(hasOffensive).toBe(true);
  });

  it('con balón suelto aparece REBOUND', () => {
    const snapshot = createSnapshot({
      possessionTeamId: 'home',
      ballOwnerId: null,
      ballState: 'loose',
      controlledPlayerId: 'home_0',
      userTeamId: 'home',
      sequence: 0,
    });

    const intents = decideIntents(snapshot, 'normal', fixedRng(0.5));
    const hasRebound = intents.some(i => i.type === 'REBOUND');
    expect(hasRebound).toBe(true);
  });

  it('hard genera más intenciones defensivas/agresivas que easy en el mismo snapshot', () => {
    const snapshot = createSnapshot({
      possessionTeamId: 'away', // El rival tiene el balón → defensa para home
      ballOwnerId: 'away_1',
      ballState: 'held',
      controlledPlayerId: 'home_0',
      userTeamId: 'home',
      sequence: 0, // Ambos deciden (0 % intervalo === 0)
    });

    // rng = 0.2: easy no roba (0.2 > 0.10*0.7=0.07), hard sí (0.2 < 0.40*0.7=0.28)
    const rngValue = 0.2;

    const easyIntents = decideIntents(snapshot, 'easy', fixedRng(rngValue));
    const hardIntents = decideIntents(snapshot, 'hard', fixedRng(rngValue));

    const easyDefensiveCount = easyIntents.filter(i =>
      DEFENSIVE_AGGRESSIVE_TYPES.includes(i.type),
    ).length;
    const hardDefensiveCount = hardIntents.filter(i =>
      DEFENSIVE_AGGRESSIVE_TYPES.includes(i.type),
    ).length;

    expect(hardDefensiveCount).toBeGreaterThan(easyDefensiveCount);
  });

  it('comportamiento determinista con la misma semilla', () => {
    const snapshot = createSnapshot({
      possessionTeamId: 'home',
      ballOwnerId: 'home_2',
      ballState: 'held',
      controlledPlayerId: 'home_0',
      userTeamId: 'home',
      sequence: 0,
    });

    const rng = fixedRng(0.618);
    const result1 = decideIntents(snapshot, 'hard', rng);
    const result2 = decideIntents(snapshot, 'hard', fixedRng(0.618));

    expect(result1).toEqual(result2);
  });

  it('easy no devuelve intenciones cuando no le toca decidir (sequence gate)', () => {
    const snapshot = createSnapshot({
      possessionTeamId: 'home',
      ballOwnerId: 'home_1',
      ballState: 'held',
      controlledPlayerId: 'home_0',
      userTeamId: 'home',
      sequence: 1, // 1 % 30 !== 0 → easy no decide
    });

    const easyIntents = decideIntents(snapshot, 'easy', fixedRng(0.5));
    expect(easyIntents.length).toBe(0);

    const hardIntents = decideIntents(snapshot, 'hard', fixedRng(0.5));
    expect(hardIntents.length).toBeGreaterThan(0);
  });
});
