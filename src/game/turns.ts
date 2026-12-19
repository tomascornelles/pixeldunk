import { RULES } from "../core/constants";
import { resolveAiTurn, resolveFailedSteal, movePlayerOneCell, moveTeamOneCell } from "./ai";
import type { MatchState } from "./model";

export { movePlayerOneCell };
export { moveTeamOneCell };

/** Consume la acción del usuario; la IA responde ya o al resolverse el vuelo del balón. */
export function completeUserAction(
  state: MatchState,
  rng: () => number,
  actorId: number | null,
  preserveDefense = false,
): void {
  state.turnNumber += 1;
  state.decisionSeconds = RULES.decisionSeconds;
  state.pendingAiResponse = state.ball.flight !== null;
  if (!state.pendingAiResponse) resolveAiTurn(state, rng, actorId, preserveDefense);
}

/** El reloj de decisión venció: el usuario pierde la acción y la IA responde. */
export function expireUserTurn(state: MatchState, rng: () => number): void {
  state.turnNumber += 1;
  state.pendingAiResponse = false;
  resolveAiTurn(state, rng);
  state.decisionSeconds = RULES.decisionSeconds;
}

/** El robo fallido consume el turno: el portador rival avanza, salvo el defensor que lo intentó. */
export function completeFailedSteal(state: MatchState, defenderId: number): void {
  state.turnNumber += 1;
  state.pendingAiResponse = false;
  state.decisionSeconds = RULES.decisionSeconds;
  resolveFailedSteal(state, defenderId);
}

/** Continúa el turno tras acabar un pase o tiro del usuario. */
export function completePendingAiResponse(state: MatchState, rng: () => number): void {
  if (!state.pendingAiResponse || state.ball.flight) return;
  state.pendingAiResponse = false;
  resolveAiTurn(state, rng);
  state.decisionSeconds = RULES.decisionSeconds;
}
