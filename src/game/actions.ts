import { COURT, RULES, THREE_POINT_RADIUS, TIPOFF } from "../core/constants";
import { dist, type Vec2 } from "../core/geometry";
import { cellAt, cellDistance, isAdjacent } from "../core/grid";
import type { BallFlightInput, MatchState } from "./model";
import { recordPlayEvent } from "./model";
import { attackBasket, nearestPlayer, opponentOf, playersOf } from "./queries";
import { resolveShot, type ShotResult } from "./shot";

const CENTER: Vec2 = { x: COURT.width / 2, y: COURT.height / 2 };

export function startFlight(state: MatchState, flight: BallFlightInput): void {
  if (state.possessionTeam !== flight.team) {
    state.possessionTeam = flight.team;
    state.shotClockSeconds = RULES.possessionSeconds;
  }
  state.ball.flight = { ...flight, from: { ...state.ball.pos }, elapsed: 0 };
  state.ball.holder = null;
}

export function passTo(state: MatchState, receiverId: number): boolean {
  const holderId = state.ball.holder;
  if (holderId === null || state.ball.flight) return false;
  const holder = state.players[holderId];
  const receiver = state.players[receiverId];
  if (receiver.team !== holder.team || receiver.id === holder.id) return false;
  state.ball.lastPasser = holder.id;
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
  const basket = attackBasket(holder.team, state.period);
  const distance = dist(holder.pos, basket);
  const result = resolveShot(charge, distance, rng);
  const shooterCell = cellAt(holder.pos);
  const blocker = playersOf(state, opponentOf(holder.team))
    .sort((a, b) => cellDistance(cellAt(a.pos), shooterCell) - cellDistance(cellAt(b.pos), shooterCell))[0];
  const blocked = blocker !== undefined
    && cellDistance(cellAt(blocker.pos), shooterCell) <= RULES.blockRangeCells
    && rng() < RULES.blockChance;
  startFlight(state, {
    kind: "shot",
    team: holder.team,
    target: blocked && blocker ? { ...blocker.pos } : { ...basket },
    targetPlayer: null,
    duration: RULES.shotFlightSeconds,
    made: result.made && !blocked,
    points: distance > THREE_POINT_RADIUS ? 3 : 2,
    blocked,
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
  state.decisionSeconds = RULES.decisionSeconds;
  state.pendingAiResponse = winner !== state.userTeam;
  startFlight(state, {
    kind: "pass",
    team: winner,
    target: { ...CENTER },
    targetPlayer: receiver.id,
    duration: RULES.passFlightSeconds,
    made: false,
    points: 0,
    // El pase de resolución del salto inicial no se puede interceptar.
    interceptionChecked: true,
  });
  return true;
}

/** Tocar al portador desde una casilla vecina intenta robar el balón. */
export function stealBall(state: MatchState, rng: () => number): boolean {
  const holderId = state.ball.holder;
  if (holderId === null || state.ball.flight) return false;
  const holder = state.players[holderId];
  if (holder.team === state.userTeam) return false;
  const adjacent = playersOf(state, state.userTeam)
    .filter((player) => isAdjacent(cellAt(player.pos), cellAt(holder.pos)));
  const near = nearestPlayer(adjacent, holder.pos);
  if (!near) return false;
  if (rng() >= RULES.stealChance) return false;
  state.ball.holder = near.id;
  state.ball.pos = { ...near.pos };
  state.ball.lastPasser = null;
  state.possessionTeam = near.team;
  state.shotClockSeconds = RULES.possessionSeconds;
  recordPlayEvent(state, "steal", near.team, near.pos);
  return true;
}
