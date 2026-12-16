/**
 * PixelDunk — Generador de calendario de temporada regular (Fase 4).
 *
 * Produce 1.230 partidos (30 equipos × 82 / 2) deterministas por seed.
 * Estructura por equipo:
 *   - División: 4 partidos contra cada rival divisional (2 local / 2 visita) = 16
 *   - Conferencia fuera de división: 36 partidos
 *       (6 rivales × 4 partidos + 4 rivales × 3 partidos) = 18 local / 18 visita
 *   - Otra conferencia: 30 partidos (15 rivales × 2, 1 local / 1 visita) = 15 local / 15 visita
 * Total: 82 partidos, 41 local y 41 visita por equipo.
 *
 * No hay partidos duplicados inválidos: ningún equipo juega dos veces en la
 * misma jornada y cada emparejamiento respeta la cantidad de partidos pactada.
 * El grafo de series de 3 partidos es 4-regular y se orienta con un circuito
 * euleriano, de modo que cada equipo es local-favorito en exactamente 2 series
 * (2 local / 1 visita) y visitante-favorito en 2 (1 local / 2 visita),
 * garantizando el equilibrio 41/41.
 *
 * Las plantillas de jugadores están vacías (sin fuente de nombres reales),
 * por lo que el calendario no depende de datos de jugadores, solo de los IDs
 * de equipo de src/data/teams.ts.
 */

import type { Team } from '../data/types.ts';
import {
  EQUIPOS_NBA,
  EQUIPOS_POR_CONFERENCIA,
  EQUIPOS_POR_DIVISION,
} from '../data/teams.ts';
import type { ScheduleEntry } from './types.ts';

const EQUIPOS_POR_ESPERADO = 30;
const PARTIDOS_POR_EQUIPO = 82;
const JORNADAS = 82;
const TOTAL_PARTIDOS_ESPERADO = (EQUIPOS_POR_ESPERADO * PARTIDOS_POR_EQUIPO) / 2; // 1230

type Conferencia = 'Este' | 'Oeste';

const DIVISIONES_POR_CONFERENCIA: Record<Conferencia, Team['division'][]> = {
  Este: ['Atlántica', 'Central', 'Sureste'],
  Oeste: ['Noroeste', 'Pacífico', 'Suroeste'],
};

interface PartidoSinJornada {
  homeTeamId: string;
  awayTeamId: string;
}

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

function mezclar<T>(array: readonly T[], aleatorio: () => number): T[] {
  const copia = array.slice();
  for (let i = copia.length - 1; i > 0; i--) {
    const j = Math.floor(aleatorio() * (i + 1));
    [copia[i], copia[j]] = [copia[j], copia[i]];
  }
  return copia;
}

function ordenarClave(a: string, b: string): string {
  return a < b ? `${a}|${b}` : `${b}|${a}`;
}

function hashCombinar(semilla: number, intento: number): number {
  return (((semilla >>> 0) * 31 + (intento >>> 0)) >>> 0) ^ 0x9e3779b9;
}

/**
 * Orientación euleriana de un grafo no dirigido con todos los grados pares.
 * Devuelve, por cada arista (clave ordenada "A|B"), el equipo local-favorito
 * (el extremo de donde sale la arista orientada). Como todos los grados son
 * pares (4), cada vértice queda con grado de salida = grado de entrada = 2.
 */
function orientarEuleriano(aristas: readonly [string, string][]): Map<string, string> {
  const localFavorito = new Map<string, string>();
  const adj = new Map<string, Array<{ vecino: string; clave: string }>>();
  for (const [a, b] of aristas) {
    const clave = ordenarClave(a, b);
    (adj.get(a) ??= []).push({ vecino: b, clave });
    (adj.get(b) ??= []).push({ vecino: a, clave });
  }
  const usada = new Set<string>();

  for (const inicio of adj.keys()) {
    const pila: string[] = [inicio];
    const circuito: string[] = [];
    while (pila.length > 0) {
      const v = pila[pila.length - 1];
      const aristasV = adj.get(v);
      let siguiente: { vecino: string; clave: string } | undefined;
      if (aristasV) {
        for (const e of aristasV) {
          if (!usada.has(e.clave)) {
            siguiente = e;
            break;
          }
        }
      }
      if (siguiente) {
        usada.add(siguiente.clave);
        pila.push(siguiente.vecino);
      } else {
        circuito.push(pila.pop()!);
      }
    }
    // circuito tiene vértices en orden del circuito euleriano; orientar cada arista
    // del circuito en el sentido del recorrido (circuito[i] -> circuito[i+1]).
    for (let i = 0; i < circuito.length - 1; i++) {
      const x = circuito[i];
      const y = circuito[i + 1];
      localFavorito.set(ordenarClave(x, y), x);
    }
  }
  return localFavorito;
}

