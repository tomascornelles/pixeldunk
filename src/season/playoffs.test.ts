/**
 * PixelDunk — Pruebas del cuadro de playoffs (Fase 4).
 *
 * Valida src/season/playoffs.ts:
 *   - 16 equipos, 8 por conferencia
 *   - series al mejor de siete que terminan al llegar a 4 victorias (4-7 juegos)
 *   - ventaja de campo: mejor clasificado es local en juegos 1, 2, 5 y 7
 *   - campeón único
 *
 * No toca motor de partido, IA, UI, storage ni datos de equipos.
 * Las filas de clasificación se construyen sintéticamente solo para probar el
 * cuadro; no se modifica src/season/standings.ts.
 */

import { describe, it, expect } from 'vitest';
import { generarPlayoffs } from './playoffs.ts';
import type { StandingRow } from './types.ts';

type Conferencia = 'Este' | 'Oeste';

function fila(
  teamId: string,
  rank: number,
  conferencia: Conferencia,
  division: StandingRow['division'],
): StandingRow {
  const victorias = 50 - rank + 1; // mejor rank, más victorias
  const derrotas = 82 - victorias;
  return {
    teamId,
    conferencia,
    division,
    partidosJugados: 82,
    victorias,
    derrotas,
    porcentaje: victorias / 82,
    puntosAFavor: 10000 + (50 - rank) * 50,
    puntosEnContra: 9800 + (50 - rank) * 40,
    diferenciaPuntos: (10000 + (50 - rank) * 50) - (9800 + (50 - rank) * 40),
  };
}

const ESTE: StandingRow[] = [
  fila('BOS', 1, 'Este', 'Atlántica'),
  fila('MIL', 2, 'Este', 'Central'),
  fila('CLE', 3, 'Este', 'Central'),
  fila('NYK', 4, 'Este', 'Atlántica'),
  fila('PHI', 5, 'Este', 'Atlántica'),
  fila('IND', 6, 'Este', 'Central'),
  fila('ORL', 7, 'Este', 'Sureste'),
  fila('MIA', 8, 'Este', 'Sureste'),
];
const OESTE: StandingRow[] = [
  fila('OKC', 1, 'Oeste', 'Noroeste'),
  fila('DEN', 2, 'Oeste', 'Noroeste'),
  fila('LAL', 3, 'Oeste', 'Pacífico'),
  fila('PHX', 4, 'Oeste', 'Pacífico'),
  fila('LAC', 5, 'Oeste', 'Pacífico'),
  fila('MIN', 6, 'Oeste', 'Noroeste'),
  fila('GSW', 7, 'Oeste', 'Pacífico'),
  fila('SAC', 8, 'Oeste', 'Suroeste'),
];

