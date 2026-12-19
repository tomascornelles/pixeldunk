import { COURT, RULES, THREE_POINT_RADIUS } from "../core/constants";
import { GRID, cellAt, cellCenter, cellDistance, sign } from "../core/grid";
import { clamp, dist, lerp, type Vec2 } from "../core/geometry";
import { movePlayerOneCell, resolveAiTurn } from "./ai";
import { completePendingAiResponse, expireUserTurn } from "./turns";
import { recordPlayEvent, type Ball, type BallFlight, type MatchConfig, type MatchState, type Player, type TeamId } from "./model";
import { attackBasket, nearestPlayer, opponentOf, playersOf } from "./queries";

const SPAWN_COLUMNS = [1, 2, 3];
const CENTER_CELL = { col: 2, row: 4 };
const CENTER = cellCenter(CENTER_CELL);

export function createMatch(config: MatchConfig, userTeam: TeamId): MatchState {
  const players: Player[] = [
    ...SPAWN_COLUMNS.map((col, i) => makePlayer(i, "home", i + 1, { col, row: 6 })),
    ...SPAWN_COLUMNS.map((col, i) => makePlayer(i + 3, "away", i + 1, { col, row: 1 })),
  ];
  const state: MatchState = {
    config,
    players,
    ball: freshBall(CENTER),
    score: { home: 0, away: 0 },
    clockSeconds: config.quarterSeconds,
    decisionSeconds: RULES.decisionSeconds,
    shotClockSeconds: RULES.possessionSeconds,
    possessionTeam: null,
    pendingAiResponse: false,
    turnNumber: 0,
    userTeam,
    phase: "playing",
    period: 0,
    nextPossession: "home",
    playEventSequence: 0,
    playEvent: null,
  };
  startPeriod(state, config.quarterSeconds);
  return state;
}

/** El primer cuarto usa salto; los siguientes alternan la posesión inicial. */
export function startPeriod(state: MatchState, lengthSeconds: number): void {
  state.period += 1;
  state.clockSeconds = lengthSeconds;
  state.decisionSeconds = RULES.decisionSeconds;
  state.shotClockSeconds = RULES.possessionSeconds;
  state.pendingAiResponse = false;
  state.turnNumber += 1;
  resetPositions(state, state.period === 1);
}

export function continueToNextPeriod(state: MatchState): boolean {
  if (state.phase !== "break" || state.ball.flight) return false;
  startPeriod(state, state.config.quarterSeconds);
  return true;
}

function makePlayer(id: number, team: TeamId, number: number, cell: { col: number; row: number }): Player {
  const pos = cellCenter(cell);
  return { id, team, number, base: pos, pos: { ...pos } };
}

function freshBall(pos: Vec2): Ball {
  return {
    pos: { ...pos },
    holder: null,
    flight: null,
    lastPasser: null,
  };
}

function resetPositions(state: MatchState, tipoff: boolean): void {
  for (const player of state.players) {
    const row = state.period % 2 === 1
      ? player.team === "home" ? 6 : 1
      : player.team === "home" ? 1 : 6;
    player.pos = cellCenter({ col: player.number === 1 ? 1 : player.number === 2 ? 2 : 3, row });
  }
  if (tipoff) {
    state.phase = "tipoff";
    state.possessionTeam = null;
    state.ball = freshBall(CENTER);
    const homeCenter = playersOf(state, "home").find((player) => player.number === 2)!;
    const awayCenter = playersOf(state, "away").find((player) => player.number === 2)!;
    homeCenter.pos = cellCenter({ col: 1, row: CENTER_CELL.row });
    awayCenter.pos = cellCenter({ col: 3, row: CENTER_CELL.row });
    return;
  }
  state.phase = "playing";
  const starter = playersOf(state, state.nextPossession)[1];
  const starterCell = cellAt(starter.pos);
  state.ball = { ...freshBall(starter.pos), holder: starter.id };
  state.possessionTeam = starter.team;
  state.nextPossession = opponentOf(state.nextPossession);
  state.ball.pos = cellCenter(starterCell);
}

