import type { Vec2 } from "./geometry";

export const COURT = { width: 320, height: 480, margin: 16 } as const;

export const BASKETS: { readonly top: Vec2; readonly bottom: Vec2 } = {
  top: { x: 160, y: 28 },
  bottom: { x: 160, y: 452 },
};

/** Zona por la que pueden moverse los jugadores (evita los aros). */
export const PLAY_AREA = { minX: 24, maxX: 296, minY: 64, maxY: 416 } as const;

/** Radio de la línea de triple medido desde el aro. */
export const THREE_POINT_RADIUS = 118;

/** Defensa: zona propia desde el aro. blockRatio marca cuánto se acerca la defensa a su marca. */
export const DEFENSE = { zoneRadius: 130, stationRadius: 110, blockRatio: 0.3 } as const;

export const MATCH_OPTIONS = {
  quarterMinutes: [1, 2, 5, 12],
  quarterCounts: [2, 4],
} as const;

export const DEFAULT_MATCH = { quarterMinutes: 2, quarters: 4, overtime: false } as const;

export const RULES = {
  decisionSeconds: 5,
  possessionSeconds: 24,
  passFlightSeconds: 0.22,
  shotFlightSeconds: 0.55,
  stealChance: 0.4,
  blockChance: 0.3,
  blockRangeCells: 1,
  interceptionRadius: 17,
  tapMaxMs: 250,
  movementThreshold: 18,
  playerTapRadius: 24,
  chargeCycleMs: 1100,
} as const;

/**
 * Barra de tiro. La zona verde ocupa hasta el 25 % de la barra bajo el aro y se reduce
 * linealmente hasta 0 % en medio campo. La amarilla es un margen fijo alrededor de la verde.
 */
export const SHOT = {
  centerCharge: 0.7,
  nearDistance: 60,
  farDistance: 212,
  greenMaxWidth: 0.25,
  yellowExtra: 0.08,
  /** Distancia equivalente que usa el saque inicial. */
  tipoffDistance: 136,
} as const;

/** Probabilidad de entrar. Verde = canasta segura. */
export const SHOT_CHANCE = { green: 1, yellow: 0.5, red: 0.05 } as const;

/** Saque inicial: la flecha rebota entre los extremos; el centro de la barra gana el salto. */
export const TIPOFF = { from: 0.4, to: 0.6, cycleMs: 1200 } as const;

export const AI = {
  skillCenter: 0.7,
  skillSpread: 0.5,
} as const;
