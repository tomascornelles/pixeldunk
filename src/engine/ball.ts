/**
 * PixelDunk — Simulación del balón.
 *
 * Módulo puro. Gestiona los estados held / pass / shot / loose:
 *  - held: sigue al poseedor.
 *  - pass: viaja hacia el receptor; puede ser interceptado por la defensa.
 *  - shot: viaja hacia el aro atacado; se resuelve en acierto/fallo según
 *    atributo shooting y distancia al aro.
 *  - loose: rueda con fricción y puede ser capturado (rebote).
 */

import {
  Vec2,
  CourtGeometry,
  BallState,
  PlayerState,
  PlayerAttributes,
} from './types';
import { normalize, clampToCourt } from './physics';

export const BALL_RADIUS = 3;
export const PASS_SPEED = 260; // unidades/segundo
export const SHOT_SPEED = 360; // unidades/segundo
export const LOOSE_FRICTION = 7; // por segundo
export const CAPTURE_RADIUS = 15; // distancia para capturar balón suelto
export const INTERCEPT_RADIUS = 14; // distancia para intentar interceptar pase

/** Resultado interno de una actualización del balón (no parte de BallState). */
export type BallOutcome =
  | { type: 'none' }
  | { type: 'passCompleted'; receiverId: string }
  | { type: 'passIntercepted'; interceptorId: string }
  | {
      type: 'shotResolved';
      made: boolean;
      points: number;
      scoringTeamId: string;
    }
  | { type: 'reboundCaptured'; capturerId: string };

function dist(a: Vec2, b: Vec2): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}

function findPlayer(players: PlayerState[], id: string): PlayerState | undefined {
  return players.find((p) => p.id === id);
}

/** Posición del aro que un equipo ataca (home ataca x=280, away ataca x=0). */
export function attackHoopPosition(
  teamId: string,
  homeTeamId: string,
  court: CourtGeometry,
): Vec2 {
  const attackingAway = teamId !== homeTeamId;
  // home hoop (court.hoop) está en x=0; el aro visitante es el espejo en x=280.
  const homeHoop = court.hoop.position;
  const maxX = court.bounds.max.x;
  const visitorHoop: Vec2 = { x: maxX - homeHoop.x, y: homeHoop.y };
  return attackingAway ? visitorHoop : homeHoop;
}

/** Distancia desde una posición al aro que ataca el equipo. */
export function distanceToAttackHoop(
  teamId: string,
  homeTeamId: string,
  pos: Vec2,
  court: CourtGeometry,
): number {
  return dist(pos, attackHoopPosition(teamId, homeTeamId, court));
}

/** Indica si un lanzamiento desde `pos` vale 3 puntos (fuera del arco de 3). */
export function isThreePoints(
  teamId: string,
  homeTeamId: string,
  pos: Vec2,
  court: CourtGeometry,
): boolean {
  const d = distanceToAttackHoop(teamId, homeTeamId, pos, court);
  return d > court.threePointLine.radius;
}

/**
 * Avanza el balón un paso. `rng` es un generador determinista [0,1).
 * Devuelve el nuevo balón y, si aplica, un resultado de acción.
 */
export function updateBall(
  ball: BallState,
  players: PlayerState[],
  homeTeamId: string,
  dt: number,
  court: CourtGeometry,
  rng: () => number,
): { ball: BallState; outcome: BallOutcome } {
  switch (ball.state) {
    case 'held':
      return updateHeld(ball, players, dt, court);
    case 'pass':
      return updatePass(ball, players, homeTeamId, dt, court, rng);
    case 'shot':
      return updateShot(ball, players, homeTeamId, dt, court, rng);
    case 'loose':
      return updateLoose(ball, players, dt, court, rng);
  }
  return { ball, outcome: { type: 'none' } };
}

