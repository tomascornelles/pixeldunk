/**
 * PixelDunk — Export público del motor de simulación (Fase 1).
 *
 * Re-exporta los tipos del contrato y también las funciones implementadas
 * por el agente `gameplay`: `createMatch`, `step` y la instancia `motor`
 * del contrato `MotorSinEstado`.
 */

export type {
  Vec2,
  CourtGeometry,
  PlayerAttributes,
  PlayerState,
  BallState,
  MatchStatistics,
  TeamStatistics,
  MatchEvent,
  MatchPhase,
  MatchSnapshot,
  MatchState,
  MatchConfig,
  Command,
  Intent,
  MotorSinEstado,
  MotorError,
  PlayerRole,
  AnimationState,
  DataOrigin,
} from './types';

export { createMatch, step, motor } from './simulation';
export type { WorkingMatch } from './simulation';
