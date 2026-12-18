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
  /** Hueco que busca un atacante sin balón, y segundos hasta reevaluarlo. */
  spot: Vec2;
  spotTimer: number;
}

export type FlightKind = "pass" | "shot" | "rebound";

export interface BallFlight {
  readonly kind: FlightKind;
  readonly team: TeamId | null;
  readonly from: Vec2;
  readonly target: Vec2;
  readonly targetPlayer: number | null;
  elapsed: number;
  readonly duration: number;
  readonly made: boolean;
  /** Puntos si el tiro entra: 2 dentro del arco, 3 fuera. */
  readonly points: number;
}

export interface Ball {
  pos: Vec2;
  holder: number | null;
  flight: BallFlight | null;
  heldFor: number;
  lastHolder: number | null;
  /** Último pasador: evita que la IA devuelva el balón en bucles inmediatos. */
  lastPasser: number | null;
  /** Segundos en los que la IA no decide (tras un saque de fondo). */
  lock: number;
  /** Jugador que saca de fondo y todavía no ha soltado el balón. */
  inboundFrom: number | null;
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
  readonly userTeam: TeamId;
  phase: Phase;
  period: number;
  nextPossession: TeamId;
}
