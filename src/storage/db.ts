/**
 * PixelDunk — Base de datos Dexie / IndexedDB (Fase 1).
 *
 * Tablas versionadas para persistencia 100 % offline. Esquema versión 1.
 *
 * GARANTÍA DE MIGRACIÓN: las migraciones son ADITIVAS. Sólo se añaden tablas
 * o campos; nunca se eliminan tablas ni campos. Una actualización del esquema
 * nunca destruye partidas, configuraciones ni ningún dato del usuario. Si en
 * una versión futura es necesario añadir algo, se declara con
 * `this.version(N).stores({ ...versiónPrevia, nuevaTabla: '...' })`.
 *
 * Los tipos MatchSave, UserSettings, Season, Schedule, Standings y
 * PlayoffBracket se modelan aquí porque aún no están en src/data/types.ts
 * (contrato del motor). Team, Player, Court y Uniform se importan de allí.
 *
 * Responsable: agente `pwa-storage`.
 */

import { Dexie, type Table } from 'dexie';
import type {
  Team,
  Player,
  Court,
  Uniform,
} from '../data/types';

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Tipos de persistencia (Fase 1)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export interface MatchSettings {
  /** Duración de cada cuarto, en segundos. */
  quarterDuration: number;
  difficulty: 'facil' | 'normal' | 'dificil';
  homeUniformId?: string;
  awayUniformId?: string;
  courtId?: string;
  mode: 'exhibicion' | 'temporada' | 'playoff';
}

export interface MatchResult {
  matchId: string;
  winner: 'home' | 'away';
  score: { home: number; away: number };
  /** Puntos por cuarto. */
  quarters: Array<{ home: number; away: number }>;
  statistics: unknown;
  finishedAt: number;
}

export interface MatchSave {
  id: string;
  home: Team;
  away: Team;
  settings: MatchSettings;
  /** Snapshot serializable del estado del partido (motor). */
  state: unknown;
  clock: number;
  quarter: number;
  possession: 'home' | 'away';
  score: { home: number; away: number };
  result?: MatchResult;
  createdAt: number;
  updatedAt: number;
}

export interface UserSettings {
  id: string;
  music: boolean;
  ambient: boolean;
  sfx: boolean;
  /** Volumen 0-100. */
  volume: number;
  controls: 'gamepad' | 'tactil' | 'teclado';
  updatedAt: number;
}

export interface Season {
  id: string;
  year: number;
  teamIds: string[];
  scheduleId: string;
  standingsId: string;
  playoffBracketId?: string;
  /** Progreso 0-1. */
  progress: number;
  createdAt: number;
  updatedAt: number;
}

export interface ScheduleMatch {
  id: string;
  homeId: string;
  awayId: string;
  /** Timestamp simulado de la fecha. */
  date: number;
  played: boolean;
  resultId?: string;
}

export interface Schedule {
  id: string;
  seasonId: string;
  matches: ScheduleMatch[];
}

export interface StandingsEntry {
  teamId: string;
  wins: number;
  losses: number;
  percentage: number;
}

export interface Standings {
  id: string;
  seasonId: string;
  conference: 'Este' | 'Oeste';
  division: string;
  entries: StandingsEntry[];
}

export interface PlayoffGame {
  homeScore: number;
  awayScore: number;
}

export interface PlayoffSeries {
  id: string;
  homeId: string;
  awayId: string;
  bestOf: number;
  games: PlayoffGame[];
  winnerId?: string;
}

export interface PlayoffBracket {
  id: string;
  seasonId: string;
  /** 16 IDs de equipo. */
  teams: string[];
  series: PlayoffSeries[];
  championId?: string;
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Versión de esquema y nombre de base de datos
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/** Versión del esquema de IndexedDB. ADITIVA: nunca se decrementa. */
export const SCHEMA_VERSION = 1;

export const DB_NAME = 'PixelDunk';

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Instancia Dexie
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

class PixelDunkDB extends Dexie {
  matchSaves: Table<MatchSave, string>;
  matchResults: Table<MatchResult, string>;
  userSettings: Table<UserSettings, string>;
  teams: Table<Team, string>;
  players: Table<Player, string>;
  courts: Table<Court, string>;
  uniforms: Table<Uniform, string>;
  seasons: Table<Season, string>;
  schedules: Table<Schedule, string>;
  standings: Table<Standings, string>;
  playoffBrackets: Table<PlayoffBracket, string>;

  constructor() {
    super(DB_NAME);

    this.version(SCHEMA_VERSION).stores({
      // Clave primaria: id (string, generada por la app). Índices secundarios
      // para consultas frecuentes. Sin autoincremento (`++`) porque los id se
      // generan en la aplicación.
      matchSaves: 'id, updatedAt, createdAt',
      matchResults: 'id, matchId, finishedAt',
      userSettings: 'id, updatedAt',
      teams: 'id, origen, createdAt, updatedAt',
      players: 'id, origen, createdAt, updatedAt',
      courts: 'id, origen, createdAt, updatedAt',
      uniforms: 'id, teamId, origen, createdAt, updatedAt',
      seasons: 'id, year, createdAt, updatedAt',
      schedules: 'id, seasonId',
      standings: 'id, seasonId, conference, division',
      playoffBrackets: 'id, seasonId',
    });

    // Plantilla de migración aditiva (versión futura, descomentar y adaptar
    // cuando sea necesario; NUNCA eliminar tablas ni campos de versiones
    // previas):
    // this.version(2).stores({
    //   matchSaves: 'id, updatedAt, createdAt', // (y el resto de la v1)
    //   tablaNueva: '++id, createdAt',
    //   // tablaExistente: 'id, nuevoCampo', // añadir campo a tabla existente
    // });
    // Garantía: los registros existentes se preservan intactos al pasar de v1 a v2.
  }
}

export const db = new PixelDunkDB();

// Manejador de errores no capturados de Dexie. Se registra dentro de
// try/catch porque en entornos sin IndexedDB (p. ej. jsdom sin
// fake-indexeddb) Dexie no puede suscribirse a sus eventos internos y
// lanzaría al importar el módulo. Las pruebas se omiten en ese caso.
try {
  db.on('error', (error: unknown) => {
    // eslint-disable-next-line no-console
    console.error('[PixelDunk DB] Error de IndexedDB:', error);
  });
} catch {
  // Entorno sin IndexedDB: se ignora; las pruebas de persistencia se omiten.
}

export type { Table };
