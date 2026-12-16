/**
 * PixelDunk — Simulador estadístico de partidos no jugados por el usuario (Fase 4).
 *
 * Modelo de resumen (NO es el motor 5×5): dado dos equipos, devuelve un marcador
 * plausible y determinista por seed. Usa la plantilla de atributos por rol de
 * src/data/attributes.ts (valor medio por rol, escala 1-100), un diferencial de
 * talento determinista por ID de equipo, ventaja de local, forma (racha reciente)
 * y ruido controlado por PRNG.
 *
 * Limitación declarada: las plantillas de jugadores están vacías (sin fuente de
 * nombres reales licenciada; ver docs/D-007 y D-008), por lo que todos los equipos
 * comparten la misma base de atributos por rol. Se diferencian mediante un
 * diferencial derivado del ID del equipo, no de datos reales de jugadores.
 * Este simulador es un modelo coherente de resumen, no una simulación por posesión.
 */

import type { PartidoResultado, ScheduleEntry } from './types.ts';
import { valorMedioAtributo } from '../data/attributes.ts';

type Rol = 'PG' | 'SG' | 'SF' | 'PF' | 'C';

const ROLES: Rol[] = ['PG', 'SG', 'SF', 'PF', 'C'];
const ATRIBUTOS: Array<keyof ReturnType<typeof valorMedioAtributo>> = []; // no usado directamente
const ATRIBUTOS_NOMBRES: Array<'tiro' | 'velocidad' | 'pase' | 'defensa' | 'mate' | 'rebote'> = [
  'tiro', 'velocidad', 'pase', 'defensa', 'mate', 'rebote',
];

/** Fuerza base media de un equipo calculada de la plantilla de atributos por rol.
 * Es idéntica para todos los equipos mientras no existan plantillas reales. */
const FUERZA_BASE: (() => number) = (): number => {
  let suma = 0;
  let count = 0;
  for (const rol of ROLES) {
    for (const atributo of ATRIBUTOS_NOMBRES) {
      suma += valorMedioAtributo(rol, atributo);
      count += 1;
    }
  }
  return suma / count;
}();

const PUNTOS_BASE = 102; // puntos esperados de un equipo medio en cancha neutral
const VENTAJA_LOCAL_DEFECTO = 3; // puntos de ventaja por jugar en casa

/** PRNG determinista (LCG) basado en seed. */
function crearPRNG(semilla: number): () => number {
  let estado = ((semilla >>> 0) * 1664525 + 1013904223) >>> 0;
  return () => {
    estado = (estado * 1664525 + 1013904223) >>> 0;
    return (estado >>> 0) / 4294967296; // [0, 1)
  };
}

/** Hash FNV-1a de una cadena a número de 32 bits sin signo. */
function hashString(s: string): number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = (h * 16777619) >>> 0;
  }
  return h >>> 0;
}

/** Diferencial de talento de un equipo, derivado de su ID (estable, [-4, +4]). */
function talentDelta(teamId: string): number {
  return ((hashString(teamId) % 9) + 9) % 9 - 4;
}

/** Fuerza total de un equipo: base de plantilla + diferencial de ID. */
function fuerzaEquipo(teamId: string): number {
  return FUERZA_BASE + talentDelta(teamId);
}

/** Semilla derivada para un partido concreto (determinista por seed + equipos). */
function semillaPartido(semilla: number, homeTeamId: string, awayTeamId: string): number {
  let h = hashString(`${homeTeamId}|${awayTeamId}`);
  h = (h * 31 + hashString(String(semilla))) >>> 0;
  return h >>> 0;
}

/** Ruido aproximado a normal (suma de dos uniforms centrada), en puntos. */
function ruidoPuntos(aleatorio: () => number): number {
  return (aleatorio() + aleatorio() - 1) * 10; // aprox [-10, 10]
}

