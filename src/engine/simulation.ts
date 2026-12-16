/**
 * PixelDunk — Motor de simulación de partido (Fase 1).
 *
 * Orquesta, en orden: comandos de usuario, intenciones de IA, física de
 * jugadores, balón, reglas y cronómetro. Devuelve un snapshot inmutable
 * sin mutar el estado de entrada. Toda aleatoriedad usa un PRNG
 * (mulberry32) sembrado por la semilla del partido y la secuencia, lo que
 * garantiza determinismo: misma semilla + mismos comandos = mismo resultado.
 */

import { createMatch as createMatchRaw, DEFAULT_COURT } from './createMatch';
import {
  movePlayer,
  resolvePlayerCollisions,
} from './physics';
import { updateBall } from './ball';
import { applyCommand, applyIntent, pushEvent } from './actions';
import {
  tickClock,
  startNextQuarter,
  applyBallOutcome,
  otherTeam,
} from './rules';
import {
  MatchState,
  MatchSnapshot,
  MatchConfig,
  Command,
  Intent,
  CourtGeometry,
  MatchPhase,
  PlayerState,
  BallState,
  MatchStatistics,
} from './types';
import type { MotorSinEstado } from './types';

/** Configuración activa del partido en curso (seteada por createMatch). */
let currentConfig: {
  seed: number;
  quarterLengthSeconds: number;
  homeTeamId: string;
  awayTeamId: string;
  court: CourtGeometry;
} | null = null;

function setCurrentConfig(config: MatchConfig): void {
  currentConfig = {
    seed: config.seed ?? 0,
    quarterLengthSeconds: config.quarterLengthSeconds,
    homeTeamId: config.homeTeamId,
    awayTeamId: config.awayTeamId,
    court: config.courtId ? DEFAULT_COURT : DEFAULT_COURT,
  };
}

/** Estado de trabajo mutable de un paso (no es el snapshot inmutable). */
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
  movement: Map<string, { dir: { x: number; y: number }; active: boolean }>;
  reboundIntents: Set<string>;
  stealIntents: Set<string>;
  blockIntents: Set<string>;
  seed: number;
}

const SEED_PRIME = 2654435761;

/** PRNG mulberry32: determinista, sin dependencias. */
function mulberry32(seed: number): () => number {
  return () => {
    let t = (seed += 0x6d2b79f5) | 0;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + (t ^ (t >>> 7));
    t ^= t >>> 16;
    return (t >>> 0) / 4294967296;
  };
}

function buildWorkingMatch(snap: MatchSnapshot, cfg: {
  seed: number;
  quarterLengthSeconds: number;
  homeTeamId: string;
  awayTeamId: string;
  court: CourtGeometry;
}): WorkingMatch {
  return {
    players: snap.players.map((p) => ({ ...p })),
    ball: { ...snap.ball },
    phase: snap.phase,
    quarter: snap.quarter,
    clockSeconds: snap.clockSeconds,
    quarterLengthSeconds: cfg.quarterLengthSeconds,
    score: { ...snap.score },
    statistics: {
      home: { ...snap.statistics.home },
      away: { ...snap.statistics.away },
    },
    possessionTeamId: snap.possessionTeamId,
    controlledPlayerId: snap.controlledPlayerId,
    homeTeamId: cfg.homeTeamId,
    awayTeamId: cfg.awayTeamId,
    court: cfg.court,
    paused: false,
    events: [...snap.events],
    sequence: snap.sequence,
    lastShootingTeamId: null,
    movement: new Map(),
    reboundIntents: new Set(),
    stealIntents: new Set(),
    blockIntents: new Set(),
    seed: cfg.seed,
  };
}

function buildSnapshot(w: WorkingMatch, previousSequence: number): MatchSnapshot {
  return {
    phase: w.phase,
    quarter: w.quarter,
    clockSeconds: w.clockSeconds,
    score: { ...w.score },
    possessionTeamId: w.possessionTeamId,
    players: w.players,
    ball: { ...w.ball },
    controlledPlayerId: w.controlledPlayerId,
    statistics: {
      home: { ...w.statistics.home },
      away: { ...w.statistics.away },
    },
    events: w.events,
    sequence: previousSequence + 1,
  };
}

/** Crea un partido nuevo (establece la configuración activa para `step`). */
export function createMatch(config: MatchConfig): MatchState {
  setCurrentConfig(config);
  return createMatchRaw(config);
}

/** Avanza la simulación un paso temporal. No muta `state`. */
export function step(
  state: MatchState,
  dt: number,
  commands: readonly Command[],
  intents: readonly Intent[],
): MatchSnapshot {
  const snap = state.snapshot;
  const cfg = currentConfig || {
    seed: 0,
    quarterLengthSeconds: snap.clockSeconds || 600,
    homeTeamId: 'home',
    awayTeamId: 'away',
    court: DEFAULT_COURT,
  };
  const rng = mulberry32(cfg.seed + snap.sequence * SEED_PRIME);

  const w = buildWorkingMatch(snap, cfg);

  // 1. Comandos de usuario.
  for (const command of commands) {
    applyCommand(w, command, rng);
  }
  // 2. Intenciones de la IA.
  for (const intent of intents) {
    applyIntent(w, intent, rng);
  }
  // 3. Todo jugador sin entrada queda quieto este frame.
  for (const p of w.players) {
    if (!w.movement.has(p.id)) {
      w.movement.set(p.id, { dir: { x: 0, y: 0 }, active: false });
    }
  }

  // 4. Física de jugadores.
  const movedPlayers = w.players.map((p) => {
    const input = w.movement.get(p.id) ?? {
      dir: { x: 0, y: 0 },
      active: false,
    };
    return movePlayer(p, input, dt, w.court);
  });
  w.players = resolvePlayerCollisions(movedPlayers, w.court);

  // 5. Balón.
  const { ball, outcome } = updateBall(
    w.ball,
    w.players,
    w.homeTeamId,
    dt,
    w.court,
    rng,
  );
  w.ball = ball;

  // 6. Reglas: resultado del balón (pase/tiro/rebote).
  applyBallOutcome(w, outcome);

  // 7. Cronómetro, cuartos, prórroga y final.
  if (w.phase === 'tipoff') {
    w.phase = 'playing';
    pushEvent(w, {
      type: 'quarterStart',
      description: 'Inicio del partido',
    });
  }
  tickClock(w, dt);
  startNextQuarter(w);

  return buildSnapshot(w, snap.sequence);
}

/** Instancia del contrato `MotorSinEstado`. */
export const motor: MotorSinEstado = {
  createMatch,
  step,
};

// Re-export de tipos del contrato para conveniencia.

