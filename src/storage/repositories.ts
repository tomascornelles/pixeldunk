/**
 * PixelDunk — Repositorios tipados sobre Dexie (Fase 1).
 *
 * CRUD para persistencia offline: guardado automático de partido, recuperación
 * tras recarga, ajustes de usuario y exportación/importación JSON versionada.
 *
 * Reglas de seguridad de datos:
 * - Nunca se sobrescriben datos del usuario sin confirmación explícita.
 * - La importación valida formato, versión de esquema y versión de PixelDunk
 *   antes de fusionar; ante conflicto no escribe nada y devuelve un resultado
 *   que indica el conflicto.
 * - La exportación incluye la versión del proyecto (src/version.ts) sin
 *   duplicar el literal en este archivo.
 *
 * Responsable: agente `pwa-storage`.
 */

import { VERSION } from '../version';
import { db, SCHEMA_VERSION, type MatchSave, type UserSettings } from './db';
import type {
  Team,
  Player,
  Court,
  Uniform,
  Season,
  Schedule,
  Standings,
  PlayoffBracket,
} from './db';

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Utilidades
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const NOW = (): number => Date.now();

/** Identificador único ligero (crypto.randomUUID con respaldo). */
export function generateId(): string {
  if (typeof crypto !== 'undefined' && typeof (crypto as Crypto).randomUUID === 'function') {
    return (crypto as Crypto).randomUUID();
  }
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

/** Marca de actualización automática en cada escritura. */
function stamped<T extends { updatedAt?: number }>(item: T): T & { updatedAt: number } {
  return { ...item, updatedAt: NOW() };
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Tipos de resultado de importación
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

export type ImportResult =
  | { ok: true; confirmed: true; imported: Record<string, number> }
  | { ok: false; confirmed: false; reason: 'requires_confirmation' }
  | { ok: false; conflict: true; reason: string; details?: unknown };

export interface ExportContainer {
  format: 'PixelDunkSave';
  schemaVersion: typeof SCHEMA_VERSION;
  pixeldunkVersion: typeof VERSION;
  exportedAt: number;
  data: {
    matchSaves: MatchSave[];
    matchResults: unknown[];
    userSettings: UserSettings[];
    teams: Team[];
    players: Player[];
    courts: Court[];
    uniforms: Uniform[];
    seasons: Season[];
    schedules: Schedule[];
    standings: Standings[];
    playoffBrackets: PlayoffBracket[];
  };
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Partido: guardado automático y recuperación
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/** Guarda (o actualiza) una partida. Upsert por `id` con marca de tiempo. */
export async function saveMatch(save: MatchSave): Promise<void> {
  await db.matchSaves.put(stamped(save));
}

/** Recupera una partida guardada por su id. */
export async function getMatch(id: string): Promise<MatchSave | undefined> {
  return db.matchSaves.get(id);
}

/** Lista todas las partidas guardadas, más recientes primero. */
export async function listMatches(): Promise<MatchSave[]> {
  return db.matchSaves.orderBy('updatedAt').reverse().toArray();
}

/** Elimina una partida guardada por su id. */
export async function deleteMatch(id: string): Promise<void> {
  await db.matchSaves.delete(id);
}

/** Guarda el resultado final de un partido. */
export async function saveMatchResult(result: unknown): Promise<void> {
  await db.matchResults.put(stamped(result as { updatedAt?: number }));
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Ajustes de usuario
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

const DEFAULT_SETTINGS_ID = 'user-settings-default';

export async function getUserSettings(): Promise<UserSettings | undefined> {
  return db.userSettings.get(DEFAULT_SETTINGS_ID);
}

export async function saveUserSettings(settings: Omit<UserSettings, 'id' | 'updatedAt'>): Promise<void> {
  const existing = await getUserSettings();
  if (existing) {
    await db.userSettings.put({ ...existing, ...settings, id: existing.id, updatedAt: NOW() });
  } else {
    await db.userSettings.put(stamped({ id: DEFAULT_SETTINGS_ID, ...settings }));
  }
}

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// CRUD genérico para entidades (equipos, jugadores, pistas, equipaciones,
// temporadas, calendarios, clasificaciones, brackets de playoff)
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

type EntityTable =
  | 'teams'
  | 'players'
  | 'courts'
  | 'uniforms'
  | 'seasons'
  | 'schedules'
  | 'standings'
  | 'playoffBrackets';

function tableFor(name: EntityTable) {
  return (db as unknown as Record<string, { put: (v: unknown) => Promise<unknown>; get: (id: string) => Promise<unknown>; delete: (id: string) => Promise<void>; toArray: () => Promise<unknown[]> }>)[name];
}

export async function putEntity<T extends { id: string }>(table: EntityTable, item: T): Promise<void> {
  await tableFor(table).put(stamped(item as { updatedAt?: number }));
}

export async function getEntity<T extends { id: string }>(table: EntityTable, id: string): Promise<T | undefined> {
  return (await tableFor(table).get(id)) as T | undefined;
}

export async function listEntities<T extends { id: string }>(table: EntityTable): Promise<T[]> {
  return (await tableFor(table).toArray()) as T[];
}

export async function deleteEntity(table: EntityTable, id: string): Promise<void> {
  await tableFor(table).delete(id);
}

// Alias semánticos por entidad (mantenimiento de la API clara).

export const teams = {
  put: (item: Team) => putEntity('teams', item),
  get: (id: string) => getEntity<Team>('teams', id),
  list: () => listEntities<Team>('teams'),
  delete: (id: string) => deleteEntity('teams', id),
};

export const players = {
  put: (item: Player) => putEntity('players', item),
  get: (id: string) => getEntity<Player>('players', id),
  list: () => listEntities<Player>('players'),
  delete: (id: string) => deleteEntity('players', id),
};

export const courts = {
  put: (item: Court) => putEntity('courts', item),
  get: (id: string) => getEntity<Court>('courts', id),
  list: () => listEntities<Court>('courts'),
  delete: (id: string) => deleteEntity('courts', id),
};

export const uniforms = {
  put: (item: Uniform) => putEntity('uniforms', item),
  get: (id: string) => getEntity<Uniform>('uniforms', id),
  list: () => listEntities<Uniform>('uniforms'),
  delete: (id: string) => deleteEntity('uniforms', id),
};

export const seasons = {
  put: (item: Season) => putEntity('seasons', item),
  get: (id: string) => getEntity<Season>('seasons', id),
  list: () => listEntities<Season>('seasons'),
  delete: (id: string) => deleteEntity('seasons', id),
};

export const schedules = {
  put: (item: Schedule) => putEntity('schedules', item),
  get: (id: string) => getEntity<Schedule>('schedules', id),
  list: () => listEntities<Schedule>('schedules'),
  delete: (id: string) => deleteEntity('schedules', id),
};

export const standings = {
  put: (item: Standings) => putEntity('standings', item),
  get: (id: string) => getEntity<Standings>('standings', id),
  list: () => listEntities<Standings>('standings'),
  delete: (id: string) => deleteEntity('standings', id),
};

export const playoffBrackets = {
  put: (item: PlayoffBracket) => putEntity('playoffBrackets', item),
  get: (id: string) => getEntity<PlayoffBracket>('playoffBrackets', id),
  list: () => listEntities<PlayoffBracket>('playoffBrackets'),
  delete: (id: string) => deleteEntity('playoffBrackets', id),
};

// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━
// Exportación e importación JSON versionada
// ━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━

/** Exporta todo el estado persistente a un contenedor JSON versionado. */
export async function exportData(): Promise<ExportContainer> {
  const [matchSaves, matchResults, userSettings, teamsList, playersList, courtsList, uniformsList, seasonsList, schedulesList, standingsList, playoffBracketsList] =
    await Promise.all([
      db.matchSaves.toArray(),
      db.matchResults.toArray(),
      db.userSettings.toArray(),
      db.teams.toArray(),
      db.players.toArray(),
      db.courts.toArray(),
      db.uniforms.toArray(),
      db.seasons.toArray(),
      db.schedules.toArray(),
      db.standings.toArray(),
      db.playoffBrackets.toArray(),
    ]);

  return {
    format: 'PixelDunkSave',
    schemaVersion: SCHEMA_VERSION,
    pixeldunkVersion: VERSION,
    exportedAt: NOW(),
    data: {
      matchSaves,
      matchResults,
      userSettings,
      teams: teamsList,
      players: playersList,
      courts: courtsList,
      uniforms: uniformsList,
      seasons: seasonsList,
      schedules: schedulesList,
      standings: standingsList,
      playoffBrackets: playoffBracketsList,
    },
  };
}

/** Serializa el contenedor de exportación a string JSON. */
export async function exportDataToJson(): Promise<string> {
  return JSON.stringify(await exportData(), null, 2);
}

/**
 * Valida e integra un JSON exportado.
 *
 * - Requiere confirmación explícita (`confirm: true`) antes de escribir.
 * - Valida formato, `schemaVersion` y `pixeldunkVersion`; ante conflicto no
 *   sobrescribe nada y devuelve `{ ok: false, conflict: true }`.
 * - Fusiona (upsert por id) sin eliminar registros existentes.
 */
export async function importData(
  json: string,
  options: { confirm?: boolean } = {},
): Promise<ImportResult> {
  const { confirm = false } = options;

  let container: unknown;
  try {
    container = JSON.parse(json);
  } catch (error) {
    return {
      ok: false,
      conflict: true,
      reason: 'invalid_json',
      details: error instanceof Error ? error.message : String(error),
    };
  }

  // Validación de esquema y versión antes de tocar cualquier dato.
  const c = container as ExportContainer | null;
  if (!c || typeof c !== 'object' || c.format !== 'PixelDunkSave') {
    return { ok: false, conflict: true, reason: 'unsupported_format' };
  }
  if (c.schemaVersion !== SCHEMA_VERSION) {
    return {
      ok: false,
      conflict: true,
      reason: 'schema_version_conflict',
      details: { expected: SCHEMA_VERSION, found: c.schemaVersion },
    };
  }
  if (c.pixeldunkVersion !== VERSION) {
    return {
      ok: false,
      conflict: true,
      reason: 'pixeldunk_version_conflict',
      details: { expected: VERSION, found: c.pixeldunkVersion },
    };
  }

  if (!confirm) {
    return { ok: false, confirmed: false, reason: 'requires_confirmation' };
  }

  const data = c.data;
  const imported: Record<string, number> = {};

  const putAll = async (table: string, items: unknown[] | undefined) => {
    const arr = Array.isArray(items) ? items : [];
    for (const item of arr) {
      await (db as unknown as Record<string, { put: (v: unknown) => Promise<unknown> }>)[table].put(
        stamped(item as { updatedAt?: number }),
      );
    }
    imported[table] = arr.length;
  };

  await Promise.all([
    putAll('matchSaves', data.matchSaves),
    putAll('matchResults', data.matchResults),
    putAll('userSettings', data.userSettings),
    putAll('teams', data.teams),
    putAll('players', data.players),
    putAll('courts', data.courts),
    putAll('uniforms', data.uniforms),
    putAll('seasons', data.seasons),
    putAll('schedules', data.schedules),
    putAll('standings', data.standings),
    putAll('playoffBrackets', data.playoffBrackets),
  ]);

  return { ok: true, confirmed: true, imported };
}

/** Elimina todos los registros (útil en pruebas y restablecimiento). */
export async function clearAllData(): Promise<void> {
  await db.transaction('rw', db.tables, async () => {
    await Promise.all(db.tables.map((t) => t.clear()));
  });
}