export interface SimularPartidoOpciones {
  semilla: number;
  formaHome?: number;   // [-1, 1], racha reciente del local
  formaAway?: number;   // [-1, 1], racha reciente del visitante
  ventajaLocal?: number; // puntos, default 3
}

/**
 * Simula un partido no jugado y devuelve su marcador plausible.
 * Determinista por seed: mismo seed + mismos equipos + mismas opciones =
 * mismo resultado.
 */
export function simularPartido(
  homeTeamId: string,
  awayTeamId: string,
  opciones: SimularPartidoOpciones,
): PartidoResultado {
  const {
    semilla,
    formaHome = 0,
    formaAway = 0,
    ventajaLocal = VENTAJA_LOCAL_DEFECTO,
  } = opciones;
  const aleatorio = crearPRNG(semillaPartido(semilla, homeTeamId, awayTeamId));

  const delta = fuerzaEquipo(homeTeamId) - fuerzaEquipo(awayTeamId);
  const formaDiff = (formaHome - formaAway) * 2.5;

  let home = PUNTOS_BASE + delta + ventajaLocal + formaDiff + ruidoPuntos(aleatorio);
  let away = PUNTOS_BASE - delta + ruidoPuntos(aleatorio);

  home = Math.min(145, Math.max(75, Math.round(home)));
  away = Math.min(145, Math.max(75, Math.round(away)));

  // Evitar empates.
  if (home === away) {
    home += 1;
  }

  const ganador = home > away ? 'home' : 'away';
  return { puntosHome: home, puntosAway: away, ganador };
}

/** Forma reciente de un equipo a partir de su historial de resultados ('V'/'D'). */
function formaReciente(historial: readonly Array<'V' | 'D'>): number {
  if (historial.length === 0) return 0;
  const recientes = historial.slice(-5);
  const victorias = recientes.filter((r) => r === 'V').length;
  return victorias / recientes.length - 0.5; // [-0.5, 0.5]
}

export interface SimularTemporadaOpciones {
  semilla: number;
  ventajaLocal?: number;
}

/**
 * Simula todos los partidos no jugados del calendario en orden de jornada,
 * rellenando `result` y marcando `played: true`. La forma de cada equipo se
 * actualiza a medida que se simulan (resultados jugados por el usuario
 * inicializan el historial).
 * Devuelve un nuevo array de entradas (no muta el original).
 */
export function simularPartidosNoJugados(
  schedule: readonly ScheduleEntry[],
  opciones: SimularTemporadaOpciones,
): ScheduleEntry[] {
  const { semilla, ventajaLocal = VENTAJA_LOCAL_DEFECTO } = opciones;
  const resultado = schedule.slice();
  const historial: Record<string, Array<'V' | 'D'>> = {};

  const registrar = (teamId: string, gano: boolean): void => {
    if (!historial[teamId]) historial[teamId] = [];
    historial[teamId].push(gano ? 'V' : 'D');
  };

  // Resultados ya jugados (por el usuario) inicializan el historial de forma.
  for (const e of resultado) {
    if (e.played && e.result) {
      const ganoHome = e.result.ganador === 'home';
      registrar(e.homeTeamId, ganoHome);
      registrar(e.awayTeamId, !ganoHome);
    }
  }

  let juegoIdx = 0;
  for (let i = 0; i < resultado.length; i++) {
    const e = resultado[i];
    if (e.played) continue;
    juegoIdx += 1;
    const formaHome = formaReciente(historial[e.homeTeamId] ?? []);
    const formaAway = formaReciente(historial[e.awayTeamId] ?? []);
    const result = simularPartido(e.homeTeamId, e.awayTeamId, {
      semilla: (semilla * 31 + juegoIdx) >>> 0,
      formaHome,
      formaAway,
      ventajaLocal,
    });
    resultado[i] = { ...e, played: true, result };
    const ganoHome = result.ganador === 'home';
    registrar(e.homeTeamId, ganoHome);
    registrar(e.awayTeamId, !ganoHome);
  }

  return resultado;
}
