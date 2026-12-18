import { AI, COURT, DEFENSE, PLAY_AREA, RULES } from "../core/constants";
import { clamp, dist, lerp, moveToward, normalize, sub, type Vec2 } from "../core/geometry";
import type { MatchState, Player, TeamId } from "./model";
import { attackBasket, opponentOf, playersOf } from "./queries";

const ZERO: Vec2 = { x: 0, y: 0 };
const CENTER: Vec2 = { x: COURT.width / 2, y: COURT.height / 2 };

/** Carriles de defensa: el 1 cubre por la izquierda, el 2 en el centro y el 3 por la derecha. */
const LANE_X = [100, 160, 220];

/** Ayuda: cuánto se desplaza un defensor hacia el portador para ayudar a su compañero. */
const HELP_FACTOR = 0.5;
const HELP_LIMIT = 60;

/** Separación mínima entre defensores: se ayudan, pero no ocupan el mismo sitio. */
const DEFENDER_SPACING = 34;
const SEPARATION_WEIGHT = 1.2;

/** Mueve a todos los jugadores según su papel. */
export function updatePlayers(state: MatchState, dt: number, stationaryPlayerId: number | null = null): void {
  const step = RULES.playerSpeed * dt;
  const possession = possessionTeam(state);
  for (const p of state.players) {
    if (p.id === stationaryPlayerId) continue;
    if (p.id === state.ball.inboundFrom) continue;
    p.spotTimer = Math.max(0, p.spotTimer - dt);
    if (state.ball.lock > 0) {
      p.pos = moveToward(p.pos, setPieceTarget(state, p), step);
      p.pos = { x: clamp(p.pos.x, PLAY_AREA.minX, PLAY_AREA.maxX), y: clamp(p.pos.y, PLAY_AREA.minY, PLAY_AREA.maxY) };
      continue;
    }
    const dir = desiredDirection(state, p, possession, step);
    p.pos = {
      x: clamp(p.pos.x + dir.x * step, PLAY_AREA.minX, PLAY_AREA.maxX),
      y: clamp(p.pos.y + dir.y * step, PLAY_AREA.minY, PLAY_AREA.maxY),
    };
  }
}

function possessionTeam(state: MatchState): TeamId | null {
  if (state.ball.holder !== null) return state.players[state.ball.holder].team;
  return state.ball.flight?.team ?? null;
}

function desiredDirection(state: MatchState, p: Player, possession: TeamId | null, step: number): Vec2 {
  // El lanzador se queda quieto durante el vuelo del tiro.
  if (state.ball.flight?.kind === "shot" && state.ball.lastHolder === p.id) return ZERO;
  const holder = state.ball.holder === null ? null : state.players[state.ball.holder];

  if (holder?.id === p.id) {
    const goal = attackBasket(p.team);
    return avoidOpponents(state, p, normalize(sub(goal, p.pos)));
  }
  if (possession === null) return chaseLooseBall(state, p);
  if (possession === p.team) {
    const spot = currentSpot(state, p);
    if (dist(p.pos, spot) <= Math.max(step, 2)) return ZERO;
    return avoidOpponents(state, p, normalize(sub(spot, p.pos)));
  }
  return defend(state, p, holder);
}

/**
 * Colocación durante el saque de fondo. El sacador queda fijo; un compañero se sitúa cerca
 * de él, otro en medio campo, y el equipo que defiende vuelve a su zona.
 */
function setPieceTarget(state: MatchState, p: Player): Vec2 {
  const inbounder = state.ball.inboundFrom === null ? undefined : state.players[state.ball.inboundFrom];
  if (!inbounder) return p.base;
  if (p.team !== inbounder.team) return laneTarget(p, null);
  if (p.id === inbounder.id) return inbounder.pos;
  const towardCenter = inbounder.pos.y < CENTER.y ? 1 : -1;
  const [near] = playersOf(state, inbounder.team)
    .filter((t) => t.id !== inbounder.id)
    .sort((a, b) => a.number - b.number);
  if (near.id === p.id) return { x: inbounder.pos.x, y: inbounder.pos.y + towardCenter * 45 };
  return CENTER;
}

