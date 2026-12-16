/**
 * PixelDunk — Los 30 equipos NBA (estructura de datos, Fase 3 - preparación).
 *
 * Este archivo contiene únicamente la estructura de los 30 equipos NBA con los
 * campos exigidos por el contrato `Team` de src/data/types.ts:
 *
 * - id, nombre, conferencia ('Este' | 'Oeste')
 * - división (6 divisiones: Atlántica, Central, Sureste, Noroeste, Pacífico, Suroeste)
 * - colores primario/secundario aproximados (hex)
 * - emblema original = iniciales del equipo (sin imágenes descargadas)
 * - plantilla (vacía por laguna de datos verifiables; ver atributos.ts y el informe)
 * - 3 equipaciones (local, visitante, alternativa)
 * - origen: 'original'
 *
 * PROCEDENCIA DE LOS DATOS (temporada de referencia: 2024-25):
 * - Nombres de equipos, conferencia y división: hechos públicos de la NBA,
 *   uso nominativo, no protegidos por copyright de forma que impida su uso.
 * - Colores aproximados: códigos hex estimados para identificación visual del
 *   equipo; los colores en sí no son copyrightables.
 * - Emblemas: iniciales generadas originalmente (no se descargaron logotipos
 *   oficiales ni recursos protegidos).
 * - Jugadores: NO se incluyen nombres reales. No existe fuente legalmente
 *   usable que permita usar nombres de jugadores en un videojuego (ver informe
 *   del agente teams-data). Las plantillas se dejan vacías y se documentan como
 *   laguna; se poblarán mediante un importador una vez se cuente con fuente
 *   autorizada.
 *
 * Fuentes investigadas (no incorporadas directamente por restricción de uso):
 *   NBA.com Terms of Use: https://www.nba.com/termsofuse
 *     - Prohíbe uso de estadísticas en juegos/fantasy/comercial y en bases de
 *       datos de estadísticas comprehensivas. No usable para PixelDunk.
 *   Sports Reference / basketball-reference Terms of Use:
 *     https://www.sports-reference.com/termsofuse.html
 *     - "All rights reserved. Use without license or authorization is expressly
 *       prohibited." No usable.
 *   Brescou NBA dataset (MIT):
 *     https://github.com/Brescou/NBA-dataset-stats-player-team
 *     - Estadísticas de juego 1996-2023, no rosters de temporada con
 *       dorsales/posiciones verificables; origen en estadísticas NBA.com.
 *   awesome-nba-data (catálogo):
 *     https://github.com/JovaniPink/awesome-nba-data
 *     - Advierte que una URL que responde no es permiso para recolectar,
 *       almacenar, modelar ni republicar sus datos.
 *
 * Temporada de referencia identificada: 2024-25 (estructura de equipos).
 * Fecha de consulta de fuentes: 16 de diciembre de 2026.
 *
 * Responsable: agente teams-data.
 */

import type { Team, Player, Uniform } from './types.ts';

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Helpers
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const plantillaVacia: readonly Player[] = [];

const uniforme = (
  id: string,
  teamId: string,
  plantilla: 'Local' | 'Visitante' | 'Alternativa',
  nombre: string,
  colores: Uniform['colores'],
): Uniform => ({
  id,
  plantilla,
  colores,
  nombre,
  origen: 'original',
  teamId,
});

/** Conferencia Este. */
const E = 'Este' as const;
/** Conferencia Oeste. */
const O = 'Oeste' as const;

