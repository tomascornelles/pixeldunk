/**
 * PixelDunk — Pruebas del generador de calendario de temporada (Fase 4).
 *
 * Valida src/season/schedule.ts:
 *   - exactamente 1.230 partidos (30 equipos × 82 / 2)
 *   - 82 partidos por equipo
 *   - 41 local y 41 visita por equipo
 *   - ningún equipo juega dos veces en la misma jornada (15 partidos por jornada)
 *   - cada rival divisional se enfrenta exactamente 4 veces
 *   - determinismo por seed (mismo seed = mismo calendario; distinto seed = distinto)
 *
 * No toca motor de partido, IA, UI, storage ni datos de equipos.
 */

import { describe, it, expect } from 'vitest';
import { generarSchedule } from './schedule.ts';
import { EQUIPOS_NBA } from '../data/teams.ts';
import type { ScheduleEntry } from './types.ts';

const IDEQUIPOS = EQUIPOS_NBA.map((e) => e.id);

function aparicionesPorEquipo(schedule: ScheduleEntry[]) {
  const counts = new Map<string, { total: number; local: number; visita: number }>();
  for (const id of IDEQUIPOS) {
    counts.set(id, { total: 0, local: 0, visita: 0 });
  }
  for (const e of schedule) {
    const h = counts.get(e.homeTeamId)!;
    const a = counts.get(e.awayTeamId)!;
    h.total += 1;
    h.local += 1;
    a.total += 1;
    a.visita += 1;
  }
  return counts;
}

function partidosPorJornada(schedule: ScheduleEntry[]) {
  const porJornada = new Map<number, ScheduleEntry[]>();
  for (const e of schedule) {
    const arr = porJornada.get(e.jornada) ?? [];
    arr.push(e);
    porJornada.set(e.jornada, arr);
  }
  return porJornada;
}

describe('Generador de calendario de temporada', () => {
  it('genera exactamente 1.230 partidos (30 equipos × 82 / 2)', () => {
    const schedule = generarSchedule({ semilla: 42 });
    expect(schedule.length).toBe(30 * 82 / 2); // 1230
  });

  it('cada equipo disputa exactamente 82 partidos', () => {
    const schedule = generarSchedule({ semilla: 42 });
    const counts = aparicionesPorEquipo(schedule);
    for (const id of IDEQUIPOS) {
      expect(counts.get(id)!.total).toBe(82);
    }
  });

  it('equilibrio local/visita: 41 y 41 por equipo', () => {
    const schedule = generarSchedule({ semilla: 42 });
    const counts = aparicionesPorEquipo(schedule);
    for (const id of IDEQUIPOS) {
      const c = counts.get(id)!;
      expect(c.local).toBe(41);
      expect(c.visita).toBe(41);
    }
  });

  it('ningún equipo juega dos veces en la misma jornada; 15 partidos por jornada', () => {
    const schedule = generarSchedule({ semilla: 42 });
    const porJornada = partidosPorJornada(schedule);
    expect(porJornada.size).toBe(82);
    for (const [jornada, partidos] of porJornada) {
      expect(partidos.length).toBe(15);
      const equiposEnJornada: string[] = [];
      for (const e of partidos) {
        equiposEnJornada.push(e.homeTeamId, e.awayTeamId);
      }
      expect(new Set(equiposEnJornada).size).toBe(equiposEnJornada.length); // sin duplicados
    }
  });

  it('cada rival divisional se enfrenta exactamente 4 veces', () => {
    const schedule = generarSchedule({ semilla: 42 });
    const porEquipo = new Map<string, ScheduleEntry[]>();
    for (const e of schedule) {
      (porEquipo.get(e.homeTeamId) ??= []).push(e);
      (porEquipo.get(e.awayTeamId) ??= []).push(e);
    }
    const divisiones: Record<string, string[]> = {};
    for (const equipo of EQUIPOS_NBA) {
      (divisiones[equipo.division] ??= []).push(equipo.id);
    }
    for (const ids of Object.values(divisiones)) {
      for (let i = 0; i < ids.length; i++) {
        for (let j = i + 1; j < ids.length; j++) {
          const a = ids[i];
          const b = ids[j];
          let enfrentamientos = 0;
          for (const e of schedule) {
            if (
              (e.homeTeamId === a && e.awayTeamId === b) ||
              (e.homeTeamId === b && e.awayTeamId === a)
            ) {
              enfrentamientos += 1;
            }
          }
          expect(enfrentamientos).toBe(4);
        }
      }
    }
  });

  it('no hay emparejamientos home/away duplicados más allá de lo pactado (máximo 4)', () => {
    const schedule = generarSchedule({ semilla: 42 });
    const conteo = new Map<string, number>();
    for (const e of schedule) {
      const clave = `${e.homeTeamId}|${e.awayTeamId}`;
      conteo.set(clave, (conteo.get(clave) ?? 0) + 1);
    }
    for (const c of conteo.values()) {
      expect(c).toBeLessThanOrEqual(4);
    }
  });

  it('es determinista por seed: mismo seed produce el mismo calendario', () => {
    const a = generarSchedule({ semilla: 123 });
    const b = generarSchedule({ semilla: 123 });
    expect(JSON.stringify(a)).toBe(JSON.stringify(b));
  });

  it('distinto seed produce un calendario distinto', () => {
    const a = generarSchedule({ semilla: 1 });
    const b = generarSchedule({ semilla: 2 });
    expect(JSON.stringify(a)).not.toBe(JSON.stringify(b));
  });

  it('todas las entradas tienen los campos requeridos y played=false inicialmente', () => {
    const schedule = generarSchedule({ semilla: 42 });
    for (const e of schedule) {
      expect(typeof e.id).toBe('string');
      expect(typeof e.jornada).toBe('number');
      expect(e.jornada).toBeGreaterThanOrEqual(1);
      expect(e.jornada).toBeLessThanOrEqual(82);
      expect(typeof e.homeTeamId).toBe('string');
      expect(typeof e.awayTeamId).toBe('string');
      expect(e.homeTeamId).not.toBe(e.awayTeamId);
      expect(e.played).toBe(false);
      expect(e.result).toBeUndefined();
    }
  });
});