function updateHeld(
  ball: BallState,
  players: PlayerState[],
  dt: number,
  _court: CourtGeometry,
): { ball: BallState; outcome: BallOutcome } {
  const owner = findPlayer(players, ball.ownerId ?? '');
  if (!owner) {
    // Dueño desaparecido: se suelta el balón.
    return {
      ball: { ...ball, ownerId: null, state: 'loose', height: 0 },
      outcome: { type: 'none' },
    };
  }
  // El balón va un poco delante del poseedor.
  const offsetX = owner.facing.x * 10;
  const offsetY = owner.facing.y * 10;
  return {
    ball: {
      ...ball,
      position: { x: owner.position.x + offsetX, y: owner.position.y + offsetY },
      height: 0,
      velocity: { x: 0, y: 0 },
    },
    outcome: { type: 'none' },
  };
}

function updatePass(
  ball: BallState,
  players: PlayerState[],
  homeTeamId: string,
  dt: number,
  court: CourtGeometry,
  rng: () => number,
): { ball: BallState; outcome: BallOutcome } {
  // El objetivo del pase se almacena en la posición hacia la que viaja;
  // usamos la velocidad para movernos y la posición del receptor para capturar.
  const receiver = ball.ownerId ? findPlayer(players, ball.ownerId) : undefined;
  // Durante un pase ownerId es null; el receptor lo trazamos por la posición objetivo.
  // Para saber el punto objetivo usamos la dirección de velocidad normalizada * distancia,
  // pero más simple: almacenamos el target en ball.position como punto de llegada y
  // velocidad como dirección. Aquí nos movemos hacia adelante.
  let { position, velocity } = ball;
  const nextX = position.x + velocity.x * dt;
  const nextY = position.y + velocity.y * dt;
  const nextPos = clampToCourt({ x: nextX, y: nextY }, court);

  // ¿Ha llegado cerca del receptor? Necesitamos saber quién es el receptor.
  // Lo guardamos temporalmente: buscamos el jugador más cercano en la dirección del pase
  // del equipo poseedor. Simplificación: el receptor es el jugador del mismo equipo más
  // cercano al punto de llegada.
  const passerTeam = ball.ownerId
    ? findPlayer(players, ball.ownerId)?.teamId
    : null;

  // Buscar candidato a receptor cerca del punto de llegada (mismo equipo, no el pasador).
  let bestReceiver: PlayerState | undefined;
  let bestDist = CAPTURE_RADIUS;
  for (const p of players) {
    if (!passerTeam || p.teamId !== passerTeam) continue;
    if (ball.ownerId && p.id === ball.ownerId) continue;
    const d = dist(nextPos, p.position);
    if (d < bestDist) {
      bestDist = d;
      bestReceiver = p;
    }
  }

  if (bestReceiver && bestDist <= CAPTURE_RADIUS) {
    return {
      ball: {
        ...ball,
        position: bestReceiver.position,
        ownerId: bestReceiver.id,
        state: 'held',
        velocity: { x: 0, y: 0 },
        height: 0,
      },
      outcome: { type: 'passCompleted', receiverId: bestReceiver.id },
    };
  }

  // Interceptación: defensa cercana a la trayectoria del balón.
  for (const p of players) {
    if (passerTeam && p.teamId === passerTeam) continue;
    if (dist(nextPos, p.position) <= INTERCEPT_RADIUS) {
      const prob = p.attributes.defense / 100;
      if (rng() < prob) {
        return {
          ball: {
            ...ball,
            position: nextPos,
            ownerId: null,
            state: 'loose',
            velocity: { x: 0, y: 0 },
            height: 0,
          },
          outcome: {
            type: 'passIntercepted',
            interceptorId: p.id,
          },
        };
      }
    }
  }

  // Seguir volando; si se sale de pista o se detiene, se suelta.
  const speed = Math.hypot(velocity.x, velocity.y);
  if (speed < 5) {
    return {
      ball: { ...ball, position: nextPos, ownerId: null, state: 'loose', velocity: { x: 0, y: 0 } },
      outcome: { type: 'none' },
    };
  }
  return {
    ball: { ...ball, position: nextPos, velocity },
    outcome: { type: 'none' },
  };
}

