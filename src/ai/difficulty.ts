/**
 * PixelDunk — Parámetros de dificultad de la IA de baloncesto.
 *
 * Define el tipo `Difficulty` y los parámetros que modifican las DECISIONES
 * de la IA (no solo atributos). Cada nivel ajusta:
 *  - Frecuencia de decisión (reacción)
 *  - Precisión de pase y tiro
 *  - Probabilidad de robo y tapón
 *  - Agresividad general
 *
 * Responsable: agente `basketball-ai`.
 */

export type Difficulty = 'easy' | 'normal' | 'hard';

export interface DifficultyParams {
  /** Frames entre decisiones (a 60 Hz). Menor = más reactivo. */
  decisionInterval: number;
  /** Multiplicador de probabilidad de tiro exitoso (0-1). */
  shootAccuracyFactor: number;
  /** Multiplicador de probabilidad de pase exitoso (0-1). */
  passAccuracyFactor: number;
  /** Probabilidad base de intentar robo (0-1). */
  stealChance: number;
  /** Probabilidad base de intentar tapón (0-1). */
  blockChance: number;
  /** Nivel de agresividad (0-1). Afecta pantallas, cortes y cierres. */
  aggression: number;
}

/** Parámetros concretos por nivel de dificultad. */
export const DIFFICULTY_PARAMS: Record<Difficulty, DifficultyParams> = {
  easy: {
    // Reacción lenta: decide 1 vez cada ~0.5 s (30 frames a 60 Hz)
    decisionInterval: 30,
    shootAccuracyFactor: 0.60,
    passAccuracyFactor: 0.70,
    stealChance: 0.10,
    blockChance: 0.15,
    aggression: 0.50,
  },
  normal: {
    // Decisiones razonables cada ~0.25 s (15 frames a 60 Hz)
    decisionInterval: 15,
    shootAccuracyFactor: 0.80,
    passAccuracyFactor: 0.85,
    stealChance: 0.25,
    blockChance: 0.30,
    aggression: 0.75,
  },
  hard: {
    // Decisión frecuente: casi cada frame (1 frame a 60 Hz)
    decisionInterval: 1,
    shootAccuracyFactor: 0.95,
    passAccuracyFactor: 0.95,
    stealChance: 0.40,
    blockChance: 0.50,
    aggression: 0.90,
  },
};

/** Devuelve los parámetros de una dificultad. */
export function getParams(difficulty: Difficulty): DifficultyParams {
  return DIFFICULTY_PARAMS[difficulty];
}

/**
 * Indica si en este frame (sequence) la IA debe tomar decisiones.
 * - easy: solo cada ~0.5 s (menos oportunidades para el usuario)
 * - normal: cada ~0.25 s
 *   hard: casi siempre (máxima frecuencia)
 */
export function shouldDecide(sequence: number, difficulty: Difficulty): boolean {
  return sequence % getParams(difficulty).decisionInterval === 0;
}
