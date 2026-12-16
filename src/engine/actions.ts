/**
 * PixelDunk — Acciones del partido (comandos de usuario e intenciones de IA).
 *
 * Módulo puro. Aplica comandos e intenciones sobre una copia de trabajo mutable
 * del estado (WorkingMatch, definido en simulation.ts). No resuelve física ni
 * balón: solo traduce la entrada del usuario y la IA en cambios de estado
 * inmediatos (movimiento, pase, lanzamiento, selección, pausa, estrategia,
 * robo, rebote, tapón).
 *
 * Toda aleatoriedad usa el `rng` inyectado para mantener la determinismo.
 */

import type { WorkingMatch } from './simulation';
import {
  Vec2,
  CourtGeometry,
  BallState,
  PlayerState,
  Command,
  Intent,
  MatchEvent,
} from './types';
import { normalize, maxSpeedFor } from './physics';

let eventSeq = 0;
export function nextEventId(): string {
  eventSeq += 1;
  return `evt-${eventSeq}`;
}

export function pushEvent(
  w: WorkingMatch,
  event: Omit<MatchEvent, 'id' | 'timestamp'>,
): void {
  const seq = (w.sequence += 1);
  w.events.push({
    id: `evt-${seq}`,
    timestamp: w.clockSeconds,
    ...event,
  });
}

export function findPlayer(players: PlayerState[], id: string): PlayerState | undefined {
  return players.find((p) => p.id === id);
}

export function isControlled(w: WorkingMatch, playerId: string): boolean {
  return w.controlledPlayerId === playerId;
}

export function setMovement(w: WorkingMatch, playerId: string, dir: Vec2, active: boolean): void {
  w.movement.set(playerId, { dir, active });
}

export function clearMovement(w: WorkingMatch, playerId: string): void {
  w.movement.set(playerId, { dir: { x: 0, y: 0 }, active: false });
}

/** Dirección normalizada hacia un objetivo. */
export function dirTo(from: Vec2, to: Vec2): Vec2 {
  return normalize({ x: to.x - from.x, y: to.y - from.y });
}

/** Velocidad máxima de un jugador (atributo speed). */
export function playerMaxSpeed(p: PlayerState): number {
  return maxSpeedFor(p.attributes);
}

const PASS_BASE_SPEED = 260;
const STEAL_REACH = 22;

function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

export function applyCommand(w: WorkingMatch, command: Command, rng: () => number): void {
  switch (command.type) {
    case 'MOVE': {
      const p = findPlayer(w.players, command.playerId);
      if (!p) return;
      if (!isControlled(w, command.playerId)) return;
      const dir = command.direction;
      const mag = Math.hypot(dir.x, dir.y);
      setMovement(w, command.playerId, mag > 0 ? { x: dir.x / mag, y: dir.y / mag } : { x: 0, y: 0 }, mag > 0);
      break;
    }
    case 'PASS': {
      const passer = findPlayer(w.players, w.controlledPlayerId ?? '');
      const receiver = findPlayer(w.players, command.targetId);
      if (!passer || !receiver) break;
      if (w.ball.state !== 'held' || w.ball.ownerId !== passer.id) break;
      if (passer.teamId !== receiver.teamId) break;
      initiatePass(w, passer, receiver.id);
      break;
    }
    case 'SHOOT': {
      const shooter = findPlayer(w.players, command.playerId);
      if (!shooter) break;
      if (w.ball.state !== 'held' || w.ball.ownerId !== command.playerId) break;
      initiateShot(w, shooter);
      break;
    }
    case 'STEAL': {
      attemptSteal(w, command.playerId, command.targetPlayerId, rng);
      break;
    }
    case 'REBOUND': {
      w.reboundIntents.add(command.playerId);
      break;
    }
    case 'BLOCK': {
      w.blockIntents.add(command.playerId);
      break;
    }
    case 'SELECT_PLAYER': {
      w.controlledPlayerId = command.playerId;
      pushEvent(w, {
        type: 'possessionChange',
        playerId: command.playerId,
        description: 'Selección de jugador',
      });
      break;
    }
    case 'PAUSE': {
      w.paused = true;
      break;
    }
    case 'RESUME': {
      w.paused = false;
      break;
    }
    case 'SET_STRATEGY': {
      // Estrategia registrada (sin efecto mecánico directo en Fase 1).
      break;
    }
  }
}

