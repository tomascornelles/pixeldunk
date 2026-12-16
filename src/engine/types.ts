/**
 * PixelDunk — Contratos puros del motor de simulación (Fase 1).
 *
 * Este archivo NO depende de React ni de Phaser. Define únicamente tipos
 * TypeScript estrictos que describen el estado del partido, los comandos de
 * entrada, las intenciones de IA y el snapshot inmutable publicado cada frame.
 *
 * Responsable: agente `architect`. Implementación pendiente: agente `gameplay`.
 */

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Tipos geométricos y de medida
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/** Vector 2D en unidades lógicas fijas del motor. */
export interface Vec2 {
  x: number;
  y: number;
}

/** Geometría de la pista de baloncesto en unidades lógicas fijas. */
export interface CourtGeometry {
  /** Límites exteriores de la pista (esquinas inferior-izquierda y superior-derecha). */
  bounds: { min: Vec2; max: Vec2 };
  /** Canasta local (equipo que ataca hacia este lado). */
  hoop: {
    /** Posición del aro en el suelo. */
    position: Vec2;
    /** Altura del aro sobre el suelo. */
    height: number;
    /** Radio del aro. */
    radius: number;
  };
  /** Línea de 3 puntos: puntos que definen el arco y rectas. */
  threePointLine: {
    /** Centro del arco (posición de la canasta en el suelo). */
    center: Vec2;
    /** Radio del arco de 3 puntos. */
    radius: number;
    /** Ángulo inicial y final del arco (radianes). */
    startAngle: number;
    endAngle: number;
    /** Distancia desde la canasta hasta donde el arco se vuelve recta (líneas laterales). */
    straightDistance: number;
  };
  /** Círculo central de la pista. */
  centerCircle: {
    center: Vec2;
    radius: number;
  };
  /** Línea central (mitad de pista). */
  centerLine: { start: Vec2; end: Vec2 };
  /** Zona pintada (paint) de cada extremo. */
  paint: {
    /** Zona del extremo local. */
    local: { min: Vec2; max: Vec2 };
    /** Zona del extremo visitante. */
    visitor: { min: Vec2; max: Vec2 };
  };
  /** Zona restringida (arco bajo el aro) para cada canasta. */
  restrictedArea: {
    local: { center: Vec2; radius: number };
    visitor: { center: Vec2; radius: number };
  };
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Atributos y roles del jugador
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/** Atributos deportivos del jugador, escala 1-100. */
export interface PlayerAttributes {
  shooting: number;   // Tiro (acierto, lanzamiento)
  speed: number;      // Velocidad (movimiento, aceleración)
  passing: number;    // Pase (precisión, velocidad de pase)
  defense: number;    // Defensa (robo, posición, tapón)
  dunk: number;       // Mate (entrada a canasta, mate)
  rebound: number;    // Rebote (captura bajo los tableros)
}

/** Rol del jugador en la pista. */
export type PlayerRole =
  | 'PG'   // Base
  | 'SG'   // Escolta
  | 'SF'   // Alero
  | 'PF'   // Ala-pívot
  | 'C';   // Pívot

/** Estado de animación del jugador (para el renderizador, solo lectura en el motor). */
export type AnimationState =
  | 'idle'
  | 'running'
  | 'sliding'
  | 'shooting'
  | 'passing'
  | 'dunking'
  | 'rebounding'
  | 'stealing'
  | 'blocking'
  | 'falling'
  | 'celebrating';

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Estado de entidades del partido
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/** Estado de un jugador en un momento dado de la simulación. */
export interface PlayerState {
  id: string;                 // Identificador único del jugador
  teamId: string;             // Equipo al que pertenece
  number: number;             // Dorsal
  position: Vec2;             // Posición en la pista
  velocity: Vec2;             // Velocidad actual
  facing: Vec2;               // Dirección hacia la que mira (vector normalizado)
  attributes: PlayerAttributes;
  role: PlayerRole;
  animationState: AnimationState;
  isUserControlled: boolean;  // Si es el jugador controlado por el usuario
  /** Último comando recibido (para trazabilidad y depuración). */
  lastCommandId?: string;
}

/** Estado del balón en un momento dado de la simulación. */
export interface BallState {
  position: Vec2;             // Posición en el suelo (x, y)
  height: number;             // Altura sobre el suelo (0 = en el suelo)
  velocity: Vec2;             // Velocidad horizontal
  ownerId: string | null;     // ID del jugador que lo posee, null si está suelto
  state: 'held' | 'pass' | 'shot' | 'loose';
}

/** Estadísticas resumidas del partido (inmutable, para el snapshot). */
export interface MatchStatistics {
  home: TeamStatistics;
  away: TeamStatistics;
}

export interface TeamStatistics {
  points: number;
  fieldGoalsMade: number;
  fieldGoalsAttempted: number;
  threePointersMade: number;
  threePointersAttempted: number;
  freeThrowsMade: number;
  freeThrowsAttempted: number;
  rebounds: number;
  offensiveRebounds: number;
  defensiveRebounds: number;
  assists: number;
  steals: number;
  blocks: number;
  turnovers: number;
  personalFouls: number;
}

/** Evento del partido (inmutable, para el snapshot y el historial). */
export interface MatchEvent {
  id: string;
  timestamp: number;          // Tiempo del partido en segundos
  type:
    | 'tipoff'
    | 'score'
    | 'possessionChange'
    | 'foul'
    | 'timeout'
    | 'quarterStart'
    | 'quarterEnd'
    | 'halftime'
    | 'overtimeStart'
    | 'gameEnd';
  teamId?: string;
  playerId?: string;
  points?: number;
  description: string;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Fase del partido
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export type MatchPhase =
  | 'tipoff'
  | 'playing'
  | 'quarterBreak'
  | 'halftime'
  | 'overtime'
  | 'final';

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Snapshot inmutable y serializable del partido
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export interface MatchSnapshot {
  /** Fase actual del partido. */
  phase: MatchPhase;
  /** Cuarto actual (1-4, o 5+ en prórroga). */
  quarter: number;
  /** Cronómetro del cuarto en segundos. */
  clockSeconds: number;
  /** Marcador. */
  score: { home: number; away: number };
  /** ID del equipo en posesión del balón. */
  possessionTeamId: string | null;
  /** Estados de todos los jugadores activos. */
  players: readonly PlayerState[];
  /** Estado del balón. */
  ball: BallState;
  /** ID del jugador controlado por el usuario. */
  controlledPlayerId: string | null;
  /** Estadísticas del partido. */
  statistics: MatchStatistics;
  /** Eventos ocurridos hasta este frame. */
  events: readonly MatchEvent[];
  /** Secuencia del snapshot (para orden y deduplicación). */
  sequence: number;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Estado interno del partido (no expuesto directamente al renderizador)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export interface MatchState {
  snapshot: MatchSnapshot;
  /** Versión interna del estado para detectar cambios. */
  version: number;
}

/** Configuración para crear un nuevo partido. */
export interface MatchConfig {
  homeTeamId: string;
  awayTeamId: string;
  courtId: string;
  quarterLengthSeconds: number;
  difficulty: 'easy' | 'normal' | 'hard';
  seed?: number; // Para simulaciones deterministas
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Comandos de entrada del usuario
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export type Command =
  | { type: 'MOVE'; playerId: string; direction: Vec2; speed?: number }
  | { type: 'PASS'; targetId: string }
  | { type: 'SHOOT'; playerId: string }
  | { type: 'STEAL'; playerId: string; targetPlayerId?: string }
  | { type: 'REBOUND'; playerId: string }
  | { type: 'BLOCK'; playerId: string; targetPlayerId?: string }
  | { type: 'SELECT_PLAYER'; playerId: string }
  | { type: 'PAUSE' }
  | { type: 'RESUME' }
  | { type: 'SET_STRATEGY'; phase: 'offense' | 'defense'; strategy: string }
  | { type: 'RESET_MATCH' };

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Intenciones de la IA (mismo vocabulario que Command, emitido por la IA)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export type Intent =
  | { type: 'MOVE_TO'; playerId: string; target: Vec2 }
  | { type: 'PASS_TO'; passerId: string; targetId: string }
  | { type: 'SHOOT_AT'; playerId: string; target?: Vec2 }
  | { type: 'DEFEND'; playerId: string; targetPlayerId: string }
  | { type: 'STEAL'; playerId: string; targetPlayerId?: string }
  | { type: 'REBOUND'; playerId: string }
  | { type: 'BLOCK'; playerId: string; targetPlayerId?: string }
  | { type: 'SCREEN'; playerId: string; targetPlayerId: string }
  | { type: 'CUT'; playerId: string; target: Vec2 };

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Interfaz del motor sin estado (declaración de contratos — Fase 1)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/**
 * MotorSinEstado define la API del motor de simulación.
 *
 * - createMatch(config): crea un nuevo partido y devuelve su estado inicial.
 * - step(state, dt, commands, intents): avanza la simulación un paso temporal
 *   y devuelve un snapshot inmutable. NO muta `state`.
 *
 * Implementación pendiente: agente `gameplay`. Esta interfaz se declara aquí
 * y el agente gameplay la implementará en `src/engine/simulation.ts`.
 */
export interface MotorSinEstado {
  createMatch(config: MatchConfig): MatchState;
  step(
    state: MatchState,
    dt: number,
    commands: readonly Command[],
    intents: readonly Intent[],
  ): MatchSnapshot;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Error del motor (para uso futuro del agente gameplay)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export class MotorError extends Error {
  constructor(
    message: string,
    public readonly code: 'INVALID_COMMAND' | 'INVALID_STATE' | 'INVALID_INTENT' | 'INTERNAL',
    public readonly context?: Record<string, unknown>,
  ) {
    super(message);
    this.name = 'MotorError';
  }
}
