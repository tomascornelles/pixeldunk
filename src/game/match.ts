import { COURT, RULES } from "../core/constants";
import { dist, lerp, type Vec2 } from "../core/geometry";
import { updatePlayers } from "./ai";
import { aiSteal, decideAiOffense, startFlight } from "./actions";
import type { Ball, BallFlight, MatchConfig, MatchState, Player, TeamId } from "./model";
import { nearestPlayer, opponentOf, playersOf } from "./queries";

const SPAWN_X = [96, 160, 224];
const CENTER: Vec2 = { x: COURT.width / 2, y: COURT.height / 2 };

export function createMatch(config: MatchConfig, userTeam: TeamId): MatchState {
  const players: Player[] = [
    ...SPAWN_X.map((x, i) => makePlayer(i, "home", i + 1, { x, y: 360 })),
    ...SPAWN_X.map((x, i) => makePlayer(i + 3, "away", i + 1, { x, y: 120 })),
  ];
  const state: MatchState = {
    config,
    players,
    ball: freshBall(CENTER),
    score: { home: 0, away: 0 },
    clockSeconds: config.quarterSeconds,
    userTeam,
    phase: "playing",
    period: 0,
    nextPossession: "home",
  };
  startPeriod(state, config.quarterSeconds);
  return state;
}

/** Empieza un cuarto. El primero abre con saque inicial; el resto, con posesión alterna. */
export function startPeriod(state: MatchState, lengthSeconds: number): void {
  state.period += 1;
  state.clockSeconds = lengthSeconds;
  resetPositions(state, state.period === 1);
}

export function continueToNextPeriod(state: MatchState): boolean {
  if (state.phase !== "break" || state.ball.flight) return false;
  startPeriod(state, state.config.quarterSeconds);
  return true;
}

function makePlayer(id: number, team: TeamId, number: number, base: Vec2): Player {
  return { id, team, number, base, pos: { ...base }, spot: { ...base }, spotTimer: 0 };
}

function freshBall(pos: Vec2): Ball {
  return {
    pos: { ...pos },
    holder: null,
    flight: null,
    heldFor: 0,
    lastHolder: null,
    lastPasser: null,
    lock: 0,
    inboundFrom: null,
  };
}

function resetPositions(state: MatchState, tipoff: boolean): void {
  for (const p of state.players) {
    p.pos = { ...p.base };
    p.spot = { ...p.base };
    p.spotTimer = 0;
  }
  if (tipoff) {
    state.phase = "tipoff";
    state.ball = freshBall(CENTER);
    const homeCenter = state.players[0];
    const awayCenter = state.players[3];
    homeCenter.pos = { x: CENTER.x - 12, y: CENTER.y };
    awayCenter.pos = { x: CENTER.x + 12, y: CENTER.y };
    return;
  }
  state.phase = "playing";
  const starter = playersOf(state, state.nextPossession)[0];
  state.ball = { ...freshBall(starter.pos), holder: starter.id, lastHolder: starter.id };
  state.nextPossession = opponentOf(state.nextPossession);
}

export function stepMatch(
  state: MatchState,
  dt: number,
  rng: () => number,
  stationaryPlayerId: number | null = null,
): void {
  if (state.ball.lock > 0) state.ball.lock = Math.max(0, state.ball.lock - dt);
  if (state.phase === "playing") {
    state.clockSeconds = Math.max(0, state.clockSeconds - dt);
    if (state.clockSeconds === 0) endPeriod(state);
    if (state.phase === "playing") {
      trackHolder(state, dt);
      // Durante el saque de fondo (lock) los jugadores se colocan, pero no deciden.
      if (state.ball.lock === 0) {
        decideAiOffense(state, rng);
        aiSteal(state, dt, rng);
      }
      updatePlayers(state, dt, stationaryPlayerId);
    }
  }
  updateBall(state, dt);
}

function endPeriod(state: MatchState): void {
  if (state.period < state.config.quarters) {
    state.phase = "break";
    return;
  }
  const tied = state.score.home === state.score.away;
  if (tied && state.config.overtime) {
    startPeriod(state, state.config.quarterSeconds);
    return;
  }
  state.phase = "finished";
}

function trackHolder(state: MatchState, dt: number): void {
  const { ball } = state;
  if (ball.holder !== ball.lastHolder) {
    ball.lastHolder = ball.holder;
    ball.heldFor = 0;
    ball.inboundFrom = null;
  } else if (ball.holder !== null) {
    ball.heldFor += dt;
  }
}

function updateBall(state: MatchState, dt: number): void {
  const { ball } = state;
  const flight = ball.flight;
  if (!flight) {
    if (ball.holder !== null) {
      ball.pos = { ...state.players[ball.holder].pos };
    } else {
      pickUpLooseBall(state);
    }
    return;
  }
  flight.elapsed += dt;
  const t = Math.min(1, flight.elapsed / flight.duration);
  const end = flight.targetPlayer !== null ? state.players[flight.targetPlayer].pos : flight.target;
  ball.pos = lerp(flight.from, end, t);
  if (t < 1) return;
  ball.flight = null;
  land(state, flight);
}

/** Balón suelto: en cuanto un jugador llega a su alcance, lo coge. */
function pickUpLooseBall(state: MatchState): void {
  if (state.phase !== "playing") return;
  const nearby = state.players.filter((p) => dist(p.pos, state.ball.pos) <= RULES.loosePickupRadius);
  const first = nearestPlayer(nearby, state.ball.pos);
  if (first) {
    state.ball.holder = first.id;
    state.ball.lastPasser = null;
  }
}

function land(state: MatchState, flight: BallFlight): void {
  const { ball } = state;
  switch (flight.kind) {
    case "pass":
      ball.holder = flight.targetPlayer;
      break;
    case "shot":
      if (flight.made && flight.team) {
        state.score[flight.team] += flight.points;
        inbound(state, opponentOf(flight.team), flight.target);
      } else {
        const towardCenter = flight.target.y < CENTER.y ? 22 : -22;
        startFlight(state, {
          kind: "rebound",
          team: null,
          target: { x: flight.target.x, y: flight.target.y + towardCenter },
          targetPlayer: null,
          duration: RULES.reboundFlightSeconds,
          made: false,
          points: 0,
        });
      }
      break;
    case "rebound":
      // El balón cae suelto. Lo recoge el primer jugador que llega (ver pickUpLooseBall).
      ball.holder = null;
      ball.lastPasser = null;
      break;
  }
}

/** Saque de fondo: el equipo que encajó saca desde detrás del aro que le marcaron. */
function inbound(state: MatchState, team: TeamId, basket: Vec2): void {
  // Saque desde la línea de fondo, detrás del aro encajado.
  const spot: Vec2 = { x: basket.x, y: basket.y < CENTER.y ? COURT.margin : COURT.height - COURT.margin };
  const inbounder = nearestPlayer(playersOf(state, team), spot);
  if (!inbounder) return;
  inbounder.pos = { ...spot };
  state.ball = {
    pos: { ...spot },
    holder: inbounder.id,
    flight: null,
    heldFor: 0,
    lastHolder: inbounder.id,
    lastPasser: null,
    inboundFrom: inbounder.id,
    lock: RULES.inboundLockSeconds,
  };
}