function updateShot(
  ball: BallState,
  players: PlayerState[],
  homeTeamId: string,
  dt: number,
  court: CourtGeometry,
  rng: () => number,
): { ball: BallState; outcome: BallOutcome } {
  const shooter = ball.ownerId ? findPlayer(players, ball.ownerId) : undefined;
  const target = attackHoopPosition(
    shooter ? shooter.teamId : homeTeamId,
    homeTeamId,
    court,
  );
  const dir = normalize({ x: target.x - ball.position.x, y: target.y - ball.position.y });
  const nextX = ball.position.x + dir.x * SHOT_SPEED * dt;
  const nextY = ball.position.y + dir.y * SHOT_SPEED * dt;
  const nextPos = clampToCourt({ x: nextX, y: nextY }, court);
  const d = dist(nextPos, target);

  // Altura simulada del arco (solo visual; no afecta lógica).
  const height = Math.sin((d / SHOT_SPEED) * 3) * 6;

  if (d < 6 && shooter) {
    // Resolución del lanzamiento.
    const shotDist = dist(shooter.position, target);
    const three = shotDist > court.threePointLine.radius;
    let prob = shooter.attributes.shooting / 100;
    if (shotDist <= 25) {
      // Tiro cerca del aro (layup): casi automático.
      prob = Math.min(1, prob + 0.4);
    } else if (shooter.attributes.shooting < 100) {
      // Distancia penaliza a los tiradores no perfectos.
      prob *= Math.max(0.4, 1 - 0.5 * (shotDist / 140));
    }
    const made = rng() < prob;
    const points = three ? 3 : 2;

    return {
      ball: {
        ...ball,
        position: target,
        ownerId: null,
        state: 'loose',
        velocity: { x: 0, y: 0 },
        height: 0,
      },
      outcome: {
        type: 'shotResolved',
        made,
        points,
        scoringTeamId: shooter.teamId,
      },
    };
  }

  return {
    ball: { ...ball, position: nextPos, velocity: dir, height },
    outcome: { type: 'none' },
  };
}

function updateLoose(
  ball: BallState,
  players: PlayerState[],
  dt: number,
  _court: CourtGeometry,
  rng: () => number,
): { ball: BallState; outcome: BallOutcome } {
  let vx = ball.velocity.x;
  let vy = ball.velocity.y;
  const damp = 1 - LOOSE_FRICTION * dt;
  vx *= Math.max(damp, 0);
  vy *= Math.max(damp, 0);
  let nx = ball.position.x + vx * dt;
  let ny = ball.position.y + vy * dt;
  const clamped = clampToCourt({ x: nx, y: ny }, ball.position); // bounds clamped below
  // Clamp a pista usando bounds del court (necesitamos court; aquí usamos posición si no hay bounds).
  // updateLoose recibe court; usémoslo.
  const { bounds } = _court;
  const pos = {
    x: Math.min(Math.max(clamped.x, bounds.min.x), bounds.max.x),
    y: Math.min(Math.max(clamped.y, bounds.min.y), bounds.max.y),
  };
  if (pos.x !== nx) vx = 0;
  if (pos.y !== ny) vy = 0;

  // Captura por el jugador más cercano (rebote).
  const speed = Math.hypot(vx, vy);
  let best: PlayerState | undefined;
  let bestDist = CAPTURE_RADIUS;
  for (const p of players) {
    const d = dist(pos, p.position);
    if (d < bestDist) {
      bestDist = d;
      best = p;
    }
  }
  if (best && speed < 40) {
    const prob = best.attributes.rebound / 100;
    if (rng() < prob || bestDist < 6) {
      return {
        ball: {
          ...ball,
          position: pos,
          ownerId: best.id,
          state: 'held',
          velocity: { x: 0, y: 0 },
          height: 0,
        },
        outcome: { type: 'reboundCaptured', capturerId: best.id },
      };
    }
  }

  return {
    ball: { ...ball, position: pos, velocity: { x: vx, y: vy } },
    outcome: { type: 'none' },
  };
}
