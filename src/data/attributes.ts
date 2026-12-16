/**
 * PixelDunk — Plantilla de atributos por rol (Fase 3 - preparación).
 *
 * Define una distribución base de atributos 1-100 por posición de juego
 * (PG/SG/SF/PF/C, mapeadas a Base/Escolta/Alero/Ala-pívot/Pívot) que sirve
 * como base para cuando se carguen jugadores reales mediante el importador.
 *
 * IMPORTANTE: ESTOS VALORES SON UNA PLANTILLA DE SIMULACIÓN, NO DATOS REALES.
 * No representan a ningún jugador real ni provienen de fuente oficial.
 * Sirven de referencia para calibrar el motor una vez existan plantillas
 * con jugadores verificados.
 *
 * Cada atributo se expresa como { min, max } en escala 1-100. Los rangos
 * reflejan perfiles arquetípicos de posición (p. ej. los pívots tienden a
 * tener mayor rebote y mate, los bases mayor pase y velocidad).
 *
 * Atributos que afectan a la simulación (1-100):
 *   tiro, velocidad, pase, defensa, mate, rebote
 *
 * Responsable: agente teams-data.
 */

import type { Player } from './types.ts';

/** Rol de juego (abreviatura NBA) mapeado a la posición del contrato. */
export type Rol = 'PG' | 'SG' | 'SF' | 'PF' | 'C';

/** Mapeo rol -> posición del tipo Player. */
export const ROL_A_POSICION: Record<Rol, Player['posicion']> = {
  PG: 'Base',
  SG: 'Escolta',
  SF: 'Alero',
  PF: 'Ala-pívot',
  C: 'Pívot',
};

/** Rango de atributos por rol (plantilla de simulación, no dato real). */
export const ATRIBUTOS_POR_ROL: ReadonlyMap<
  Rol,
  {
    tiro: { min: number; max: number };
    velocidad: { min: number; max: number };
    pase: { min: number; max: number };
    defensa: { min: number; max: number };
    mate: { min: number; max: number };
    rebote: { min: number; max: number };
  }
> = new Map([
  [
    'PG',
    {
      tiro: { min: 55, max: 85 },
      velocidad: { min: 70, max: 95 },
      pase: { min: 70, max: 95 },
      defensa: { min: 50, max: 80 },
      mate: { min: 40, max: 70 },
      rebote: { min: 30, max: 60 },
    },
  ],
  [
    'SG',
    {
      tiro: { min: 65, max: 90 },
      velocidad: { min: 65, max: 90 },
      pase: { min: 55, max: 80 },
      defensa: { min: 55, max: 80 },
      mate: { min: 50, max: 75 },
      rebote: { min: 35, max: 65 },
    },
  ],
  [
    'SF',
    {
      tiro: { min: 60, max: 85 },
      velocidad: { min: 60, max: 85 },
      pase: { min: 55, max: 80 },
      defensa: { min: 60, max: 85 },
      mate: { min: 55, max: 80 },
      rebote: { min: 50, max: 75 },
    },
  ],
  [
    'PF',
    {
      tiro: { min: 55, max: 80 },
      velocidad: { min: 50, max: 75 },
      pase: { min: 50, max: 75 },
      defensa: { min: 60, max: 85 },
      mate: { min: 60, max: 85 },
      rebote: { min: 65, max: 90 },
    },
  ],
  [
    'C',
    {
      tiro: { min: 45, max: 75 },
      velocidad: { min: 40, max: 65 },
      pase: { min: 45, max: 70 },
      defensa: { min: 60, max: 90 },
      mate: { min: 65, max: 95 },
      rebote: { min: 70, max: 95 },
    },
  ],
]);

/**
 * Valor medio estimado de un atributo para un rol (útil para inicializar
 * jugadores pendientes antes de cargar datos reales). No es un dato real.
 */
export function valorMedioAtributo(
  rol: Rol,
  atributo: keyof Player['atributos'],
): number {
  const rango = ATRIBUTOS_POR_ROL.get(rol)?.[atributo];
  if (!rango) return 50;
  return Math.round((rango.min + rango.max) / 2);
}

/**
 * Genera un objeto de atributos dentro del rango del rol, usando el valor
 * medio de la plantilla. Útil como placeholder hasta que existan datos reales.
 * No presentar estos valores como atributos de jugador real.
 */
export function atributosPlaceholder(rol: Rol): Player['atributos'] {
  return {
    tiro: valorMedioAtributo(rol, 'tiro'),
    velocidad: valorMedioAtributo(rol, 'velocidad'),
    pase: valorMedioAtributo(rol, 'pase'),
    defensa: valorMedioAtributo(rol, 'defensa'),
    mate: valorMedioAtributo(rol, 'mate'),
    rebote: valorMedioAtributo(rol, 'rebote'),
  };
}