/**
 * Asigna los partidos a jornadas (1..82) de modo que ningún equipo juegue dos
 * veces en la misma jornada. Como cada equipo disputa exactamente 82 partidos
 * y hay 82 jornadas, cada equipo juega exactamente una vez por jornada y cada
 * jornada es un emparejamiento perfecto de 15 partidos.
 * Usa reintentos con distinto mezclado si el azar queda atascado.
 */
function asignarJornadas(
  partidos: readonly PartidoSinJornada[],
  jornadas: number,
  semilla: number,
): Array<{ jornada: number; homeTeamId: string; awayTeamId: string }> {
  let intento = 0;
  const maxIntentos = 300;
  while (intento < maxIntentos) {
    intento += 1;
    const aleatorio = crearPRNG(hashCombinar(semilla, intento));
    const barajado = mezclar(partidos, aleatorio);
    const usado = Array.from({ length: jornadas + 1 }, () => new Set<string>());
    const resultado: Array<{
      jornada: number;
      homeTeamId: string;
      awayTeamId: string;
    }> = [];
    let pendiente = barajado;
    let progreso = true;
    while (pendiente.length > 0 && progreso) {
      const siguiente: PartidoSinJornada[] = [];
      for (const p of pendiente) {
        let colocada = false;
        for (let j = 1; j <= jornadas; j++) {
          const setJ = usado[j];
          if (!setJ.has(p.homeTeamId) && !setJ.has(p.awayTeamId)) {
            setJ.add(p.homeTeamId);
            setJ.add(p.awayTeamId);
            resultado.push({
              jornada: j,
              homeTeamId: p.homeTeamId,
              awayTeamId: p.awayTeamId,
            });
            colocada = true;
            break;
          }
        }
        if (!colocada) {
          siguiente.push(p);
        }
      }
      progreso = siguiente.length < pendiente.length;
      pendiente = siguiente;
    }
    if (pendiente.length === 0) {
      return resultado;
    }
  }
  throw new Error(
    'No se pudo asignar el calendario a jornadas tras muchos intentos',
  );
}

/**
 * Genera el calendario completo de temporada regular, determinista por seed.
 */
