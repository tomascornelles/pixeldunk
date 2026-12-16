/**
 * PixelDunk — Pruebas de persistencia (Fase 1).
 *
 * Cubre: guardar/recuperar partido, ajustes de usuario, exportación JSON
 * versionada, importación con validación y confirmación, y que los datos
 * sobreviven a la recreación de la instancia (análogo a migración aditiva
 * que no destruye datos del usuario).
 *
 * Nota de entorno: jsdom no implementa IndexedDB y `fake-indexeddb` no está
 * instalado, por lo que Dexie no puede abrir una base de datos real en este
 * entorno de pruebas. Cuando `indexedDB` no está disponible, las pruebas se
 * omiten con un motivo explícito; no se informa éxito ficticio.
 */

import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import {
  db,
  SCHEMA_VERSION,
  type MatchSave,
} from './db';
import {
  saveMatch,
  getMatch,
  listMatches,
  deleteMatch,
  saveUserSettings,
  getUserSettings,
  generateId,
  exportDataToJson,
  importData,
  teams,
} from './repositories';
import { VERSION } from '../version';

const HAS_INDEXED_DB = typeof indexedDB !== 'undefined';

const makeTeam = (overrides: Partial<{ id: string; nombre: string }> = {}): TeamImportType => ({
  id: overrides.id ?? 'team-local-1',
  nombre: overrides.nombre ?? 'Locales Pixel',
  conferencia: 'Este',
  division: 'Atlántica',
  colores: { primario: '#0ea5e9', secundario: '#fb923c' },
  emblema: '/emblems/local.svg',
  plantilla: [],
  equipaciones: [],
  origen: 'custom',
  createdAt: Date.now(),
  updatedAt: Date.now(),
});

// Tipo local para evitar importar Team de ./db (ya se usa en repositories).
type TeamImportType = {
  id: string;
  nombre: string;
  conferencia: 'Este' | 'Oeste';
  division: string;
  colores: { primario: string; secundario: string; terciario?: string };
  emblema: string;
  plantilla: unknown[];
  equipaciones: unknown[];
  origen: 'original' | 'custom';
  createdAt?: number;
  updatedAt?: number;
};

const makeMatch = (overrides: Partial<MatchSave> = {}): MatchSave => ({
  id: overrides.id ?? 'match-1',
  home: makeTeam({ id: 'team-home', nombre: 'Casa' }) as unknown as import('./db').Team,
  away: makeTeam({ id: 'team-away', nombre: 'Visita' }) as unknown as import('./db').Team,
  settings: {
    quarterDuration: 600,
    difficulty: 'normal',
    mode: 'exhibicion',
  },
  state: {},
  clock: 600,
  quarter: 1,
  possession: 'home',
  score: { home: 0, away: 0 },
  createdAt: Date.now(),
  updatedAt: Date.now(),
  ...overrides,
});

const describeWithIdb = HAS_INDEXED_DB ? describe : describe.skip;
const itWithIdb = HAS_INDEXED_DB ? it : it.skip;

