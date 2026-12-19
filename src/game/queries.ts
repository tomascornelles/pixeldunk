import { BASKETS } from "../core/constants";
import { dist, type Vec2 } from "../core/geometry";
import type { MatchState, Player, TeamId } from "./model";

export const opponentOf = (team: TeamId): TeamId => (team === "home" ? "away" : "home");

/** Canasta que ataca un equipo. El local ataca la de arriba. */
export const attackBasket = (team: TeamId, period = 1): Vec2 => {
  const attacksTop = (team === "home") === (period % 2 === 1);
  return attacksTop ? BASKETS.top : BASKETS.bottom;
};

export const playersOf = (state: MatchState, team: TeamId): Player[] =>
  state.players.filter((p) => p.team === team);

export function nearestPlayer(players: readonly Player[], pos: Vec2): Player | undefined {
  let best: Player | undefined;
  let bestDistance = Infinity;
  for (const p of players) {
    const d = dist(p.pos, pos);
    if (d < bestDistance) {
      bestDistance = d;
      best = p;
    }
  }
  return best;
}

export function holderTeam(state: MatchState): TeamId | null {
  return state.ball.holder === null ? null : state.players[state.ball.holder].team;
}
