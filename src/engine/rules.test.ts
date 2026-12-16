/**
 * PixelDunk — Pruebas de reglas (rules.test.ts).
 *
 * Verifica puntuación 2/3, cronómetro, cuartos, prórroga, final,
 * cambios de posesión y rebotes ofensivos/defensivos.
 */

import {
  tickClock,
  startNextQuarter,
  applyBallOutcome,
  otherTeam,
  isHome,
} from './rules';
import type { WorkingMatch } from './simulation';
import type {
  TeamStatistics,
  BallState,
  PlayerState,
  CourtGeometry,
} from './types';
import { DEFAULT_COURT } from './createMatch';

function emptyStats(): TeamStatistics {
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

const homeId = 'home';
const awayId = 'away';

function makeWM(overrides: Partial<WorkingMatch> = {}): WorkingMatch {
  const ball: BallState = {
    position: { x: 140, y: 75 },
    height: 0,
    velocity: { x: 0, y: 0 },
    ownerId: null,
    state: 'loose',
  };
  const capturer: PlayerState = {
    id: 'cap-1',
    teamId: homeId,
    number: 5,
    position: { x: 20, y: 75 },
    velocity: { x: 0, y: 0 },
    facing: { x: 1, y: 0 },
    attributes: { shooting: 75, speed: 75, passing: 75, defense: 75, dunk: 75, rebound: 75 },
    role: 'C',
    animationState: 'idle',
    isUserControlled: false,
  };
  return {
    players: [capturer],
    ball,
    phase: 'playing',
    quarter: 1,
    clockSeconds: 10,
    quarterLengthSeconds: 10,
    score: { home: 0, away: 0 },
    statistics: { home: emptyStats(), away: emptyStats() },
    possessionTeamId: homeId,
    controlledPlayerId: 'cap-1',
    homeTeamId: homeId,
    awayTeamId: awayId,
    court: DEFAULT_COURT,
    paused: false,
    events: [],
    sequence: 0,
    lastShootingTeamId: null,
    movement: new Map(),
    reboundIntents: new Set(),
    stealIntents: new Set(),
    blockIntents: new Set(),
    seed: 1,
    ...overrides,
  };
}

describe('reglas de equipo y lado', () => {
  it('otherTeam devuelve el equipo contrario', () => {
    expect(otherTeam(homeId, homeId, awayId)).toBe(awayId);
    expect(otherTeam(awayId, homeId, awayId)).toBe(homeId);
  });

  it('isHome identifica al equipo local', () => {
    expect(isHome(homeId, homeId)).toBe(true);
    expect(isHome(awayId, homeId)).toBe(false);
  });
});

describe('puntuación y posesión', () => {
  it('canasta de 2 puntos suma al equipo local y cambia la posesión', () => {
    const w = makeWM({
      ball: { ...makeWM().ball, state: 'shot', ownerId: 'cap-1' },
    });
    applyBallOutcome(w, {
      type: 'shotResolved',
      made: true,
      points: 2,
      scoringTeamId: homeId,
    });
    expect(w.score.home).toBe(2);
    expect(w.possessionTeamId).toBe(awayId);
    expect(w.statistics.home.points).toBe(2);
    expect(w.statistics.home.fieldGoalsMade).toBe(1);
    expect(w.statistics.home.fieldGoalsAttempted).toBe(1);
    expect(w.statistics.home.assists).toBe(1);
  });

  it('canasta de 3 puntos suma 3 y contabiliza triple', () => {
    const w = makeWM();
    applyBallOutcome(w, {
      type: 'shotResolved',
      made: true,
      points: 3,
      scoringTeamId: awayId,
    });
    expect(w.score.away).toBe(3);
    expect(w.statistics.away.points).toBe(3);
    expect(w.statistics.away.threePointersMade).toBe(1);
    expect(w.statistics.away.threePointersAttempted).toBe(1);
  });

  it('fallo deja el balón suelto y la posesión en disputa', () => {
    const w = makeWM();
    applyBallOutcome(w, {
      type: 'shotResolved',
      made: false,
      points: 2,
      scoringTeamId: homeId,
    });
    expect(w.ball.state).toBe('loose');
    expect(w.possessionTeamId).toBeNull();
    expect(w.statistics.home.fieldGoalsAttempted).toBe(1);
  });

  it('pase interceptado cambia la posesión al interceptor y roba', () => {
    const w = makeWM({
      possessionTeamId: awayId,
      ball: { ...makeWM().ball, state: 'pass', ownerId: 'cap-1' },
    });
    applyBallOutcome(w, {
      type: 'passIntercepted',
      interceptorId: 'cap-1',
    });
    expect(w.possessionTeamId).toBe(homeId);
    expect(w.statistics.home.steals).toBe(1);
    expect(w.ball.state).toBe('loose');
  });
});

describe('rebotes', () => {
  it('rebote ofensivo incrementa offensiveRebounds y mantiene posesión al equipo atacante', () => {
    const w = makeWM({ lastShootingTeamId: homeId });
    applyBallOutcome(w, {
      type: 'reboundCaptured',
      capturerId: 'cap-1',
    });
    expect(w.possessionTeamId).toBe(homeId);
    expect(w.statistics.home.rebounds).toBe(1);
    expect(w.statistics.home.offensiveRebounds).toBe(1);
    expect(w.statistics.home.defensiveRebounds).toBe(0);
    expect(w.ball.state).toBe('held');
    expect(w.ball.ownerId).toBe('cap-1');
  });

  it('rebote defensivo incrementa defensiveRebounds', () => {
    const w = makeWM({ lastShootingTeamId: awayId });
    applyBallOutcome(w, {
      type: 'reboundCaptured',
      capturerId: 'cap-1',
    });
    expect(w.statistics.home.defensiveRebounds).toBe(1);
    expect(w.statistics.home.offensiveRebounds).toBe(0);
  });
});

describe('cronómetro y cuartos', () => {
  it('el reloj avanza y no termina el cuarto mientras quede tiempo', () => {
    const w = makeWM({ clockSeconds: 5, phase: 'playing', quarter: 1 });
    tickClock(w, 1);
    expect(w.clockSeconds).toBe(4);
    expect(w.phase).toBe('playing');
  });

  it('al llegar el reloj a 0 en el cuarto 1 pasa a quarterBreak', () => {
    const w = makeWM({ clockSeconds: 0.5, phase: 'playing', quarter: 1 });
    tickClock(w, 1);
    expect(w.clockSeconds).toBe(0);
    expect(w.phase).toBe('quarterBreak');
    expect(w.clockSeconds).toBe(0.5);
  });

  it('tras el descanso se inicia el siguiente cuarto con el reloj reestablecido', () => {
    const w = makeWM({ phase: 'quarterBreak', clockSeconds: 0, quarter: 1 });
    startNextQuarter(w);
    expect(w.phase).toBe('playing');
    expect(w.quarter).toBe(2);
    expect(w.clockSeconds).toBe(10);
  });

  it('cuarto 2 termina en halftime', () => {
    const w = makeWM({ clockSeconds: 0.5, phase: 'playing', quarter: 2 });
    tickClock(w, 1);
    expect(w.phase).toBe('halftime');
  });

  it('cuarto 4 sin empate termina en final', () => {
    const w = makeWM({
      phase: 'playing',
      quarter: 4,
      clockSeconds: 0.5,
      score: { home: 10, away: 8 },
    });
    tickClock(w, 1);
    expect(w.phase).toBe('final');
  });

  it('cuarto 4 empatado entra en prórroga', () => {
    const w = makeWM({
      phase: 'playing',
      quarter: 4,
      clockSeconds: 0.5,
      score: { home: 10, away: 10 },
    });
    tickClock(w, 1);
    expect(w.phase).toBe('overtime');
    expect(w.quarter).toBe(5);
  });
});
