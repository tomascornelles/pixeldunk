import { RULES } from "../core/constants";
import { resolveAiTurn, movePlayerOneCell } from "./ai";
import type { MatchState } from "./model";

export { movePlayerOneCell };

/** Consume la acción del usuario; la IA responde ya o al resolverse el vuelo del balón. */
export function completeUserAction(
  state: MatchState,
  rng: () => number,
  actorId: number | null,
): void {
  state.turnNumber += 1;
  state.decisionSeconds = RULES.decisionSeconds;
  state.pendingAiResponse = state.ball.flight !== null;
  if (!state.pendingAiResponse) resolveAiTurn(state, rng, actorId);
}

/** El reloj de decisión venció: el usuario pierde la acción y la IA responde. */
export function expireUserTurn(state: MatchState, rng: () => number): void {
  state.turnNumber += 1;
  state.pendingAiResponse = false;
  resolveAiTurn(state, rng);
  state.decisionSeconds = RULES.decisionSeconds;
}

/** Continúa el turno tras acabar un pase o tiro del usuario. */
export function completePendingAiResponse(state: MatchState, rng: () => number): void {
  if (!state.pendingAiResponse || state.ball.flight) return;
  state.pendingAiResponse = false;
  resolveAiTurn(state, rng);
  state.decisionSeconds = RULES.decisionSeconds;
}
