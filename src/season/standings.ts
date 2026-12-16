/**
 * PixelDunk — Clasificación de temporada regular (Fase 4).
 *
 * Calcula la clasificación por división y conferencia a partir de los partidos
 * jugados del calendario. Orden determinista con desempates por enfrentamiento
 * directo y diferencia de puntos.
 *
 * No modifica src/data/types.ts ni src/engine/types.ts.
 */

import type { Team } from '../data/types.ts';
import type { PartidoResultado, ScheduleEntry, StandingRow } from './types.ts';

/** Crea una fila de clasificación vacía para un equipo. */
function filaInicial(
  teamId: string,
  conferencia: 'Este' | 'Oeste',
  division: Team['division'],
): StandingRow {
  return {
    teamId,
    conferencia,
    division,
    partidosJugados: 0,
    victorias: 0,
    derrotas: 0,
    porcentaje: 0,
    puntosAFavor: 0,
    puntosEnContra: 0,
    diferenciaPuntos: 0,
  };
}

/** Victorias de un equipo en sus partidos directos contra otro equipo. */
function victoriasEnfrentamientoDirecto(
  schedule: readonly ScheduleEntry[],
  equipoA: string,
  equipoB: string,
): { victoriasA: number; victoriasB: number; partidos: number } {
  let victoriasA = 0;
  let victoriasB = 0;
  let partidos = 0;
  for (const e of schedule) {
    if (!e.played || !e.result) continue;
    const esAB =
      (e.homeTeamId === equipoA && e.awayTeamId === equipoB) ||
      (e.homeTeamId === equipoB && e.awayTeamId === equipoA);
    if (!esAB) continue;
    partidos += 1;
    const ganoA =
      (e.homeTeamId === equipoA && e.result.ganador === 'home') ||
      (e.awayTeamId === equipoA && e.result.ganador === 'away');
    if (ganoA) victoriasA += 1;
    else victoriasB += 1;
  }
  return { victoriasA, victoriasB, partidos };
}

/**
 * Comparador de clasificación. Orden:
 * 1. porcentaje (desc)
 * 2. enfrentamiento directo entre los dos equipos (desc victorias)
 * 3. diferencia de puntos (desc)
 * 4. puntos a favor (desc)
 * 5. id de equipo (asc, para determinismo total)
 */
function compararStandings(
  a: StandingRow,
  b: StandingRow,
  schedule: readonly ScheduleEntry[],
): number {
  if (b.porcentaje !== a.porcentaje) {
    return b.porcentaje - a.porcentaje;
  }
  const hth = victoriasEnfrentamientoDirecto(schedule, a.teamId, b.teamId);
  if (hth.partidos > 0 && hth.victoriasA !== hth.victoriasB) {
    return hth.victoriasB - hth.victoriasA;
  }
  if (b.diferenciaPuntos !== a.diferenciaPuntos) {
    return b.diferenciaPuntos - a.diferenciaPuntos;
  }
  if (b.puntosAFavor !== a.puntosAFavor) {
    return b.puntosAFavor - a.puntosAFavor;
  }
  return a.teamId.localeCompare(b.teamId);
}

/**
 * Calcula la clasificación por división y conferencia a partir de los partidos
 * jugados del calendario.
 */
export function calcularStandings(
  schedule: readonly ScheduleEntry[],
  equipos: readonly Team[],
): {
  porDivision: Record<Team['division'], StandingRow[]>;
  porConferencia: Record<'Este' | 'Oeste', StandingRow[]>;
} {
  const porId = new Map(equipos.map((e) => [e.id, e]));
  const filas = new Map<string, StandingRow>();

  const nuevaOObtener = (teamId: string): StandingRow => {
    let fila = filas.get(teamId);
    if (!fila) {
      const equipo = porId.get(teamId);
      if (!equipo) {
        throw new Error(`Equipo desconocido en el calendario: ${teamId}`);
      }
      fila = filaInicial(teamId, equipo.conferencia, equipo.division);
      filas.set(teamId, fila);
    }
    return fila;
  };

  // Acumular resultados de partidos jugados.
  for (const e of schedule) {
    if (!e.played || !e.result) continue;
    const local = nuevaOObtener(e.homeTeamId);
    const visitante = nuevaOObtener(e.awayTeamId);
    local.partidosJugados += 1;
    visitante.partidosJugados += 1;
    local.puntosAFavor += e.result.puntosHome;
    local.puntosEnContra += e.result.puntosAway;
    visitante.puntosAFavor += e.result.puntosAway;
    visitante.puntosEnContra += e.result.puntosHome;
    local.diferenciaPuntos =
      local.puntosAFavor - local.puntosEnContra;
    visitante.diferenciaPuntos =
      visitante.puntosAFavor - visitante.puntosEnContra;
    if (e.result.ganador === 'home') {
      local.victorias += 1;
      visitante.derrotas += 1;
    } else {
      visitante.victorias += 1;
      local.derrotas += 1;
    }
    local.porcentaje = local.victorias / local.partidosJugados;
    visitante.porcentaje = visitante.victorias / visitante.partidosJugados;
  }

  const todas = Array.from(filas.values());
  const porDivision: Record<Team['division'], StandingRow[]> = {
    Atlántica: [],
    Central: [],
    Sureste: [],
    Noroeste: [],
    Pacífico: [],
    Suroeste: [],
  };
  const porConferencia: Record<'Este' | 'Oeste', StandingRow[]> = {
    Este: [],
    Oeste: [],
  };

  for (const fila of todas) {
    porDivision[fila.division].push(fila);
    porConferencia[fila.conferencia].push(fila);
  }

  for (const division of Object.keys(porDivision) as Team['division'][]) {
    porDivision[division].sort((a, b) => compararStandings(a, b, schedule));
  }
  for (const conferencia of Object.keys(porConferencia) as ('Este' | 'Oeste')[]) {
    porConferencia[conferencia].sort((a, b) => compararStandings(a, b, schedule));
  }

  return { porDivision, porConferencia };
}

/** Devuelve los 8 mejores equipos de una conferencia (clasificados a playoffs). */
export function top8Playoffs(
  conferencia: 'Este' | 'Oeste',
  clasificacion: Record<'Este' | 'Oeste', StandingRow[]>,
): StandingRow[] {
  return clasificacion[conferencia].slice(0, 8);
}
