/**
 * PixelDunk — Cuadro de playoffs (Fase 4).
 *
 * Genera y simula el cuadro completo de playoffs: 16 equipos (8 por conferencia),
 * series al mejor de siete con ventaja de campo (2-2-1-1-1: el mejor clasificado
 * es local en los juegos 1, 2, 5 y 7), finales de conferencia y final del
 * campeonato. Sin Play-In.
 *
 * Cada serie se simula estadísticamente con src/season/simulate.ts (modelo de
 * resumen, no el motor 5×5), determinista por seed.
 */

import type {
  PartidoSerieJuego,
  PlayoffBracket,
  PlayoffSeries,
  StandingRow,
} from './types.ts';
import { simularPartido } from './simulate.ts';

type Conferencia = 'Este' | 'Oeste';

type RondaSerie = 'cuartos' | 'semifinalesConferencia' | 'finalesConferencia' | 'finales';

interface EquipoSemilla {
  teamId: string;
  rank: number; // 1 = mejor clasificado de la conferencia
}

const JUEGOS_LOCAL_FAVORITO = new Set([1, 2, 5, 7]); // ventaja de campo 2-2-1-1-1

/**
 * Simula una serie al mejor de siete. Devuelve cuando un equipo llega a 4
 * victorias (entre 4 y 7 juegos). `localFavoritoId` tiene ventaja de campo.
 */
function simularSerieMejorDe7(opciones: {
  idA: string;
  idB: string;
  localFavoritoId: string;
  ronda: RondaSerie;
  idSerie: string;
  semilla: number;
}): PlayoffSeries {
  const { idA, idB, localFavoritoId, ronda, idSerie, semilla } = opciones;
  const equipoVisitanteId = localFavoritoId === idA ? idB : idA;
  const juegos: PartidoSerieJuego[] = [];
  let victoriasLocal = 0; // victorias del equipoLocalId (localFavoritoId)
  let victoriasVisitante = 0;
  let completada = false;
  let ganadorId: string | null = null;

  for (let n = 1; n <= 7; n++) {
    if (victoriasLocal === 4 || victoriasVisitante === 4) {
      break;
    }
    const esLocalFavorito = JUEGOS_LOCAL_FAVORITO.has(n);
    const localId = esLocalFavorito ? localFavoritoId : equipoVisitanteId;
    const visitanteId = esLocalFavorito ? equipoVisitanteId : localFavoritoId;
    const result = simularPartido(localId, visitanteId, {
      semilla: (semilla * 100 + n) >>> 0,
      ventajaLocal: 3,
    });
    const ganador = result.ganador === 'home' ? localId : visitanteId;
    const ganadorRol = result.ganador === 'home' ? 'local' : 'visitante';
    if (ganador === localFavoritoId) {
      victoriasLocal += 1;
    } else {
      victoriasVisitante += 1;
    }
    juegos.push({
      numero: n,
      localId,
      visitanteId,
      puntosLocal: result.puntosHome,
      puntosVisitante: result.puntosAway,
      ganador: ganadorRol,
      completado: true,
    });
    if (victoriasLocal === 4) {
      ganadorId = localFavoritoId;
      completada = true;
      break;
    }
    if (victoriasVisitante === 4) {
      ganadorId = equipoVisitanteId;
      completada = true;
      break;
    }
  }

  return {
    id: idSerie,
    ronda,
    equipoLocalId: localFavoritoId,
    equipoVisitanteId,
    juegos,
    victoriasLocal,
    victoriasVisitante,
    ganadorId,
    completada,
  };
}

/**
 * Ejecuta los playoffs de una conferencia y devuelve sus series y campeón.
 * Los equipos deben llegar ordenados por clasificación (rank 1 = mejor).
 */
