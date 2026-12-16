/**
 * PixelDunk — Pruebas de los 30 equipos NBA (Vitest).
 *
 * Valida la integridad estructural de src/data/teams.ts:
 *   - exactamente 30 equipos
 *   - 2 conferencias (Este / Oeste), 15 equipos cada una
 *   - 6 divisiones, 5 equipos cada una
 *   - ids únicos
 *   - colores válidos (formato hexadecimal)
 *   - origen 'original' en todos los equipos
 *   - plantillas vacías (laguna de datos verifiables; aceptada y declarada)
 *
 * No modifica src/data/types.ts ni src/data/teams.ts.
 */

import { describe, it, expect } from 'vitest';
import {
  EQUIPOS_NBA,
  EQUIPOS_POR_CONFERENCIA,
  EQUIPOS_POR_DIVISION,
  DIVISIONES,
} from './teams.ts';

const HEX_COLOR = /^#([0-9A-Fa-f]{6}|[0-9A-Fa-f]{3})$/;

function esColorValido(color: string | undefined): boolean {
  return typeof color === 'string' && HEX_COLOR.test(color);
}

describe('Equipos NBA (estructura de datos)', () => {
  it('debe existir exactamente 30 equipos', () => {
    expect(EQUIPOS_NBA.length).toBe(30);
  });

  it('debe tener exactamente 2 conferencias con 15 equipos cada una', () => {
    const conferencias = Object.keys(EQUIPOS_POR_CONFERENCIA);
    expect(conferencias).toHaveLength(2);
    expect(conferencias).toContain('Este');
    expect(conferencias).toContain('Oeste');
    expect(EQUIPOS_POR_CONFERENCIA.Este.length).toBe(15);
    expect(EQUIPOS_POR_CONFERENCIA.Oeste.length).toBe(15);
  });

  it('todos los equipos deben pertenecer a Este u Oeste', () => {
    const conferenciasValidas = new Set(['Este', 'Oeste']);
    for (const equipo of EQUIPOS_NBA) {
      expect(conferenciasValidas.has(equipo.conferencia)).toBe(true);
    }
  });

  it('debe tener exactamente 6 divisiones con 5 equipos cada una', () => {
    expect(DIVISIONES).toHaveLength(6);
    for (const division of DIVISIONES) {
      const equipos = EQUIPOS_POR_DIVISION[division];
      expect(equipos.length).toBe(5);
      for (const equipo of equipos) {
        expect(equipo.division).toBe(division);
      }
    }
  });

  it('los 6 nombres de división esperados deben estar presentes', () => {
    const esperadas = [
      'Atlántica',
      'Central',
      'Sureste',
      'Noroeste',
      'Pacífico',
      'Suroeste',
    ];
    expect(DIVISIONES.sort()).toEqual(esperadas.sort());
  });

  it('los ids de equipo deben ser únicos y no vacíos', () => {
    const ids = EQUIPOS_NBA.map((e) => e.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) {
      expect(typeof id).toBe('string');
      expect(id.length).toBeGreaterThan(0);
    }
  });

  it('todos los equipos deben tener origen "original"', () => {
    for (const equipo of EQUIPOS_NBA) {
      expect(equipo.origen).toBe('original');
    }
  });

  it('los colores primario y secundario deben ser hex válidos', () => {
    for (const equipo of EQUIPOS_NBA) {
      expect(esColorValido(equipo.colores.primario)).toBe(true);
      expect(esColorValido(equipo.colores.secundario)).toBe(true);
      if (equipo.colores.terciario !== undefined) {
        expect(esColorValido(equipo.colores.terciario)).toBe(true);
      }
    }
  });

  it('cada equipo debe tener exactamente 3 equipaciones con origen original y teamId coincidente', () => {
    for (const equipo of EQUIPOS_NBA) {
      expect(equipo.equipaciones.length).toBe(3);
      for (const uniforme of equipo.equipaciones) {
        expect(uniforme.origen).toBe('original');
        expect(uniforme.teamId).toBe(equipo.id);
        expect(esColorValido(uniforme.colores.camiseta)).toBe(true);
        expect(esColorValido(uniforme.colores.pantalón)).toBe(true);
        expect(esColorValido(uniforme.colores.detalles)).toBe(true);
        expect(esColorValido(uniforme.colores.números)).toBe(true);
      }
    }
  });

  it('el emblema debe ser las iniciales del equipo (no vacío)', () => {
    for (const equipo of EQUIPOS_NBA) {
      expect(typeof equipo.emblema).toBe('string');
      expect(equipo.emblema.length).toBeGreaterThan(0);
    }
  });

  it('las plantillas deben estar vacías (laguna documentada de jugadores reales)', () => {
    let equiposConPlantillaVacia = 0;
    for (const equipo of EQUIPOS_NBA) {
      if (equipo.plantilla.length === 0) {
        equiposConPlantillaVacia += 1;
      } else {
        // Si hubiera jugadores, no deben presentarse como datos reales
        // sin fuente autorizada; aquí se aceptan pero se señalan.
        expect(equipo.plantilla.length).toBeGreaterThan(0);
      }
    }
    // Laguna declarada: todas las plantillas están vacías por falta de fuente
    // legalmente usable de nombres de jugadores. El importador las poblará.
    expect(equiposConPlantillaVacia).toBe(30);
  });
});
