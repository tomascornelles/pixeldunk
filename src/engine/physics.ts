/**
 * PixelDunk — Física de movimiento y colisiones del motor.
 *
 * Módulo puro: no depende de React ni Phaser. Implementa aceleración,
 * velocidad máxima por atributo `speed`, fricción, límites de pista y
 * colisiones suaves jugador-jugador.
 */

import {
  Vec2,
  CourtGeometry,
  PlayerState,
  PlayerAttributes,
} from './types';

export const PLAYER_RADIUS = 6;
export const BASE_MAX_SPEED = 150; // unidades/segundo con speed = 100
export const ACCEL = 1400; // capacidad de respuesta del steering
export const DAMPING = 8; // fricción por segundo sin entrada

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
  centerLine: { start: { x: 140, y: 0 }, end: { x: 280, y: 150 } },
  paint: {
    local: { min: { x: 0, y: 58 }, max: { x: 52, y: 92 } },
    visitor: { min: { x: 228, y: 58 }, max: { x: 280, y: 92 } },
  },
  restrictedArea: {
    local: { center: { x: 0, y: 75 }, radius: 12 },
    visitor: { center: { x: 280, y: 75 }, radius: 12 },
  },
};

/** Velocidad máxima de un jugador según su atributo speed (1-100). */
export function maxSpeedFor(attributes: PlayerAttributes): number {
  return (BASE_MAX_SPEED * attributes.speed) / 100;
}

export function normalize(v: Vec2): Vec2 {
  const m = Math.hypot(v.x, v.y);
  if (m < 1e-6) return { x: 0, y: 0 };
  return { x: v.x / m, y: v.y / m };
}

export function clampToCourt(pos: Vec2, court: CourtGeometry): Vec2 {
  // Fallback a DEFAULT_COURT.bounds si court.bounds no está definido.
  // DEFAULT_COURT.bounds = { min: { x: 0, y: 0 }, max: { x: 280, y: 150 } }
  const bounds = court.bounds ?? DEFAULT_COURT.bounds;
  return {
    x: Math.min(Math.max(pos.x, bounds.min.x), bounds.max.x),
    y: Math.min(Math.max(pos.y, bounds.min.y), bounds.max.y),
  };
}

export interface MovementInput {
  /** Dirección deseada normalizada (x, y en -1..1). */
  dir: Vec2;
  /** Si el jugador intenta moverse este frame. */
  active: boolean;
}

export function movePlayer(
  player: PlayerState,
  input: MovementInput,
  dt: number,
  court: CourtGeometry,
): PlayerState {
  const maxSpd = maxSpeedFor(player.attributes);
  let vx = player.velocity.x;
  let vy = player.velocity.y;

  if (input.active) {
    const desiredX = input.dir.x * maxSpd;
    const desiredY = input.dir.y * maxSpd;
    // Steering hacia la velocidad deseada.
    vx += (desiredX - vx) * ACCEL * dt;
    vy += (desiredY - vy) * ACCEL * dt;
  } else {
    // Desaceleración cuando no hay entrada.
    const damp = 1 - DAMPING * dt;
    vx *= Math.max(damp, 0);
    vy *= Math.max(damp, 0);
  }

  let nx = player.position.x + vx * dt;
  let ny = player.position.y + vy * dt;
  const clamped = clampToCourt({ x: nx, y: ny }, court);

  // Al chocar contra un muro, anular velocidad en ese eje.
  if (clamped.x !== nx) vx = 0;
  if (clamped.y !== ny) vy = 0;

  const speed = Math.hypot(vx, vy);
  const facing = speed > 0.05 ? normalize({ x: vx, y: vy }) : player.facing;

  return {
    ...player,
    position: clamped,
    velocity: { x: vx, y: vy },
    facing,
    animationState: speed > 0.5 ? 'running' : 'idle',
  };
}

/** Resuelve colisiones jugador-jugador empujando suavemente los solapamientos. */
export function resolvePlayerCollisions(
  players: PlayerState[],
  court: CourtGeometry,
): PlayerState[] {
  const result = players.map((p) => ({ ...p }));
  const iterations = 3;
  for (let it = 0; it < iterations; it++) {
    for (let i = 0; i < result.length; i++) {
      for (let j = i + 1; j < result.length; j++) {
        const a = result[i];
        const b = result[j];
        const dx = b.position.x - a.position.x;
        const dy = b.position.y - a.position.y;
        const dist = Math.hypot(dx, dy);
        const minDist = PLAYER_RADIUS * 2;
        if (dist > 0 && dist < minDist) {
          const overlap = (minDist - dist) / 2;
          const nx = dx / dist;
          const ny = dy / dist;
          result[i].position.x -= nx * overlap;
          result[i].position.y -= ny * overlap;
          result[j].position.x += nx * overlap;
          result[j].position.y += ny * overlap;
        }
      }
    }
    for (let i = 0; i < result.length; i++) {
      result[i].position = clampToCourt(result[i].position, court);
    }
  }
  return result;
}