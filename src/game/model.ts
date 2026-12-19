import type { Vec2 } from "../core/geometry";

export type TeamId = "home" | "away";

/** Equipaciones disponibles. Cada equipo tiene una imagen para cada una. */
export const KITS = ["association", "icon", "statement"] as const;
export type Kit = (typeof KITS)[number];

export interface Player {
  readonly id: number;
  readonly team: TeamId;
  /** Dorsal 1..3. Define también qué rival marca. */
  readonly number: number;
  pos: Vec2;
  readonly base: Vec2;
}

export type FlightKind = "pass" | "shot";

interface BallFlightBase {
  readonly team: TeamId;
  readonly from: Vec2;
  readonly target: Vec2;
  elapsed: number;
  readonly duration: number;
  readonly made: boolean;
  /** Puntos si el tiro entra: 2 dentro del arco, 3 fuera. */
  readonly points: number;
  readonly interceptionChecked?: boolean;
}

export interface PassFlight extends BallFlightBase {
  readonly kind: "pass";
  readonly targetPlayer: number | null;
  readonly interceptedBy?: number;
}

export interface ShotFlight extends BallFlightBase {
  readonly kind: "shot";
  readonly targetPlayer: null;
  /** Solo un tiro puede ser taponado. */
  readonly blocked?: boolean;
}

export type BallFlight = PassFlight | ShotFlight;
export type BallFlightInput<T = BallFlight> = T extends BallFlight ? Omit<T, "from" | "elapsed"> : never;

export interface Ball {
  pos: Vec2;
  holder: number | null;
  flight: BallFlight | null;
  /** Último pasador: evita que la IA devuelva el balón en bucles inmediatos. */
  lastPasser: number | null;
}

/** Configuración de un partido. home = tu equipo, away = rival. */
export interface MatchConfig {
  readonly quarterSeconds: number;
  readonly quarters: number;
  readonly overtime: boolean;
  readonly homeTeamId: string;
  readonly awayTeamId: string;
  readonly homeKit: Kit;
  readonly awayKit: Kit;
}

/** tipoff: saque inicial. playing: cuarto en juego. break: descanso. finished: partido terminado. */
export type Phase = "tipoff" | "playing" | "break" | "finished";

export interface MatchState {
  readonly config: MatchConfig;
  readonly players: Player[];
  ball: Ball;
  readonly score: Record<TeamId, number>;
  clockSeconds: number;
  decisionSeconds: number;
  shotClockSeconds: number;
  possessionTeam: TeamId | null;
  pendingAiResponse: boolean;
  turnNumber: number;
  readonly userTeam: TeamId;
  phase: Phase;
  period: number;
  nextPossession: TeamId;
  playEventSequence: number;
  playEvent: PlayEvent | null;
}

export interface PlayEvent {
  readonly id: number;
  readonly kind: "steal" | "block";
  readonly team: TeamId;
  readonly pos: Vec2;
}

export function recordPlayEvent(
  state: MatchState,
  kind: PlayEvent["kind"],
  team: TeamId,
  pos: Vec2,
): void {
  state.playEventSequence += 1;
  state.playEvent = { id: state.playEventSequence, kind, team, pos: { ...pos } };
}
