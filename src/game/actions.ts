import { AI, COURT, RULES, THREE_POINT_RADIUS, TIPOFF } from "../core/constants";
import { clamp, dist, dot, normalize, sub, type Vec2 } from "../core/geometry";
import type { BallFlight, MatchState, Player } from "./model";
import { attackBasket, nearestPlayer, opponentOf, playersOf } from "./queries";
import { resolveShot, type ShotResult } from "./shot";

const CENTER: Vec2 = { x: COURT.width / 2, y: COURT.height / 2 };

export function startFlight(state: MatchState, flight: Omit<BallFlight, "from" | "elapsed">): void {
  state.ball.flight = { ...flight, from: { ...state.ball.pos }, elapsed: 0 };
  state.ball.holder = null;
}

/** Pase en la dirección del toque. */
export function pass(state: MatchState, direction: Vec2): boolean {
  const holderId = state.ball.holder;
  if (holderId === null || state.ball.flight) return false;
  const targetId = bestPassTarget(state, state.players[holderId], direction);
  return targetId !== null && passTo(state, targetId);
}

export function passTo(state: MatchState, receiverId: number): boolean {
  const holderId = state.ball.holder;
  if (holderId === null || state.ball.flight) return false;
  const holder = state.players[holderId];
  const receiver = state.players[receiverId];
  if (receiver.team !== holder.team || receiver.id === holder.id) return false;
  startFlight(state, {
    kind: "pass",
    team: holder.team,
    target: { ...holder.pos },
    targetPlayer: receiverId,
    duration: RULES.passFlightSeconds,
    made: false,
    points: 0,
  });
  return true;
}

export function startShot(state: MatchState, charge: number, rng: () => number): ShotResult | null {
  const holderId = state.ball.holder;
  if (holderId === null || state.ball.flight) return null;
  const holder = state.players[holderId];
  const basket = attackBasket(holder.team);
  const distance = dist(holder.pos, basket);
  const result = resolveShot(charge, distance, rng);
  startFlight(state, {
    kind: "shot",
    team: holder.team,
    target: { ...basket },
    targetPlayer: null,
    duration: RULES.shotFlightSeconds,
    made: result.made,
    points: distance > THREE_POINT_RADIUS ? 3 : 2,
  });
  return result;
}

/** Saque inicial. progress es la posición de la flecha (0..1) en el momento del toque. */
export function resolveTipOff(state: MatchState, progress: number): boolean {
  if (state.phase !== "tipoff") return false;
  const won = progress >= TIPOFF.from && progress <= TIPOFF.to;
  const winner = won ? state.userTeam : opponentOf(state.userTeam);
  const receiver = nearestPlayer(playersOf(state, winner), CENTER);
  if (!receiver) return false;
  state.phase = "playing";
  state.nextPossession = opponentOf(winner);
  startFlight(state, {
    kind: "pass",
    team: winner,
    target: { ...CENTER },
    targetPlayer: receiver.id,
    duration: RULES.passFlightSeconds,
    made: false,
    points: 0,
  });
  return true;
}

/** Un toque del usuario en defensa intenta robar al portador si está cerca. */
export function stealBall(state: MatchState, rng: () => number): boolean {
  const holderId = state.ball.holder;
  if (holderId === null || state.ball.flight) return false;
  const holder = state.players[holderId];
  if (holder.team === state.userTeam) return false;
  const near = nearestPlayer(playersOf(state, state.userTeam), holder.pos);
  if (!near || dist(near.pos, holder.pos) > RULES.stealRange) return false;
  if (rng() >= RULES.stealChance) return false;
  state.ball.holder = near.id;
  return true;
}

/** La IA roba con probabilidad por segundo si un defensor está en contacto con el portador del usuario. */
export function aiSteal(state: MatchState, dt: number, rng: () => number): boolean {
  const holderId = state.ball.holder;
  if (holderId === null || state.ball.flight || state.ball.lock > 0) return false;
  const holder = state.players[holderId];
  if (holder.team !== state.userTeam) return false;
  const near = nearestPlayer(playersOf(state, opponentOf(state.userTeam)), holder.pos);
  if (!near || dist(near.pos, holder.pos) > RULES.stealRange) return false;
  if (rng() >= AI.stealPerSecond * dt) return false;
  state.ball.holder = near.id;
  return true;
}

export function bestPassTarget(state: MatchState, holder: Player, direction: Vec2): number | null {
  const teammates = playersOf(state, holder.team).filter((p) => p.id !== holder.id);
  const aim = normalize(direction);
  let best: Player | undefined;
  let bestScore = -Infinity;
  for (const candidate of teammates) {
    const cos = dot(aim, normalize(sub(candidate.pos, holder.pos)));
    if (cos < 0.3) continue;
    const score = cos * 100 - dist(holder.pos, candidate.pos) * 0.05;
    if (score > bestScore) {
      bestScore = score;
      best = candidate;
    }
  }
  return best?.id ?? nearestPlayer(teammates, holder.pos)?.id ?? null;
}

/** Decisiones del equipo visitante con balón: tirar si está cerca, pasar si hay alguien libre. */
export function decideAiOffense(state: MatchState, rng: () => number): void {
  const holderId = state.ball.holder;
  if (holderId === null || state.ball.lock > 0) return;
  const holder = state.players[holderId];
  if (holder.team === state.userTeam) return;

  const held = state.ball.heldFor;
  const inRange = dist(holder.pos, attackBasket(holder.team)) <= AI.shootRange;
  if (held >= AI.forceShootAfter || (inRange && held >= AI.shootAfter)) {
    startShot(state, aiCharge(rng), rng);
    return;
  }
  if (held >= AI.passAfter) {
    const open = findOpenTeammate(state, holder);
    if (open) passTo(state, open.id);
  }
}

function aiCharge(rng: () => number): number {
  return clamp(AI.skillCenter + (rng() - 0.5) * AI.skillSpread, 0, 1);
}

function findOpenTeammate(state: MatchState, holder: Player): Player | undefined {
  const goal = attackBasket(holder.team);
  const defenders = playersOf(state, opponentOf(holder.team));
  return playersOf(state, holder.team)
    .filter((p) => p.id !== holder.id)
    .filter((p) => {
      const near = nearestPlayer(defenders, p.pos);
      return !near || dist(near.pos, p.pos) >= AI.openRadius;
    })
    .sort((a, b) => dist(a.pos, goal) - dist(b.pos, goal))[0];
}