export function generarSchedule(opciones: {
  semilla: number;
  temporada?: string;
}): ScheduleEntry[] {
  const { semilla } = opciones;

  const equipos = EQUIPOS_NBA as readonly Team[];
  if (equipos.length !== EQUIPOS_POR_ESPERADO) {
    throw new Error(
      `Se esperaban ${EQUIPOS_POR_ESPERADO} equipos, se encontraron ${equipos.length}`,
    );
  }
  const porId = new Map(equipos.map((e) => [e.id, e]));
  const conferencias: Conferencia[] = ['Este', 'Oeste'];

  // Validar estructura: 15 por conferencia, 5 por división.
  for (const c of conferencias) {
    const eq = equipos.filter((e) => e.conferencia === c);
    if (eq.length !== 15) {
      throw new Error(`Conferencia ${c}: se esperaban 15 equipos, se encontraron ${eq.length}`);
    }
  }
  const divisiones: Team['division'][] = [
    'Atlántica', 'Central', 'Sureste', 'Noroeste', 'Pacífico', 'Suroeste',
  ];
  for (const d of divisiones) {
    const eq = EQUIPOS_POR_DIVISION[d];
    if (eq.length !== 5) {
      throw new Error(`División ${d}: se esperaban 5 equipos`);
    }
  }

  const partidos: PartidoSinJornada[] = [];

  // ━━ 1. Partidos divisionales: 4 contra cada rival (2 local / 2 visita).
  for (const division of divisiones) {
    const divEq = EQUIPOS_POR_DIVISION[division];
    for (let i = 0; i < divEq.length; i++) {
      for (let j = i + 1; j < divEq.length; j++) {
        const a = divEq[i].id;
        const b = divEq[j].id;
        partidos.push({ homeTeamId: a, awayTeamId: b });
        partidos.push({ homeTeamId: a, awayTeamId: b });
        partidos.push({ homeTeamId: b, awayTeamId: a });
        partidos.push({ homeTeamId: b, awayTeamId: a });
      }
    }
  }

  // ━━ 2. Partidos de conferencia fuera de división.
  //    Grafo 4-regular mutuo: cada equipo juega 3 partidos contra 4 rivales de
  //    otras divisiones de su conferencia (patrón cíclico entre las 3 divisiones)
  //    y 4 partidos contra los 6 rivales restantes.
  const series3Partidos = new Set<string>(); // claves ordenadas "A|B"
  for (const conf of conferencias) {
    const divs = DIVISIONES_POR_CONFERENCIA[conf];
    for (let d = 0; d < divs.length; d++) {
      const d1 = divs[d];
      const d2 = divs[(d + 1) % divs.length];
      const e1 = EQUIPOS_POR_DIVISION[d1];
      const e2 = EQUIPOS_POR_DIVISION[d2];
      for (let k = 0; k < 5; k++) {
        series3Partidos.add(ordenarClave(e1[k].id, e2[k].id));
        series3Partidos.add(ordenarClave(e1[k].id, e2[(k + 1) % 5].id));
      }
    }
  }

  // Orientación euleriana del grafo de series de 3 partidos por conferencia.
  const localFavorito3P = new Map<string, string>(); // clave ordenada -> equipo local-favorito
  for (const conf of conferencias) {
    const aristas: Array<[string, string]> = [];
    for (const clave of series3Partidos) {
      const [a, b] = clave.split('|') as [string, string];
      if (porId.get(a)!.conferencia === conf && porId.get(b)!.conferencia === conf) {
        aristas.push([a, b]);
      }
    }
    const orientacion = orientarEuleriano(aristas);
    for (const [a, b] of aristas) {
      const clave = ordenarClave(a, b);
      localFavorito3P.set(clave, orientacion.get(clave)!);
    }
  }

  for (const conf of conferencias) {
    const confEq = EQUIPOS_POR_CONFERENCIA[conf];
    for (let i = 0; i < confEq.length; i++) {
      for (let j = i + 1; j < confEq.length; j++) {
        const a = confEq[i].id;
        const b = confEq[j].id;
        if (porId.get(a)!.division === porId.get(b)!.division) {
          continue; // misma división: ya se cubrió en el paso 1
        }
        const clave = ordenarClave(a, b);
        if (series3Partidos.has(clave)) {
          // Serie de 3 partidos: el local-favorito juega 2 local / 1 visita.
          const fav = localFavorito3P.get(clave);
          if (fav === a) {
            partidos.push({ homeTeamId: a, awayTeamId: b });
            partidos.push({ homeTeamId: a, awayTeamId: b });
            partidos.push({ homeTeamId: b, awayTeamId: a });
          } else if (fav === b) {
            partidos.push({ homeTeamId: b, awayTeamId: a });
            partidos.push({ homeTeamId: b, awayTeamId: a });
            partidos.push({ homeTeamId: a, awayTeamId: b });
          } else {
            throw new Error(`Sin orientación para serie de 3P ${a}-${b}`);
          }
        } else {
          // Serie de 4 partidos: 2 local / 2 visita cada uno.
          partidos.push({ homeTeamId: a, awayTeamId: b });
          partidos.push({ homeTeamId: a, awayTeamId: b });
          partidos.push({ homeTeamId: b, awayTeamId: a });
          partidos.push({ homeTeamId: b, awayTeamId: a });
        }
      }
    }
  }

  // ━━ 3. Partidos inter-conferencia: 2 contra cada equipo de la otra conferencia (1 local / 1 visita).
  const este = EQUIPOS_POR_CONFERENCIA.Este;
  const oeste = EQUIPOS_POR_CONFERENCIA.Oeste;
  for (const e of este) {
    for (const o of oeste) {
      partidos.push({ homeTeamId: e.id, awayTeamId: o.id });
      partidos.push({ homeTeamId: o.id, awayTeamId: e.id });
    }
  }

  if (partidos.length !== TOTAL_PARTIDOS_ESPERADO) {
    throw new Error(
      `Calendario mal construido: ${partidos.length} partidos, se esperaban ${TOTAL_PARTIDOS_ESPERADO}`,
    );
  }

  // ━━ 4. Asignar a jornadas.
  const asignaciones = asignarJornadas(partidos, JORNADAS, semilla);

  return asignaciones.map((entrada, i) => ({
    id: `P${String(i + 1).padStart(4, '0')}`,
    jornada: entrada.jornada,
    homeTeamId: entrada.homeTeamId,
    awayTeamId: entrada.awayTeamId,
    played: false,
  }));
}