function chaseLooseBall(state: MatchState, p: Player): Vec2 {
  if (dist(p.pos, state.ball.pos) <= RULES.looseChaseRadius) {
    return normalize(sub(state.ball.pos, p.pos));
  }
  return normalize(sub(p.base, p.pos));
}

/** Defensa: cada uno en su carril, con ayuda hacia el balón y separación de sus compañeros. */
function defend(state: MatchState, p: Player, holder: Player | null): Vec2 {
  const toLane = normalize(sub(laneTarget(p, holder), p.pos));
  const separation = separationFromTeammates(state, p);
  const combined = { x: toLane.x + separation.x, y: toLane.y + separation.y };
  if (Math.hypot(combined.x, combined.y) < 0.08) return ZERO;
  return normalize(combined);
}

/** Punto del carril. Si hay portador, el defensor se desplaza hacia él y avanza según su profundidad. */
function laneTarget(p: Player, holder: Player | null): Vec2 {
  const basket = attackBasket(opponentOf(p.team));
  const towardCenter = basket.y < CENTER.y ? 1 : -1;
  const lane = LANE_X[p.number - 1];
  const target: Vec2 = holder
    ? {
        x: lane + clamp((holder.pos.x - CENTER.x) * HELP_FACTOR, -HELP_LIMIT, HELP_LIMIT),
        y: basket.y + towardCenter * (60 + 60 * clamp(Math.abs(holder.pos.y - basket.y) / 212, 0, 1)),
      }
    : { x: lane, y: basket.y + towardCenter * 60 };
  return clampToZone(target, basket);
}

/** Empuje que aparta a un defensor de sus compañeros cuando están demasiado cerca. */
function separationFromTeammates(state: MatchState, p: Player): Vec2 {
  let x = 0;
  let y = 0;
  for (const mate of playersOf(state, p.team)) {
    if (mate.id === p.id) continue;
    const d = dist(p.pos, mate.pos);
    if (d <= 0 || d >= DEFENDER_SPACING) continue;
    const push = normalize(sub(p.pos, mate.pos));
    const strength = ((DEFENDER_SPACING - d) / DEFENDER_SPACING) * SEPARATION_WEIGHT;
    x += push.x * strength;
    y += push.y * strength;
  }
  return { x, y };
}

function clampToZone(point: Vec2, basket: Vec2): Vec2 {
  const d = dist(point, basket);
  return d <= DEFENSE.zoneRadius ? point : lerp(basket, point, DEFENSE.zoneRadius / d);
}

function currentSpot(state: MatchState, p: Player): Vec2 {
  if (p.spotTimer <= 0) {
    p.spot = bestSpot(state, p);
    p.spotTimer = AI.spotInterval;
  }
  return p.spot;
}

function bestSpot(state: MatchState, p: Player): Vec2 {
  const basket = attackBasket(p.team);
  const defenders = playersOf(state, opponentOf(p.team));
  const teammates = playersOf(state, p.team).filter((t) => t.id !== p.id);
  let best: Vec2 = p.base;
  let bestScore = -Infinity;
  for (const f of [0.2, 0.4, 0.6]) {
    for (const x of [72, 120, 160, 200, 248]) {
      const c = { x, y: CENTER.y + (basket.y - CENTER.y) * f };
      const defenderGap = Math.min(...defenders.map((d) => dist(c, d.pos)));
      const crowded = teammates.some((t) => dist(c, t.pos) < AI.teammateSpacing) ? 40 : 0;
      const score = defenderGap - crowded - 0.1 * dist(c, basket) - 0.2 * dist(c, p.pos);
      if (score > bestScore) {
        bestScore = score;
        best = c;
      }
    }
  }
  return best;
}

/** Se desvía de los rivales cercanos para no atravesarlos. */
function avoidOpponents(state: MatchState, p: Player, dir: Vec2): Vec2 {
  let x = dir.x;
  let y = dir.y;
  for (const opp of playersOf(state, opponentOf(p.team))) {
    const d = dist(p.pos, opp.pos);
    if (d <= 0 || d >= AI.avoidRadius) continue;
    const push = normalize(sub(p.pos, opp.pos));
    const strength = ((AI.avoidRadius - d) / AI.avoidRadius) * AI.avoidWeight;
    x += push.x * strength;
    y += push.y * strength;
  }
  return normalize({ x, y });
}