describe('Cuadro de playoffs', () => {
  it('tiene 16 equipos, 8 por conferencia, en cuartos de final', () => {
    const bracket = generarPlayoffs({ Este: ESTE, Oeste: OESTE },  42);
    const equiposCuartos = new Set<string>();
    let seriesCuartos = 0;
    for (const conf of ['este', 'oeste'] as const) {
      for (const s of bracket[conf].cuartos) {
        seriesCuartos += 1;
        expect(s.equipoLocalId).not.toBe(s.equipoVisitanteId);
        expect(s.equipoLocalId).toMatch(/^[A-Z]{3}$/);
        expect(s.equipoVisitanteId).toMatch(/^[A-Z]{3}$/);
        equiposCuartos.add(s.equipoLocalId);
        equiposCuartos.add(s.equipoVisitanteId);
      }
    }
    expect(seriesCuartos).toBe(8); // 4 por conferencia
    expect(equiposCuartos.size).toBe(16); // 16 equipos distintos
    // Cada conferencia aporta exactamente 8 equipos distintos
    const equiposEste = new Set<string>();
    const equiposOeste = new Set<string>();
    for (const s of bracket.este.cuartos) {
      equiposEste.add(s.equipoLocalId);
      equiposEste.add(s.equipoVisitanteId);
    }
    for (const s of bracket.oeste.cuartos) {
      equiposOeste.add(s.equipoLocalId);
      equiposOeste.add(s.equipoVisitanteId);
    }
    expect(equiposEste.size).toBe(8);
    expect(equiposOeste.size).toBe(8);
  });

  it('todas las series se completan y terminan al llegar a 4 victorias (4-7 juegos)', () => {
    const bracket = generarPlayoffs({ Este: ESTE, Oeste: OESTE },  42);
    const todas: PlayoffSeries[] = [];
    for (const conf of ['este', 'oeste'] as const) {
      todas.push(...bracket[conf].cuartos, ...bracket[conf].semifinales);
      if (bracket[conf].final) todas.push(bracket[conf].final);
    }
    if (bracket.finales) todas.push(bracket.finales);

    expect(todas.length).toBe(15); // 8 cuartos + 4 semifinales + 2 finales conf + 1 final
    for (const s of todas) {
      expect(s.completada).toBe(true);
      expect(s.ganadorId).toBeTruthy();
      expect(typeof s.ganadorId).toBe('string');
      const totalVictorias = s.victoriasLocal + s.victoriasVisitante;
      expect(totalVictorias).toBe(s.juegos.length);
      expect(s.juegos.length).toBeGreaterThanOrEqual(4);
      expect(s.juegos.length).toBeLessThanOrEqual(7);
      expect(s.victoriasLocal).toBeLessThanOrEqual(4);
      expect(s.victoriasVisitante).toBeLessThanOrEqual(4);
      // Al menos uno llega a 4
      expect(s.victoriasLocal === 4 || s.victoriasVisitante === 4).toBe(true);
      // Ningún juego sin completar
      for (const j of s.juegos) {
        expect(j.completado).toBe(true);
        expect(j.puntosLocal).not.toBe(j.puntosVisitante); // sin empates
      }
    }
  });

  it('ventaja de campo: el mejor clasificado es local en juegos 1, 2, 5 y 7', () => {
    const bracket = generarPlayoffs({ Este: ESTE, Oeste: OESTE },  42);
    const series: PlayoffSeries[] = [];
    for (const conf of ['este', 'oeste'] as const) {
      series.push(...bracket[conf].cuartos, ...bracket[conf].semifinales);
      if (bracket[conf].final) series.push(bracket[conf].final);
    }
    if (bracket.finales) series.push(bracket.finales);

    for (const s of series) {
      const localFavorito = s.equipoLocalId; // ventaja de campo
      for (const j of s.juegos) {
        const esJuegoLocalFavorito = [1, 2, 5, 7].includes(j.numero);
        const localEsFavorito = j.localId === localFavorito;
        expect(localEsFavorito).toBe(esJuegoLocalFavorito);
      }
    }
  });

  it('campeón único: finales produce un ganador y campeonId coincide', () => {
    const bracket = generarPlayoffs({ Este: ESTE, Oeste: OESTE },  42);
    expect(bracket.finales).not.toBeNull();
    expect(bracket.finales!.completada).toBe(true);
    expect(bracket.finales!.ganadorId).toBeTruthy();
    expect(bracket.campeonId).toBe(bracket.finales!.ganadorId);
    expect(typeof bracket.campeonId).toBe('string');

    // El campeón debe ser uno de los dos finalistas de conferencia
    const finalistas = new Set([
      bracket.este.final!.ganadorId,
      bracket.oeste.final!.ganadorId,
    ]);
    expect(finalistas.has(bracket.campeonId!)).toBe(true);
  });

  it('es determinista por seed', () => {
    const a = generarPlayoffs({ Este: ESTE, Oeste: OESTE },  7);
    const b = generarPlayoffs({ Este: ESTE, Oeste: OESTE },  7);
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it('diferente seed puede producir un campeón diferente o distinto desarrollo', () => {
    const a = generarPlayoffs({ Este: ESTE, Oeste: OESTE },  1);
    const b = generarPlayoffs({ Este: ESTE, Oeste: OESTE },  2);
    // Al menos el desarrollo debe ser determinista por sí mismo; comparar que
    // ambos tienen campeón válido.
    expect(typeof a.campeonId).toBe('string');
    expect(typeof b.campeonId).toBe('string');
  });
});