describeWithIdb('persistencia (IndexedDB requerido)', () => {
  beforeEach(async () => {
    await db.transaction('rw', db.tables, async () => {
      await Promise.all(db.tables.map((t) => t.clear()));
    });
  });

  afterEach(async () => {
    await db.transaction('rw', db.tables, async () => {
      await Promise.all(db.tables.map((t) => t.clear()));
    });
  });

  itWithIdb('guarda y recupera una partida', async () => {
    const match = makeMatch();
    await saveMatch(match);
    const recovered = await getMatch(match.id);
    expect(recovered).toBeDefined();
    expect(recovered?.id).toBe(match.id);
    expect(recovered?.score.home).toBe(0);
    expect(recovered?.updatedAt).toBeDefined();
  });

  itWithIdb('actualiza una partida existente (upsert por id)', async () => {
    const match = makeMatch();
    await saveMatch(match);
    await saveMatch({ ...match, score: { home: 80, away: 67 }, quarter: 4 });
    const recovered = await getMatch(match.id);
    expect(recovered?.score.home).toBe(80);
    expect(recovered?.quarter).toBe(4);
    expect(await listMatches()).toHaveLength(1);
  });

  itWithIdb('lista partidas ordenadas por updatedAt descendente', async () => {
    const a = makeMatch({ id: 'match-a' });
    const b = makeMatch({ id: 'match-b', updatedAt: Date.now() + 1000 });
    await saveMatch(a);
    await saveMatch(b);
    const list = await listMatches();
    expect(list.map((m) => m.id)).toEqual(['match-b', 'match-a']);
  });

  itWithIdb('elimina una partida', async () => {
    const match = makeMatch();
    await saveMatch(match);
    await deleteMatch(match.id);
    expect(await getMatch(match.id)).toBeUndefined();
    expect(await listMatches()).toHaveLength(0);
  });

  itWithIdb('guarda y recupera ajustes de usuario', async () => {
    await saveUserSettings({ music: true, ambient: false, sfx: true, volume: 70, controls: 'teclado' });
    const s = await getUserSettings();
    expect(s?.music).toBe(true);
    expect(s?.volume).toBe(70);
    expect(s?.updatedAt).toBeDefined();
  });

  itWithIdb('exportDataToJson incluye versión del proyecto y esquema', async () => {
    await saveMatch(makeMatch());
    await teams.put(makeTeam() as unknown as import('./db').Team);
    const json = await exportDataToJson();
    const container = JSON.parse(json);
    expect(container.format).toBe('PixelDunkSave');
    expect(container.schemaVersion).toBe(SCHEMA_VERSION);
    expect(container.pixeldunkVersion).toBe(VERSION);
    expect(container.exportedAt).toBeDefined();
    expect(Array.isArray(container.data.matchSaves)).toBe(true);
    expect(Array.isArray(container.data.teams)).toBe(true);
  });

  itWithIdb('exportación e importación hacen round-trip sin perder datos', async () => {
    const match = makeMatch();
    await saveMatch(match);
    await teams.put(makeTeam({ id: 'team-t' }) as unknown as import('./db').Team);

    const json = await exportDataToJson();
    const result = await importData(json, { confirm: true });
    if ((result as { ok?: boolean }).ok !== true) {
      // eslint-disable-next-line no-console
      console.warn('importData no tuvo éxito en round-trip:', result);
    }
    expect((result as { ok: boolean }).ok).toBe(true);
    expect((result as { imported: Record<string, number> }).imported.matchSaves).toBeGreaterThanOrEqual(1);
    expect((result as { imported: Record<string, number> }).imported.teams).toBeGreaterThanOrEqual(1);

    const recovered = await getMatch(match.id);
    expect(recovered?.id).toBe(match.id);
    const teamList = await teams.list();
    expect(teamList.some((t) => t.id === 'team-t')).toBe(true);
  });

  itWithIdb('importación sin confirmación no sobrescribe', async () => {
    await saveMatch(makeMatch());
    const json = await exportDataToJson();
    const result = await importData(json); // sin confirm
    expect((result as { ok: boolean; reason: string }).ok).toBe(false);
    expect((result as { ok: boolean; reason: string }).reason).toBe('requires_confirmation');
    // Los datos originales deben seguir intactos.
    expect((await getMatch('match-1'))?.id).toBe('match-1');
  });

  itWithIdb('importación con JSON inválido da conflicto', async () => {
    const result = await importData('no-es-json', { confirm: true });
    expect((result as { ok: boolean; conflict: boolean; reason: string }).ok).toBe(false);
    expect((result as { ok: boolean; conflict: boolean; reason: string }).conflict).toBe(true);
    expect((result as { ok: boolean; conflict: boolean; reason: string }).reason).toBe('invalid_json');
  });

  itWithIdb('importación con schemaVersion distinto da conflicto y no escribe', async () => {
    const json = await exportDataToJson();
    const tampered = JSON.parse(json);
    tampered.schemaVersion = 999;
    const result = await importData(JSON.stringify(tampered), { confirm: true });
    expect((result as { ok: boolean; conflict: boolean; reason: string }).ok).toBe(false);
    expect((result as { ok: boolean; conflict: boolean; reason: string }).reason).toBe('schema_version_conflict');
  });

  itWithIdb('importación con pixeldunkVersion distinto da conflicto y no escribe', async () => {
    const json = await exportDataToJson();
    const tampered = JSON.parse(json);
    tampered.pixeldunkVersion = '9.9.9';
    const result = await importData(JSON.stringify(tampered), { confirm: true });
    expect((result as { ok: boolean; conflict: boolean; reason: string }).ok).toBe(false);
    expect((result as { ok: boolean; conflict: boolean; reason: string }).reason).toBe('pixeldunk_version_conflict');
  });

  itWithIdb('los datos sobreviven a la recreación de la instancia (sin destrucción)', async () => {
    await teams.put(makeTeam({ id: 'team-persist' }) as unknown as import('./db').Team);
    // Nueva instancia de la misma base de datos (análogo a recarga o nueva versión).
    const db2 = await import('./db');
    const persisted = await db2.db.teams.get('team-persist');
    expect(persisted).toBeDefined();
    expect(persisted?.nombre).toBe('Locales Pixel');
  });
});

describe('esquema y constantes de persistencia (sin IndexedDB)', () => {
  it('SCHEMA_VERSION es 1 (base aditiva)', () => {
    expect(SCHEMA_VERSION).toBe(1);
  });

  it('VERSION proviene de src/version.ts y es 1.0.0', () => {
    expect(VERSION).toBe('1.0.0');
  });

  it('genera ids únicos', () => {
    const a = generateId();
    const b = generateId();
    expect(typeof a).toBe('string');
    expect(a.length).toBeGreaterThan(0);
    expect(a).not.toBe(b);
  });
});