/** Divisiones Este. */
const AT = 'Atlántica' as const;
const CE = 'Central' as const;
const SU = 'Sureste' as const;
/** Divisiones Oeste. */
const NO = 'Noroeste' as const;
const PA = 'Pacífico' as const;
const SW = 'Suroeste' as const;

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Equipos (30)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export const EQUIPOS_NBA: readonly Team[] = [
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // Conferencia Este — División Atlántica
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  {
    id: 'BOS',
    nombre: 'Boston Celtics',
    conferencia: E,
    division: AT,
    colores: { primario: '#007A33', secundario: '#BA9653', terciario: '#FFFFFF' },
    emblema: 'BOS',
    plantilla: plantillaVacia,
    equipaciones: [
      uniforme('BOS-home', 'BOS', 'Local', 'Local', {
        camiseta: '#007A33',
        pantalón: '#FFFFFF',
        detalles: '#BA9653',
        números: '#FFFFFF',
      }),
      uniforme('BOS-away', 'BOS', 'Visitante', 'Visitante', {
        camiseta: '#FFFFFF',
        pantalón: '#007A33',
        detalles: '#BA9653',
        números: '#007A33',
      }),
      uniforme('BOS-alt', 'BOS', 'Alternativa', 'Alternativa', {
        camiseta: '#BA9653',
        pantalón: '#007A33',
        detalles: '#FFFFFF',
        números: '#000000',
      }),
    ],
    origen: 'original',
  },
  {
    id: 'BKN',
    nombre: 'Brooklyn Nets',
    conferencia: E,
    division: AT,
    colores: { primario: '#000000', secundario: '#FFFFFF', terciario: '#00AEEF' },
    emblema: 'BKN',
    plantilla: plantillaVacia,
    equipaciones: [
      uniforme('BKN-home', 'BKN', 'Local', 'Local', {
        camiseta: '#000000',
        pantalón: '#000000',
        detalles: '#FFFFFF',
        números: '#FFFFFF',
      }),
      uniforme('BKN-away', 'BKN', 'Visitante', 'Visitante', {
        camiseta: '#FFFFFF',
        pantalón: '#FFFFFF',
        detalles: '#000000',
        números: '#000000',
      }),
      uniforme('BKN-alt', 'BKN', 'Alternativa', 'Alternativa', {
        camiseta: '#00AEEF',
        pantalón: '#000000',
        detalles: '#FFFFFF',
        números: '#000000',
      }),
    ],
    origen: 'original',
  },
  {
    id: 'NYK',
    nombre: 'New York Knicks',
    conferencia: E,
    division: AT,
    colores: { primario: '#F58419', secundario: '#006BB6', terciario: '#FFFFFF' },
    emblema: 'NYK',
    plantilla: plantillaVacia,
    equipaciones: [
      uniforme('NYK-home', 'NYK', 'Local', 'Local', {
        camiseta: '#F58419',
        pantalón: '#FFFFFF',
        detalles: '#006BB6',
        números: '#FFFFFF',
      }),
      uniforme('NYK-away', 'NYK', 'Visitante', 'Visitante', {
        camiseta: '#006BB6',
        pantalón: '#006BB6',
        detalles: '#F58419',
        números: '#FFFFFF',
      }),
      uniforme('NYK-alt', 'NYK', 'Alternativa', 'Alternativa', {
        camiseta: '#FFFFFF',
        pantalón: '#F58419',
        detalles: '#006BB6',
        números: '#000000',
      }),
    ],
    origen: 'original',
  },
  {
    id: 'PHI',
    nombre: 'Philadelphia 76ers',
    conferencia: E,
    division: AT,
    colores: { primario: '#ED174C', secundario: '#006BB6', terciario: '#FFFFFF' },
    emblema: 'PHI',
    plantilla: plantillaVacia,
    equipaciones: [
      uniforme('PHI-home', 'PHI', 'Local', 'Local', {
        camiseta: '#ED174C',
        pantalón: '#FFFFFF',
        detalles: '#006BB6',
        números: '#FFFFFF',
      }),
      uniforme('PHI-away', 'PHI', 'Visitante', 'Visitante', {
        camiseta: '#006BB6',
        pantalón: '#006BB6',
        detalles: '#ED174C',
        números: '#FFFFFF',
      }),
      uniforme('PHI-alt', 'PHI', 'Alternativa', 'Alternativa', {
        camiseta: '#FFFFFF',
        pantalón: '#ED174C',
        detalles: '#006BB6',
        números: '#000000',
      }),
    ],
    origen: 'original',
  },
  {
    id: 'TOR',
    nombre: 'Toronto Raptors',
    conferencia: E,
    division: AT,
    colores: { primario: '#CE1141', secundario: '#000000', terciario: '#A6A6A6' },
    emblema: 'TOR',
    plantilla: plantillaVacia,
    equipaciones: [
      uniforme('TOR-home', 'TOR', 'Local', 'Local', {
        camiseta: '#CE1141',
        pantalón: '#FFFFFF',
        detalles: '#000000',
        números: '#FFFFFF',
      }),
      uniforme('TOR-away', 'TOR', 'Visitante', 'Visitante', {
        camiseta: '#000000',
        pantalón: '#000000',
        detalles: '#CE1141',
        números: '#FFFFFF',
      }),
      uniforme('TOR-alt', 'TOR', 'Alternativa', 'Alternativa', {
        camiseta: '#A6A6A6',
        pantalón: '#CE1141',
        detalles: '#000000',
        números: '#000000',
      }),
    ],
    origen: 'original',
  },
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // Conferencia Este — División Central
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  {
    id: 'CHI',
    nombre: 'Chicago Bulls',
    conferencia: E,
    division: CE,
    colores: { primario: '#CE1141', secundario: '#000000', terciario: '#FFFFFF' },
    emblema: 'CHI',
    plantilla: plantillaVacia,
    equipaciones: [
      uniforme('CHI-home', 'CHI', 'Local', 'Local', {
        camiseta: '#CE1141',
        pantalón: '#FFFFFF',
        detalles: '#000000',
        números: '#000000',
      }),
      uniforme('CHI-away', 'CHI', 'Visitante', 'Visitante', {
        camiseta: '#FFFFFF',
        pantalón: '#CE1141',
        detalles: '#000000',
        números: '#000000',
      }),
      uniforme('CHI-alt', 'CHI', 'Alternativa', 'Alternativa', {
        camiseta: '#000000',
        pantalón: '#000000',
        detalles: '#CE1141',
        números: '#FFFFFF',
      }),
    ],
    origen: 'original',
  },
  {
    id: 'CLE',
    nombre: 'Cleveland Cavaliers',
    conferencia: E,
    division: CE,
    colores: { primario: '#860038', secundario: '#000000', terciario: '#C9003A' },
    emblema: 'CLE',
    plantilla: plantillaVacia,
    equipaciones: [
      uniforme('CLE-home', 'CLE', 'Local', 'Local', {
        camiseta: '#860038',
        pantalón: '#FFFFFF',
        detalles: '#000000',
        números: '#FFFFFF',
      }),
      uniforme('CLE-away', 'CLE', 'Visitante', 'Visitante', {
        camiseta: '#000000',
        pantalón: '#000000',
        detalles: '#860038',
        números: '#FFFFFF',
      }),
      uniforme('CLE-alt', 'CLE', 'Alternativa', 'Alternativa', {
        camiseta: '#C9003A',
        pantalón: '#000000',
        detalles: '#860038',
        números: '#FFFFFF',
      }),
    ],
    origen: 'original',
  },
  {
    id: 'DET',
    nombre: 'Detroit Pistons',
    conferencia: E,
    division: CE,
    colores: { primario: '#C8102E', secundario: '#1D42BA', terciario: '#FFFFFF' },
    emblema: 'DET',
    plantilla: plantillaVacia,
    equipaciones: [
      uniforme('DET-home', 'DET', 'Local', 'Local', {
        camiseta: '#C8102E',
        pantalón: '#FFFFFF',
        detalles: '#1D42BA',
        números: '#FFFFFF',
      }),
      uniforme('DET-away', 'DET', 'Visitante', 'Visitante', {
        camiseta: '#1D42BA',
        pantalón: '#1D42BA',
        detalles: '#C8102E',
        números: '#FFFFFF',
      }),
      uniforme('DET-alt', 'DET', 'Alternativa', 'Alternativa', {
        camiseta: '#FFFFFF',
        pantalón: '#C8102E',
        detalles: '#1D42BA',
        números: '#000000',
      }),
    ],
    origen: 'original',
  },
  {
    id: 'IND',
    nombre: 'Indiana Pacers',
    conferencia: E,
    division: CE,
    colores: { primario: '#002D62', secundario: '#FDBB30', terciario: '#FFFFFF' },
    emblema: 'IND',
    plantilla: plantillaVacia,
    equipaciones: [
      uniforme('IND-home', 'IND', 'Local', 'Local', {
        camiseta: '#002D62',
        pantalón: '#FFFFFF',
        detalles: '#FDBB30',
        números: '#FFFFFF',
      }),
      uniforme('IND-away', 'IND', 'Visitante', 'Visitante', {
        camiseta: '#FFFFFF',
        pantalón: '#002D62',
        detalles: '#FDBB30',
        números: '#002D62',
      }),
      uniforme('IND-alt', 'IND', 'Alternativa', 'Alternativa', {
        camiseta: '#FDBB30',
        pantalón: '#002D62',
        detalles: '#FFFFFF',
        números: '#000000',
      }),
    ],
    origen: 'original',
  },
  {
    id: 'MIL',
    nombre: 'Milwaukee Bucks',
    conferencia: E,
    division: CE,
    colores: { primario: '#00471B', secundario: '#EEE1C6', terciario: '#FFFFFF' },
    emblema: 'MIL',
    plantilla: plantillaVacia,
    equipaciones: [
      uniforme('MIL-home', 'MIL', 'Local', 'Local', {
        camiseta: '#00471B',
        pantalón: '#FFFFFF',
        detalles: '#EEE1C6',
        números: '#FFFFFF',
      }),
      uniforme('MIL-away', 'MIL', 'Visitante', 'Visitante', {
        camiseta: '#EEE1C6',
        pantalón: '#00471B',
        detalles: '#FFFFFF',
        números: '#00471B',
      }),
      uniforme('MIL-alt', 'MIL', 'Alternativa', 'Alternativa', {
        camiseta: '#FFFFFF',
        pantalón: '#00471B',
        detalles: '#EEE1C6',
        números: '#000000',
      }),
    ],
    origen: 'original',
  },
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // Conferencia Este — División Sureste
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  {
    id: 'ATL',
    nombre: 'Atlanta Hawks',
    conferencia: E,
    division: SU,
    colores: { primario: '#E03A3E', secundario: '#C1D3E0', terciario: '#000000' },
    emblema: 'ATL',
    plantilla: plantillaVacia,
    equipaciones: [
      uniforme('ATL-home', 'ATL', 'Local', 'Local', {
        camiseta: '#E03A3E',
        pantalón: '#FFFFFF',
        detalles: '#C1D3E0',
        números: '#000000',
      }),
      uniforme('ATL-away', 'ATL', 'Visitante', 'Visitante', {
        camiseta: '#C1D3E0',
        pantalón: '#E03A3E',
        detalles: '#000000',
        números: '#FFFFFF',
      }),
      uniforme('ATL-alt', 'ATL', 'Alternativa', 'Alternativa', {
        camiseta: '#000000',
        pantalón: '#E03A3E',
        detalles: '#C1D3E0',
        números: '#FFFFFF',
      }),
    ],
    origen: 'original',
  },
  {
    id: 'CHA',
    nombre: 'Charlotte Hornets',
    conferencia: E,
    division: SU,
    colores: { primario: '#00788A', secundario: '#20124D', terciario: '#FFFFFF' },
    emblema: 'CHA',
    plantilla: plantillaVacia,
    equipaciones: [
      uniforme('CHA-home', 'CHA', 'Local', 'Local', {
        camiseta: '#00788A',
        pantalón: '#FFFFFF',
        detalles: '#20124D',
        números: '#FFFFFF',
      }),
      uniforme('CHA-away', 'CHA', 'Visitante', 'Visitante', {
        camiseta: '#20124D',
        pantalón: '#20124D',
        detalles: '#00788A',
        números: '#FFFFFF',
      }),
      uniforme('CHA-alt', 'CHA', 'Alternativa', 'Alternativa', {
        camiseta: '#FFFFFF',
        pantalón: '#00788A',
        detalles: '#20124D',
        números: '#000000',
      }),
    ],
    origen: 'original',
  },
  {
    id: 'MIA',
    nombre: 'Miami Heat',
    conferencia: E,
    division: SU,
    colores: { primario: '#98002E', secundario: '#F9A01B', terciario: '#FFFFFF' },
    emblema: 'MIA',
    plantilla: plantillaVacia,
    equipaciones: [
      uniforme('MIA-home', 'MIA', 'Local', 'Local', {
        camiseta: '#98002E',
        pantalón: '#FFFFFF',
        detalles: '#F9A01B',
        números: '#FFFFFF',
      }),
      uniforme('MIA-away', 'MIA', 'Visitante', 'Visitante', {
        camiseta: '#F9A01B',
        pantalón: '#98002E',
        detalles: '#FFFFFF',
        números: '#000000',
      }),
      uniforme('MIA-alt', 'MIA', 'Alternativa', 'Alternativa', {
        camiseta: '#FFFFFF',
        pantalón: '#98002E',
        detalles: '#F9A01B',
        números: '#000000',
      }),
    ],
    origen: 'original',
  },
  {
    id: 'ORL',
    nombre: 'Orlando Magic',
    conferencia: E,
    division: SU,
    colores: { primario: '#0077C0', secundario: '#000000', terciario: '#C9003A' },
    emblema: 'ORL',
    plantilla: plantillaVacia,
    equipaciones: [
      uniforme('ORL-home', 'ORL', 'Local', 'Local', {
        camiseta: '#0077C0',
        pantalón: '#FFFFFF',
        detalles: '#000000',
        números: '#FFFFFF',
      }),
      uniforme('ORL-away', 'ORL', 'Visitante', 'Visitante', {
        camiseta: '#000000',
        pantalón: '#000000',
        detalles: '#0077C0',
        números: '#FFFFFF',
      }),
      uniforme('ORL-alt', 'ORL', 'Alternativa', 'Alternativa', {
        camiseta: '#C9003A',
        pantalón: '#0077C0',
        detalles: '#000000',
        números: '#FFFFFF',
      }),
    ],
    origen: 'original',
  },
  {
    id: 'WAS',
    nombre: 'Washington Wizards',
    conferencia: E,
    division: SU,
    colores: { primario: '#002B5C', secundario: '#E31837', terciario: '#FFFFFF' },
    emblema: 'WAS',
    plantilla: plantillaVacia,
    equipaciones: [
      uniforme('WAS-home', 'WAS', 'Local', 'Local', {
        camiseta: '#002B5C',
        pantalón: '#FFFFFF',
        detalles: '#E31837',
        números: '#FFFFFF',
      }),
      uniforme('WAS-away', 'WAS', 'Visitante', 'Visitante', {
        camiseta: '#E31837',
        pantalón: '#002B5C',
        detalles: '#FFFFFF',
        números: '#FFFFFF',
      }),
      uniforme('WAS-alt', 'WAS', 'Alternativa', 'Alternativa', {
        camiseta: '#FFFFFF',
        pantalón: '#002B5C',
        detalles: '#E31837',
        números: '#000000',
      }),
    ],
    origen: 'original',
  },
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // Conferencia Oeste — División Noroeste
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  {
    id: 'DEN',
    nombre: 'Denver Nuggets',
    conferencia: O,
    division: NO,
    colores: { primario: '#0E2240', secundario: '#FEC524', terciario: '#FFFFFF' },
    emblema: 'DEN',
    plantilla: plantillaVacia,
    equipaciones: [
      uniforme('DEN-home', 'DEN', 'Local', 'Local', {
        camiseta: '#0E2240',
        pantalón: '#FFFFFF',
        detalles: '#FEC524',
        números: '#FFFFFF',
      }),
      uniforme('DEN-away', 'DEN', 'Visitante', 'Visitante', {
        camiseta: '#FFFFFF',
        pantalón: '#0E2240',
        detalles: '#FEC524',
        números: '#0E2240',
      }),
      uniforme('DEN-alt', 'DEN', 'Alternativa', 'Alternativa', {
        camiseta: '#FEC524',
        pantalón: '#0E2240',
        detalles: '#FFFFFF',
        números: '#000000',
      }),
    ],
    origen: 'original',
  },
  {
    id: 'MIN',
    nombre: 'Minnesota Timberwolves',
    conferencia: O,
    division: NO,
    colores: { primario: '#005083', secundario: '#236192', terciario: '#FFFFFF' },
    emblema: 'MIN',
    plantilla: plantillaVacia,
    equipaciones: [
      uniforme('MIN-home', 'MIN', 'Local', 'Local', {
        camiseta: '#005083',
        pantalón: '#FFFFFF',
        detalles: '#236192',
        números: '#FFFFFF',
      }),
      uniforme('MIN-away', 'MIN', 'Visitante', 'Visitante', {
        camiseta: '#FFFFFF',
        pantalón: '#005083',
        detalles: '#236192',
        números: '#005083',
      }),
      uniforme('MIN-alt', 'MIN', 'Alternativa', 'Alternativa', {
        camiseta: '#236192',
        pantalón: '#005083',
        detalles: '#FFFFFF',
        números: '#000000',
      }),
    ],
    origen: 'original',
  },
  {
    id: 'OKC',
    nombre: 'Oklahoma City Thunder',
    conferencia: O,
    division: NO,
    colores: { primario: '#007AC1', secundario: '#EF3B24', terciario: '#FFFFFF' },
    emblema: 'OKC',
    plantilla: plantillaVacia,
    equipaciones: [
      uniforme('OKC-home', 'OKC', 'Local', 'Local', {
        camiseta: '#007AC1',
        pantalón: '#FFFFFF',
        detalles: '#EF3B24',
        números: '#FFFFFF',
      }),
      uniforme('OKC-away', 'OKC', 'Visitante', 'Visitante', {
        camiseta: '#EF3B24',
        pantalón: '#007AC1',
        detalles: '#FFFFFF',
        números: '#FFFFFF',
      }),
      uniforme('OKC-alt', 'OKC', 'Alternativa', 'Alternativa', {
        camiseta: '#FFFFFF',
        pantalón: '#007AC1',
        detalles: '#EF3B24',
        números: '#000000',
      }),
    ],
    origen: 'original',
  },
  {
    id: 'POR',
    nombre: 'Portland Trail Blazers',
    conferencia: O,
    division: NO,
    colores: { primario: '#E03A3E', secundario: '#000000', terciario: '#FFFFFF' },
    emblema: 'POR',
    plantilla: plantillaVacia,
    equipaciones: [
      uniforme('POR-home', 'POR', 'Local', 'Local', {
        camiseta: '#E03A3E',
        pantalón: '#FFFFFF',
        detalles: '#000000',
        números: '#000000',
      }),
      uniforme('POR-away', 'POR', 'Visitante', 'Visitante', {
        camiseta: '#FFFFFF',
        pantalón: '#E03A3E',
        detalles: '#000000',
        números: '#000000',
      }),
      uniforme('POR-alt', 'POR', 'Alternativa', 'Alternativa', {
        camiseta: '#000000',
        pantalón: '#E03A3E',
        detalles: '#FFFFFF',
        números: '#FFFFFF',
      }),
    ],
    origen: 'original',
  },
  {
    id: 'UTA',
    nombre: 'Utah Jazz',
    conferencia: O,
    division: NO,
    colores: { primario: '#002B5C', secundario: '#00471B', terciario: '#FFFFFF' },
    emblema: 'UTA',
    plantilla: plantillaVacia,
    equipaciones: [
      uniforme('UTA-home', 'UTA', 'Local', 'Local', {
        camiseta: '#002B5C',
        pantalón: '#FFFFFF',
        detalles: '#00471B',
        números: '#FFFFFF',
      }),
      uniforme('UTA-away', 'UTA', 'Visitante', 'Visitante', {
        camiseta: '#00471B',
        pantalón: '#002B5C',
        detalles: '#FFFFFF',
        números: '#FFFFFF',
      }),
      uniforme('UTA-alt', 'UTA', 'Alternativa', 'Alternativa', {
        camiseta: '#FFFFFF',
        pantalón: '#00471B',
        detalles: '#002B5C',
        números: '#000000',
      }),
    ],
    origen: 'original',
  },
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // Conferencia Oeste — División Pacífico
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  {
    id: 'GSW',
    nombre: 'Golden State Warriors',
    conferencia: O,
    division: PA,
    colores: { primario: '#006BB6', secundario: '#FDB927', terciario: '#FFFFFF' },
    emblema: 'GSW',
    plantilla: plantillaVacia,
    equipaciones: [
      uniforme('GSW-home', 'GSW', 'Local', 'Local', {
        camiseta: '#006BB6',
        pantalón: '#FFFFFF',
        detalles: '#FDB927',
        números: '#FFFFFF',
      }),
      uniforme('GSW-away', 'GSW', 'Visitante', 'Visitante', {
        camiseta: '#FFFFFF',
        pantalón: '#006BB6',
        detalles: '#FDB927',
        números: '#006BB6',
      }),
      uniforme('GSW-alt', 'GSW', 'Alternativa', 'Alternativa', {
        camiseta: '#FDB927',
        pantalón: '#006BB6',
        detalles: '#FFFFFF',
        números: '#000000',
      }),
    ],
    origen: 'original',
  },
  {
    id: 'LAC',
    nombre: 'LA Clippers',
    conferencia: O,
    division: PA,
    colores: { primario: '#C8102E', secundario: '#1D42BA', terciario: '#FFFFFF' },
    emblema: 'LAC',
    plantilla: plantillaVacia,
    equipaciones: [
      uniforme('LAC-home', 'LAC', 'Local', 'Local', {
        camiseta: '#C8102E',
        pantalón: '#FFFFFF',
        detalles: '#1D42BA',
        números: '#FFFFFF',
      }),
      uniforme('LAC-away', 'LAC', 'Visitante', 'Visitante', {
        camiseta: '#1D42BA',
        pantalón: '#1D42BA',
        detalles: '#C8102E',
        números: '#FFFFFF',
      }),
      uniforme('LAC-alt', 'LAC', 'Alternativa', 'Alternativa', {
        camiseta: '#FFFFFF',
        pantalón: '#C8102E',
        detalles: '#1D42BA',
        números: '#000000',
      }),
    ],
    origen: 'original',
  },
  {
    id: 'LAL',
    nombre: 'Los Angeles Lakers',
    conferencia: O,
    division: PA,
    colores: { primario: '#552583', secundario: '#FDB927', terciario: '#FFFFFF' },
    emblema: 'LAL',
    plantilla: plantillaVacia,
    equipaciones: [
      uniforme('LAL-home', 'LAL', 'Local', 'Local', {
        camiseta: '#552583',
        pantalón: '#FFFFFF',
        detalles: '#FDB927',
        números: '#FFFFFF',
      }),
      uniforme('LAL-away', 'LAL', 'Visitante', 'Visitante', {
        camiseta: '#FDB927',
        pantalón: '#552583',
        detalles: '#FFFFFF',
        números: '#552583',
      }),
      uniforme('LAL-alt', 'LAL', 'Alternativa', 'Alternativa', {
        camiseta: '#FFFFFF',
        pantalón: '#552583',
        detalles: '#FDB927',
        números: '#000000',
      }),
    ],
    origen: 'original',
  },
  {
    id: 'PHX',
    nombre: 'Phoenix Suns',
    conferencia: O,
    division: PA,
    colores: { primario: '#E56020', secundario: '#2E6F8E', terciario: '#FFFFFF' },
    emblema: 'PHX',
    plantilla: plantillaVacia,
    equipaciones: [
      uniforme('PHX-home', 'PHX', 'Local', 'Local', {
        camiseta: '#E56020',
        pantalón: '#FFFFFF',
        detalles: '#2E6F8E',
        números: '#FFFFFF',
      }),
      uniforme('PHX-away', 'PHX', 'Visitante', 'Visitante', {
        camiseta: '#2E6F8E',
        pantalón: '#E56020',
        detalles: '#FFFFFF',
        números: '#FFFFFF',
      }),
      uniforme('PHX-alt', 'PHX', 'Alternativa', 'Alternativa', {
        camiseta: '#FFFFFF',
        pantalón: '#E56020',
        detalles: '#2E6F8E',
        números: '#000000',
      }),
    ],
    origen: 'original',
  },
  {
    id: 'SAC',
    nombre: 'Sacramento Kings',
    conferencia: O,
    division: PA,
    colores: { primario: '#5A2D81', secundario: '#63727A', terciario: '#FFFFFF' },
    emblema: 'SAC',
    plantilla: plantillaVacia,
    equipaciones: [
      uniforme('SAC-home', 'SAC', 'Local', 'Local', {
        camiseta: '#5A2D81',
        pantalón: '#FFFFFF',
        detalles: '#63727A',
        números: '#FFFFFF',
      }),
      uniforme('SAC-away', 'SAC', 'Visitante', 'Visitante', {
        camiseta: '#63727A',
        pantalón: '#5A2D81',
        detalles: '#FFFFFF',
        números: '#FFFFFF',
      }),
      uniforme('SAC-alt', 'SAC', 'Alternativa', 'Alternativa', {
        camiseta: '#FFFFFF',
        pantalón: '#5A2D81',
        detalles: '#63727A',
        números: '#000000',
      }),
    ],
    origen: 'original',
  },
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  // Conferencia Oeste — División Suroeste
  // ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
  {
    id: 'DAL',
    nombre: 'Dallas Mavericks',
    conferencia: O,
    division: SW,
    colores: { primario: '#00538B', secundario: '#00275D', terciario: '#FFFFFF' },
    emblema: 'DAL',
    plantilla: plantillaVacia,
    equipaciones: [
      uniforme('DAL-home', 'DAL', 'Local', 'Local', {
        camiseta: '#00538B',
        pantalón: '#FFFFFF',
        detalles: '#00275D',
        números: '#FFFFFF',
      }),
      uniforme('DAL-away', 'DAL', 'Visitante', 'Visitante', {
        camiseta: '#00275D',
        pantalón: '#00538B',
        detalles: '#FFFFFF',
        números: '#FFFFFF',
      }),
      uniforme('DAL-alt', 'DAL', 'Alternativa', 'Alternativa', {
        camiseta: '#FFFFFF',
        pantalón: '#00538B',
        detalles: '#00275D',
        números: '#000000',
      }),
    ],
    origen: 'original',
  },
  {
    id: 'HOU',
    nombre: 'Houston Rockets',
    conferencia: O,
    division: SW,
    colores: { primario: '#CE1141', secundario: '#000000', terciario: '#FFFFFF' },
    emblema: 'HOU',
    plantilla: plantillaVacia,
    equipaciones: [
      uniforme('HOU-home', 'HOU', 'Local', 'Local', {
        camiseta: '#CE1141',
        pantalón: '#FFFFFF',
        detalles: '#000000',
        números: '#FFFFFF',
      }),
      uniforme('HOU-away', 'HOU', 'Visitante', 'Visitante', {
        camiseta: '#000000',
        pantalón: '#CE1141',
        detalles: '#FFFFFF',
        números: '#FFFFFF',
      }),
      uniforme('HOU-alt', 'HOU', 'Alternativa', 'Alternativa', {
        camiseta: '#FFFFFF',
        pantalón: '#CE1141',
        detalles: '#000000',
        números: '#000000',
      }),
    ],
    origen: 'original',
  },
  {
    id: 'MEM',
    nombre: 'Memphis Grizzlies',
    conferencia: O,
    division: SW,
    colores: { primario: '#5D76A9', secundario: '#12173F', terciario: '#FFFFFF' },
    emblema: 'MEM',
    plantilla: plantillaVacia,
    equipaciones: [
      uniforme('MEM-home', 'MEM', 'Local', 'Local', {
        camiseta: '#5D76A9',
        pantalón: '#FFFFFF',
        detalles: '#12173F',
        números: '#FFFFFF',
      }),
      uniforme('MEM-away', 'MEM', 'Visitante', 'Visitante', {
        camiseta: '#12173F',
        pantalón: '#5D76A9',
        detalles: '#FFFFFF',
        números: '#FFFFFF',
      }),
      uniforme('MEM-alt', 'MEM', 'Alternativa', 'Alternativa', {
        camiseta: '#FFFFFF',
        pantalón: '#5D76A9',
        detalles: '#12173F',
        números: '#000000',
      }),
    ],
    origen: 'original',
  },
  {
    id: 'NOP',
    nombre: 'New Orleans Pelicans',
    conferencia: O,
    division: SW,
    colores: { primario: '#0C2340', secundario: '#C8102E', terciario: '#FFFFFF' },
    emblema: 'NOP',
    plantilla: plantillaVacia,
    equipaciones: [
      uniforme('NOP-home', 'NOP', 'Local', 'Local', {
        camiseta: '#0C2340',
        pantalón: '#FFFFFF',
        detalles: '#C8102E',
        números: '#FFFFFF',
      }),
      uniforme('NOP-away', 'NOP', 'Visitante', 'Visitante', {
        camiseta: '#C8102E',
        pantalón: '#0C2340',
        detalles: '#FFFFFF',
        números: '#FFFFFF',
      }),
      uniforme('NOP-alt', 'NOP', 'Alternativa', 'Alternativa', {
        camiseta: '#FFFFFF',
        pantalón: '#0C2340',
        detalles: '#C8102E',
        números: '#000000',
      }),
    ],
    origen: 'original',
  },
  {
    id: 'SAS',
    nombre: 'San Antonio Spurs',
    conferencia: O,
    division: SW,
    colores: { primario: '#C4CED4', secundario: '#000000', terciario: '#FFFFFF' },
    emblema: 'SAS',
    plantilla: plantillaVacia,
    equipaciones: [
      uniforme('SAS-home', 'SAS', 'Local', 'Local', {
        camiseta: '#C4CED4',
        pantalón: '#000000',
        detalles: '#FFFFFF',
        números: '#000000',
      }),
      uniforme('SAS-away', 'SAS', 'Visitante', 'Visitante', {
        camiseta: '#000000',
        pantalón: '#000000',
        detalles: '#C4CED4',
        números: '#FFFFFF',
      }),
      uniforme('SAS-alt', 'SAS', 'Alternativa', 'Alternativa', {
        camiseta: '#FFFFFF',
        pantalón: '#000000',
        detalles: '#C4CED4',
        números: '#000000',
      }),
    ],
    origen: 'original',
  },
];

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Índices de consulta (útiles para UI y motor)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export const EQUIPOS_POR_ID: ReadonlyMap<string, Team> = new Map(
  EQUIPOS_NBA.map((t) => [t.id, t]),
);

export const EQUIPOS_POR_CONFERENCIA: Record<
  Team['conferencia'],
  readonly Team[]
> = {
  Este: EQUIPOS_NBA.filter((t) => t.conferencia === 'Este'),
  Oeste: EQUIPOS_NBA.filter((t) => t.conferencia === 'Oeste'),
};

export const DIVISIONES: readonly Team['division'][] = [
  'Atlántica',
  'Central',
  'Sureste',
  'Noroeste',
  'Pacífico',
  'Suroeste',
];

export const EQUIPOS_POR_DIVISION: Record<
  Team['division'],
  readonly Team[]
> = {
  Atlántica: EQUIPOS_NBA.filter((t) => t.division === 'Atlántica'),
  Central: EQUIPOS_NBA.filter((t) => t.division === 'Central'),
  Sureste: EQUIPOS_NBA.filter((t) => t.division === 'Sureste'),
  Noroeste: EQUIPOS_NBA.filter((t) => t.division === 'Noroeste'),
  Pacífico: EQUIPOS_NBA.filter((t) => t.division === 'Pacífico'),
  Suroeste: EQUIPOS_NBA.filter((t) => t.division === 'Suroeste'),
};
