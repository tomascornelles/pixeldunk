/**
 * PixelDunk — Reglas del partido.
 *
 * Módulo puro. Gestiona el cronómetro, cuartos, prórrogas, puntuación
 * (2/3 puntos), cambios de posesión, rebotes ofensivos/defensivos y
 * estadísticas de equipo. Todo se aplica sobre una copia de trabajo mutable.
 */

import {
  CourtGeometry,
  MatchPhase,
  MatchEvent,
  PlayerState,
  BallState,
  MatchStatistics,
  TeamStatistics,
} from './types';
import { BallOutcome } from './ball';

export interface WorkingMatch {
  players: PlayerState[];
  ball: BallState;
  phase: MatchPhase;
  quarter: number;
  clockSeconds: number;
  quarterLengthSeconds: number;
  score: { home: number; away: number };
  statistics: MatchStatistics;
  possessionTeamId: string | null;
  controlledPlayerId: string | null;
  homeTeamId: string;
  awayTeamId: string;
  court: CourtGeometry;
  paused: boolean;
  events: MatchEvent[];
  sequence: number;
  lastShootingTeamId: string | null;
}

const QUARTER_BREAK_SECONDS = 0.5;
const HALFTIME_SECONDS = 1.0;
const OVERTIME_SECONDS = 2.0;

export function otherTeam(
  teamId: string,
  homeTeamId: string,
  awayTeamId: string,
): string {
  return teamId === homeTeamId ? awayTeamId : homeTeamId;
}

export function isHome(teamId: string, homeTeamId: string): boolean {
  return teamId === homeTeamId;
}

function findPlayer(players: PlayerState[], id: string | undefined): PlayerState | undefined {
  if (!id) return undefined;
  return players.find((p) => p.id === id);
}

function teamOf(players: PlayerState[], id: string): string | undefined {
  const p = findPlayer(players, id);
  return p?.teamId;
}

function teamStats(stats: MatchStatistics, teamId: string, homeTeamId: string): TeamStatistics {
  return teamId === homeTeamId ? stats.home : stats.away;
}

function incStat(
  w: WorkingMatch,
  teamId: string,
  key: keyof TeamStatistics,
): void {
  const side = teamId === w.homeTeamId ? 'home' : 'away';
  const t = w.statistics[side];
  w.statistics = {
    ...w.statistics,
    [side]: { ...t, [key]: t[key] + 1 },
  };
}

/** Aplica un resultado del balón (pase/tiro/rebote) al estado. */
export function applyBallOutcome(w: WorkingMatch, outcome: BallOutcome): void {
  switch (outcome.type) {
    case 'none':
      return;
    case 'passCompleted': {
      const receiverTeam = teamOf(w.players, outcome.receiverId);
      if (receiverTeam) w.possessionTeamId = receiverTeam;
      pushEvent(w, {
        type: 'possessionChange',
        playerId: outcome.receiverId,
        teamId: w.possessionTeamId,
        description: 'Pase completado',
      });
      return;
    }
    case 'passIntercepted': {
      const interceptor = findPlayer(w.players, outcome.interceptorId);
      if (interceptor) w.possessionTeamId = interceptor.teamId;
      w.ball = { ...w.ball, ownerId: null, state: 'loose', height: 0 };
      incStat(w, interceptor ? interceptor.teamId : w.homeTeamId, 'steals');
      pushEvent(w, {
        type: 'possessionChange',
        playerId: outcome.interceptorId,
        teamId: w.possessionTeamId,
        description: 'Pase interceptado',
      });
      return;
    }
    case 'shotResolved': {
      w.lastShootingTeamId = outcome.scoringTeamId;
      if (outcome.made) {
        applyScore(w, outcome.points, outcome.scoringTeamId);
        // Tras canasta, el rival saca de banda.
        w.possessionTeamId = otherTeam(
          outcome.scoringTeamId,
          w.homeTeamId,
          w.awayTeamId,
        );
        w.ball = { ...w.ball, ownerId: null, state: 'loose', height: 0 };
      } else {
        // Fallo: balón suelto, se disputa el rebote.
        w.ball = { ...w.ball, ownerId: null, state: 'loose', height: 0 };
        w.possessionTeamId = null; // se define al capturar el rebote
        incStat(w, outcome.scoringTeamId, 'fieldGoalsAttempted');
        pushEvent(w, {
          type: 'possessionChange',
          playerId: undefined,
          teamId: undefined,
          description: 'Fallo de lanzamiento, rebote en disputa',
        });
      }
      return;
    }
    case 'reboundCaptured': {
      const capturer = findPlayer(w.players, outcome.capturerId);
      if (!capturer) return;
      w.ball = {
        ...w.ball,
        ownerId: capturer.id,
        state: 'held',
        position: capturer.position,
        velocity: { x: 0, y: 0 },
        height: 0,
      };
      w.possessionTeamId = capturer.teamId;
      incStat(w, capturer.teamId, 'rebounds');
      const isOffensive = w.lastShootingTeamId === capturer.teamId;
      if (isOffensive) {
        incStat(w, capturer.teamId, 'offensiveRebounds');
        pushEvent(w, {
          type: 'possessionChange',
          playerId: capturer.id,
          teamId: capturer.teamId,
          description: 'Rebote ofensivo',
        });
      } else {
        incStat(w, capturer.teamId, 'defensiveRebounds');
        pushEvent(w, {
          type: 'possessionChange',
          playerId: capturer.id,
          teamId: capturer.teamId,
          description: 'Rebote defensivo',
        });
      }
      return;
    }
  }
}