export function applyIntent(w: WorkingMatch, intent: Intent, rng: () => number): void {
  switch (intent.type) {
    case 'MOVE_TO': {
      const p = findPlayer(w.players, intent.playerId);
      if (!p) return;
      setMovement(w, intent.playerId, dirTo(p.position, intent.target), true);
      break;
    }
    case 'PASS_TO': {
      const passer = findPlayer(w.players, intent.passerId);
      const receiver = findPlayer(w.players, intent.targetId);
      if (!passer || !receiver) return;
      if (w.ball.state !== 'held' || w.ball.ownerId !== intent.passerId) return;
      if (passer.teamId !== receiver.teamId) return;
      initiatePass(w, passer, receiver.id);
      break;
    }
    case 'SHOOT_AT': {
      const shooter = findPlayer(w.players, intent.playerId);
      if (!shooter) return;
      if (w.ball.state !== 'held' || w.ball.ownerId !== intent.playerId) return;
      initiateShot(w, shooter);
      break;
    }
    case 'DEFEND': {
      const p = findPlayer(w.players, intent.playerId);
      const target = findPlayer(w.players, intent.targetPlayerId);
      if (!p || !target) return;
      const ideal = {
        x: p.position.x + (target.position.x - p.position.x) * 0.5,
        y: p.position.y + (target.position.y - p.position.y) * 0.5,
      };
      setMovement(w, intent.playerId, dirTo(p.position, ideal), true);
      break;
    }
    case 'STEAL': {
      attemptSteal(w, intent.playerId, intent.targetPlayerId, rng);
      break;
    }
    case 'REBOUND': {
      w.reboundIntents.add(intent.playerId);
      break;
    }
    case 'BLOCK': {
      w.blockIntents.add(intent.playerId);
      break;
    }
    case 'SCREEN': {
      const p = findPlayer(w.players, intent.playerId);
      if (p) clearMovement(w, intent.playerId);
      break;
    }
    case 'CUT': {
      const p = findPlayer(w.players, intent.playerId);
      if (!p) return;
      setMovement(w, intent.playerId, dirTo(p.position, intent.target), true);
      break;
    }
  }
}

/** Inicia un pase: el balón viaja hacia el receptor. */
function initiatePass(w: WorkingMatch, passer: PlayerState, receiverId: string): void {
  const receiver = findPlayer(w.players, receiverId);
  if (!receiver) return;
  const dir = dirTo(passer.position, receiver.position);
  const speed = PASS_BASE_SPEED * (passer.attributes.passing / 100);
  w.ball = {
    ...w.ball,
    state: 'pass',
    ownerId: passer.id,
    position: {
      x: passer.position.x + passer.facing.x * 10,
      y: passer.position.y + passer.facing.y * 10,
    },
    velocity: { x: dir.x * speed, y: dir.y * speed },
    height: 2,
  };
  pushEvent(w, {
    type: 'possessionChange',
    playerId: passer.id,
    description: `Pase de ${passer.number} a ${receiver.number}`,
  });
}

/** Inicia un lanzamiento hacia el aro rival. */
function initiateShot(w: WorkingMatch, shooter: PlayerState): void {
  const target = {
    x: w.court.bounds.max.x - w.court.hoop.position.x,
    y: w.court.hoop.position.y,
  };
  const dir = dirTo(shooter.position, target);
  w.ball = {
    ...w.ball,
    state: 'shot',
    ownerId: shooter.id,
    position: {
      x: shooter.position.x + shooter.facing.x * 10,
      y: shooter.position.y + shooter.facing.y * 10,
    },
    velocity: dir,
    height: 2,
  };
  pushEvent(w, {
    type: 'possessionChange',
    playerId: shooter.id,
    description: `Lanzamiento de ${shooter.number}`,
  });
}

/** Intento de robo: el defensor quita el balón al portador rival. */
function attemptSteal(
  w: WorkingMatch,
  defenderId: string,
  targetPlayerId: string | undefined,
  rng: () => number,
): void {
  const defender = findPlayer(w.players, defenderId);
  if (!defender) return;
  const ballHolder = w.ball.ownerId ? findPlayer(w.players, w.ball.ownerId) : undefined;
  if (!ballHolder || ballHolder.teamId === defender.teamId) return;
  if (w.ball.state !== 'held') return;
  const holder = targetPlayerId ? findPlayer(w.players, targetPlayerId) ?? ballHolder : ballHolder;
  if (dist(defender.position, holder.position) > STEAL_REACH) return;
  const prob = defender.attributes.defense / 100;
  const protect = ballHolder.attributes.passing / 100;
  if (rng() < prob * (1 - protect * 0.5)) {
    w.ball = {
      ...w.ball,
      ownerId: null,
      state: 'loose',
      position: ballHolder.position,
      velocity: { x: 0, y: 0 },
      height: 0,
    };
    w.possessionTeamId = defender.teamId;
    pushEvent(w, {
      type: 'possessionChange',
      playerId: defender.id,
      description: `Robo de ${defender.number}`,
    });
  }
}