export function stepMatch(state: MatchState, dt: number, rng: () => number): void {
  if (state.phase !== "playing") {
    updateBall(state, dt);
    return;
  }

  state.clockSeconds = Math.max(0, state.clockSeconds - dt);
  if (state.clockSeconds === 0) endPeriod(state);
  if (state.phase !== "playing") {
    updateBall(state, dt);
    return;
  }

  if (state.possessionTeam !== null && state.ball.flight?.kind !== "shot") {
    state.shotClockSeconds = Math.max(0, state.shotClockSeconds - dt);
    if (state.shotClockSeconds === 0) {
      expirePossession(state, rng);
      return;
    }
  }

  if (!state.ball.flight) {
    state.decisionSeconds = Math.max(0, state.decisionSeconds - dt);
    if (state.decisionSeconds === 0) {
      expireUserTurn(state, rng);
    }
  }

  const hadFlight = state.ball.flight !== null;
  const scoreBeforeFlight = { ...state.score };
  tryInterceptFlight(state);
  updateBall(state, dt);
  if (hadFlight && !state.ball.flight) {
    completePendingAiResponse(state, rng);
    if (state.score.home > scoreBeforeFlight.home) moveTeamToDefensiveHalf(state, "home");
    else if (state.score.away > scoreBeforeFlight.away) moveTeamToDefensiveHalf(state, "away");
  }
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

function updateBall(state: MatchState, dt: number): void {
  const flight = state.ball.flight;
  if (!flight) {
    if (state.ball.holder !== null) state.ball.pos = { ...state.players[state.ball.holder].pos };
    return;
  }
  flight.elapsed += dt;
  const t = Math.min(1, flight.elapsed / flight.duration);
  const end = flight.targetPlayer !== null ? state.players[flight.targetPlayer].pos : flight.target;
  state.ball.pos = lerp(flight.from, end, t);
  if (t < 1) return;
  state.ball.flight = null;
  land(state, flight);
}

function land(state: MatchState, flight: BallFlight): void {
  if (flight.kind === "pass") {
    if (flight.interceptedBy !== undefined) {
      const defender = state.players[flight.interceptedBy];
      state.ball.holder = defender.id;
      state.ball.pos = { ...defender.pos };
      state.ball.lastPasser = null;
      state.possessionTeam = defender.team;
      state.shotClockSeconds = RULES.possessionSeconds;
      state.decisionSeconds = RULES.decisionSeconds;
      recordPlayEvent(state, "steal", defender.team, defender.pos);
      return;
    }
    if (flight.targetPlayer !== null) {
      const receiver = state.players[flight.targetPlayer];
      state.ball.holder = receiver.id;
      state.ball.pos = { ...receiver.pos };
    }
    return;
  }

  if (flight.kind === "shot") {
    if (flight.made && flight.team) {
      state.score[flight.team] += flight.points;
      moveTeamToDefensiveHalf(state, flight.team);
      inbound(state, opponentOf(flight.team), flight.target);
      return;
    }
    state.ball.holder = null;
    state.ball.pos = reboundSpot(state, flight);
    state.ball.lastPasser = null;
    state.possessionTeam = null;
    if (flight.kind === "shot" && flight.blocked) {
      recordPlayEvent(state, "block", opponentOf(flight.team), state.ball.pos);
    }
    return;
  }

}

/** Un defensor puede anticipar el pase o meterse en la línea de tiro durante el vuelo. */
function tryInterceptFlight(state: MatchState): void {
  const flight = state.ball.flight;
  if (!flight || flight.interceptionChecked || (flight.kind === "shot" && flight.blocked)) return;
  const end = flight.targetPlayer === null ? flight.target : state.players[flight.targetPlayer].pos;
  const defenders = playersOf(state, opponentOf(flight.team))
    .map((player) => ({ player, projection: projectToSegment(player.pos, flight.from, end) }))
    .sort((a, b) => a.projection.distance - b.projection.distance);

  let interception: { player: Player; projection: { point: Vec2; progress: number; distance: number } } | undefined;
  for (const candidate of defenders) {
    if (candidate.projection.distance <= RULES.interceptionRadius) {
      interception = candidate;
      break;
    }

    const playerCell = cellAt(candidate.player.pos);
    const targetCell = cellAt(candidate.projection.point);
    if (cellDistance(playerCell, targetCell) > 1) continue;
    const dc = sign(targetCell.col - playerCell.col);
    const dr = sign(targetCell.row - playerCell.row);
    if (!movePlayerOneCell(state, candidate.player, dc, dr)) continue;
    const projection = projectToSegment(candidate.player.pos, flight.from, end);
    if (projection.distance <= RULES.interceptionRadius) {
      interception = { player: candidate.player, projection };
      break;
    }
  }

  if (!interception) {
    state.ball.flight = { ...flight, interceptionChecked: true };
    return;
  }

  const impactProgress = Math.max(0.08, interception.projection.progress);
  if (flight.kind === "pass") {
    state.ball.flight = {
      ...flight,
      target: interception.projection.point,
      targetPlayer: null,
      duration: Math.max(0.08, flight.duration * impactProgress),
      interceptionChecked: true,
      interceptedBy: interception.player.id,
    };
  } else {
    state.ball.flight = {
      ...flight,
      target: interception.projection.point,
      duration: Math.max(0.08, flight.duration * impactProgress),
      interceptionChecked: true,
      blocked: true,
      made: false,
    };
  }
}

function projectToSegment(point: Vec2, from: Vec2, to: Vec2): { point: Vec2; progress: number; distance: number } {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const lengthSquared = dx * dx + dy * dy;
  const progress = lengthSquared === 0
    ? 0
    : clamp(((point.x - from.x) * dx + (point.y - from.y) * dy) / lengthSquared, 0, 1);
  const projected = { x: from.x + dx * progress, y: from.y + dy * progress };
  return { point: projected, progress, distance: dist(point, projected) };
}

/** Tras anotar, el equipo se coloca alrededor del aro que defenderá en la siguiente posesión. */
function moveTeamToDefensiveHalf(state: MatchState, team: TeamId): void {
  const hoop = attackBasket(opponentOf(team), state.period);
  const direction = hoop.y < COURT.height / 2 ? 1 : -1;
  const wingX = COURT.width / 4;
  const wingOffset = Math.sqrt(THREE_POINT_RADIUS ** 2 - (COURT.width / 2 - wingX) ** 2);
  for (const player of playersOf(state, team)) {
    const x = player.number === 2 ? COURT.width / 2 : player.number === 1 ? wingX : COURT.width - wingX;
    const offset = player.number === 2 ? THREE_POINT_RADIUS : wingOffset;
    player.pos = { x, y: hoop.y + direction * offset };
  }
}

/** Rebote desviado desde el aro hacia una casilla libre cercana, siguiendo el ángulo del tiro. */
function reboundSpot(state: MatchState, flight: BallFlight): Vec2 {
  const basket = flight.target;
  const dx = flight.from.x - basket.x;
  const dy = flight.from.y - basket.y;
  const length = Math.hypot(dx, dy) || 1;
  const outward = { x: dx / length, y: dy / length };
  const side = flight.from.x < basket.x ? 1 : flight.from.x > basket.x ? -1 : flight.team === "home" ? 1 : -1;
  const ideal = {
    x: basket.x + outward.x * 42 - outward.y * 20 * side,
    y: basket.y + outward.y * 42 + outward.x * 20 * side,
  };
  const cells = Array.from({ length: GRID.rows }, (_, row) =>
    Array.from({ length: GRID.columns }, (_, col) => cellCenter({ col, row })),
  ).flat();
  const available = cells.filter((cell) =>
    state.players.every((player) => cellDistance(cellAt(player.pos), cellAt(cell)) > 0),
  );
  const options = available.length > 0 ? available : cells;
  return { ...options.sort((a, b) => dist(a, ideal) - dist(b, ideal))[0] };
}

/** La posesión de 24 s vence y el otro equipo recibe el balón desde esa casilla. */
function expirePossession(state: MatchState, rng: () => number): void {
  const lostTeam = state.possessionTeam;
  if (!lostTeam) return;
  const winner = opponentOf(lostTeam);
  const origin = state.ball.holder === null ? state.ball.pos : state.players[state.ball.holder].pos;
  const receiver = nearestPlayer(playersOf(state, winner), origin);
  if (!receiver) return;
  state.ball.flight = null;
  state.ball.holder = receiver.id;
  state.ball.pos = { ...receiver.pos };
  state.ball.lastPasser = null;
  state.possessionTeam = winner;
  state.shotClockSeconds = RULES.possessionSeconds;
  state.decisionSeconds = RULES.decisionSeconds;
  state.pendingAiResponse = false;
  state.turnNumber += 1;
  if (winner !== state.userTeam) resolveAiTurn(state, rng);
}

function setPossession(state: MatchState, team: TeamId): void {
  if (state.possessionTeam !== team) {
    state.possessionTeam = team;
    state.shotClockSeconds = RULES.possessionSeconds;
  }
}

/** Saque de fondo sobre una casilla de la línea final, sin ocupar a otro jugador. */
function inbound(state: MatchState, team: TeamId, basket: Vec2): void {
  const row = basket.y < COURT.height / 2 ? 0 : GRID.rows - 1;
  const baselineCells = [2, 1, 3, 0, 4].map((col) => cellCenter({ col, row }));
  const freeCells = baselineCells.filter((cell) =>
    state.players.every((player) => cellDistance(cellAt(player.pos), cellAt(cell)) > 0),
  );
  const spot = freeCells.sort((a, b) => dist(a, basket) - dist(b, basket))[0] ?? baselineCells[0];
  const inbounder = nearestPlayer(playersOf(state, team), spot);
  if (!inbounder) return;
  inbounder.pos = { ...spot };
  state.ball = {
    pos: { ...spot },
    holder: inbounder.id,
    flight: null,
    lastPasser: null,
  };
  setPossession(state, team);
  state.decisionSeconds = RULES.decisionSeconds;
}