function applyScore(w: WorkingMatch, points: number, teamId: string): void {
  const isHomeTeam = teamId === w.homeTeamId;
  w.score = isHomeTeam
    ? { home: w.score.home + points, away: w.score.away }
    : { home: w.score.home, away: w.score.away + points };
  const side = isHomeTeam ? 'home' : 'away';
  const t = w.statistics[side];
  const made = t.fieldGoalsMade + 1;
  const att = t.fieldGoalsAttempted + 1;
  let threeMade = t.threePointersMade;
  let threeAtt = t.threePointersAttempted;
  if (points === 3) {
    threeMade += 1;
    threeAtt += 1;
  }
  w.statistics = {
    ...w.statistics,
    [side]: {
      ...t,
      points: t.points + points,
      fieldGoalsMade: made,
      fieldGoalsAttempted: att,
      threePointersMade: threeMade,
      threePointersAttempted: threeAtt,
      assists: t.assists + 1,
    },
  };
  pushEvent(w, {
    type: 'score',
    teamId,
    points,
    description: `Canasta de ${points} puntos`,
  });
}

/** Intento de lanzamiento (contabiliza el intento aunque falle). */
export function registerShotAttempt(w: WorkingMatch, teamId: string, three: boolean): void {
  const side = teamId === w.homeTeamId ? 'home' : 'away';
  const t = w.statistics[side];
  w.statistics = {
    ...w.statistics,
    [side]: {
      ...t,
      fieldGoalsAttempted: t.fieldGoalsAttempted + 1,
      threePointersAttempted: three ? t.threePointersAttempted + 1 : t.threePointersAttempted,
    },
  };
}

/** Avanza el cronómetro y gestiona transiciones de cuarto/prórroga/final. */
export function tickClock(w: WorkingMatch, dt: number): void {
  if (w.paused) return;
  if (w.phase === 'final' || w.phase === 'tipoff') return;

  w.clockSeconds -= dt;

  if (w.clockSeconds > 0) return;

  w.clockSeconds = 0;
  endQuarter(w);
}

function endQuarter(w: WorkingMatch): void {
  const { quarter } = w;
  if (quarter === 1) {
    w.phase = 'quarterBreak';
    w.clockSeconds = QUARTER_BREAK_SECONDS;
    pushEvent(w, { type: 'quarterEnd', description: 'Fin del cuarto 1' });
    return;
  }
  if (quarter === 2) {
    w.phase = 'halftime';
    w.clockSeconds = HALFTIME_SECONDS;
    pushEvent(w, { type: 'quarterEnd', description: 'Fin del segundo cuarto' });
    return;
  }
  if (quarter === 3) {
    w.phase = 'quarterBreak';
    w.clockSeconds = QUARTER_BREAK_SECONDS;
    pushEvent(w, { type: 'quarterEnd', description: 'Fin del tercer cuarto' });
    return;
  }
  if (quarter === 4) {
    if (w.score.home === w.score.away) {
      w.phase = 'overtime';
      w.quarter = 5;
      w.clockSeconds = OVERTIME_SECONDS;
      pushEvent(w, { type: 'overtimeStart', description: 'Empate: prórroga' });
    } else {
      w.phase = 'final';
      pushEvent(w, { type: 'gameEnd', description: 'Fin del partido' });
    }
    return;
  }
  // Prórrogas (quarter >= 5).
  if (w.score.home === w.score.away) {
    w.quarter += 1;
    w.clockSeconds = OVERTIME_SECONDS;
    w.phase = 'overtime';
    pushEvent(w, { type: 'overtimeStart', description: 'Nueva prórroga' });
  } else {
    w.phase = 'final';
    pushEvent(w, { type: 'gameEnd', description: 'Fin del partido' });
  }
}

/** Inicia el siguiente cuarto tras un descanso. */
export function startNextQuarter(w: WorkingMatch): void {
  if (w.phase === 'final') return;
  if (
    w.phase === 'quarterBreak' ||
    w.phase === 'halftime' ||
    w.phase === 'overtime'
  ) {
    if (w.clockSeconds > 0) return; // descanso aún en curso
    w.quarter += 1;
    w.phase = 'playing';
    w.clockSeconds = w.quarterLengthSeconds;
    pushEvent(w, { type: 'quarterStart', description: `Inicio del cuarto ${w.quarter}` });
  }
}

/** Empuja un evento al historial. */
export function pushEvent(
  w: WorkingMatch,
  event: Omit<MatchEvent, 'id' | 'timestamp'>,
): void {
  let seq = w.sequence;
  seq += 1;
  w.sequence = seq;
  w.events.push({
    id: `evt-${seq}`,
    timestamp: w.clockSeconds,
    ...event,
  });
}