function playoffsConferencia(
  clasificados: StandingRow[],
  conferencia: Conferencia,
  semillaBase: number,
): { series: PlayoffSeries[]; campeonId: string } {
  const equipos: EquipoSemilla[] = clasificados.slice(0, 8).map((f, i) => ({
    teamId: f.teamId,
    rank: i + 1,
  }));
  const rankOf = new Map(equipos.map((e, i) => [e.teamId, i + 1]));
  const series: PlayoffSeries[] = [];
  let semilla = semillaBase;

  const simular = (idA: string, idB: string, localFavoritoId: string, ronda: RondaSerie, etiqueta: string): PlayoffSeries => {
    const s = simularSerieMejorDe7({
      idA, idB, localFavoritoId, ronda, idSerie: etiqueta, semilla,
    });
    semilla += 1;
    series.push(s);
    return s;
  };

  // Cuartos de final: (1v8, 4v5, 2v7, 3v6) por posición en el ranking.
  const parejasCuartos: Array<[number, number]> = [[0, 7], [3, 4], [1, 6], [2, 5]];
  const ganadoresCuartos: EquipoSemilla[] = [];
  for (const [ia, ib] of parejasCuartos) {
    const a = equipos[ia];
    const b = equipos[ib];
    const s = simular(a.teamId, b.teamId, a.teamId, 'cuartos', `cuartos-${conferencia}-${a.rank}-${b.rank}`);
    const ganadorId = s.ganadorId!;
    ganadoresCuartos.push({ teamId: ganadorId, rank: rankOf.get(ganadorId)! });
  }
  // Reseed de semifinales por ranking original (mejor vs peor).
  ganadoresCuartos.sort((x, y) => x.rank - y.rank);
  const parejasSemis: Array<[number, number]> = [[0, 3], [1, 2]];
  const ganadoresSemis: EquipoSemilla[] = [];
  for (const [ia, ib] of parejasSemis) {
    const a = ganadoresCuartos[ia];
    const b = ganadoresCuartos[ib];
    const s = simular(a.teamId, b.teamId, a.teamId, 'semifinalesConferencia', `semifinales-${conferencia}-${a.rank}-${b.rank}`);
    const ganadorId = s.ganadorId!;
    ganadoresSemis.push({ teamId: ganadorId, rank: rankOf.get(ganadorId)! });
  }
  // Final de conferencia: mejor rank tiene ventaja de campo.
  const aFinal = ganadoresSemis[0];
  const bFinal = ganadoresSemis[1];
  const localFavoritoFinal = aFinal.rank <= bFinal.rank ? aFinal.teamId : bFinal.teamId;
  const finalConf = simular(
    aFinal.teamId,
    bFinal.teamId,
    localFavoritoFinal,
    'finalesConferencia',
    `finales-conferencia-${conferencia}`,
  );
  const campeonId = finalConf.ganadorId!;

  return { series, campeonId };
}

/** Récord (porcentaje y diferencia de puntos) de un equipo en la clasificación. */
function recordDe(
  clasificacion: StandingRow[],
  teamId: string,
): { porcentaje: number; diferenciaPuntos: number } {
  const fila = clasificacion.find((f) => f.teamId === teamId);
  if (!fila) {
    return { porcentaje: 0, diferenciaPuntos: 0 };
  }
  return { porcentaje: fila.porcentaje, diferenciaPuntos: fila.diferenciaPuntos };
}

/**
 * Genera y simula el cuadro completo de playoffs.
 * `porConferencia` debe contener la clasificación completa de cada conferencia
 * (ya ordenada); se toman los 8 mejores de cada una.
 */
export function generarPlayoffs(
  porConferencia: Record<Conferencia, StandingRow[]>,
  semilla: number,
): PlayoffBracket {
  const esteClasificados = porConferencia.Este.slice(0, 8);
  const oesteClasificados = porConferencia.Oeste.slice(0, 8);

  const playoffsEste = playoffsConferencia(esteClasificados, 'Este', semilla);
  const playoffsOeste = playoffsConferencia(oesteClasificados, 'Oeste', semilla + 1000);

  const campeonEste = playoffsEste.campeonId;
  const campeonOeste = playoffsOeste.campeonId;

  // Ventaja de campo en la final: mejor récord de temporada regular.
  const recEste = recordDe(porConferencia.Este, campeonEste);
  const recOeste = recordDe(porConferencia.Oeste, campeonOeste);
  const localFavoritoFinal =
    recEste.porcentaje > recOeste.porcentaje ||
    (recEste.porcentaje === recOeste.porcentaje &&
      recEste.diferenciaPuntos >= recOeste.diferenciaPuntos)
      ? campeonEste
      : campeonOeste;

  const finales = simularSerieMejorDe7({
    idA: campeonEste,
    idB: campeonOeste,
    localFavoritoId: localFavoritoFinal,
    ronda: 'finales',
    idSerie: `finales-${semilla}`,
    semilla: semilla + 2000,
  });

  const bracket: PlayoffBracket = {
    este: {
      cuartos: playoffsEste.series.filter((s) => s.ronda === 'cuartos'),
      semifinales: playoffsEste.series.filter((s) => s.ronda === 'semifinalesConferencia'),
      final: playoffsEste.series.find((s) => s.ronda === 'finalesConferencia') ?? null,
    },
    oeste: {
      cuartos: playoffsOeste.series.filter((s) => s.ronda === 'cuartos'),
      semifinales: playoffsOeste.series.filter((s) => s.ronda === 'semifinalesConferencia'),
      final: playoffsOeste.series.find((s) => s.ronda === 'finalesConferencia') ?? null,
    },
    finales,
    campeonId: finales.ganadorId,
  };
  return bracket;
}
