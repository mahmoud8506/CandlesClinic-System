// Turso / libSQL HTTP client.
//
// libSQL speaks a JSON pipeline protocol over HTTPS:
//   POST <db-url>/v2/pipeline   Authorization: Bearer <token>
//   { "requests": [ { "type": "execute", "stmt": { "sql": "...", "args": [...] } } ] }
// This module exposes a tiny query/execute layer plus the table mapping that
// turns snake_case rows into the entity objects the UI uses.

import type { Database, TableKey } from './types';

export interface TursoConfig {
  url: string;
  token: string;
}

export interface Row {
  [column: string]: string | null;
}

type SqlArg = string | number | null;

const META: Record<TableKey, { table: string; bools: string[]; nums: string[]; noId?: boolean }> = {
  branches: { table: 'branches', bools: ['is_active'], nums: [] },
  departments: { table: 'departments', bools: ['is_active'], nums: ['sort_order'] },
  services: { table: 'services', bools: ['is_active'], nums: ['price_egp', 'duration_minutes'] },
  doctors: { table: 'doctors', bools: ['is_active'], nums: ['experience_years', 'rating'] },
  doctorServices: { table: 'doctor_services', bools: [], nums: [], noId: true },
  doctorSchedules: {
    table: 'doctor_schedules',
    bools: ['is_active'],
    nums: ['slot_duration_minutes'],
  },
  patients: { table: 'patients', bools: [], nums: ['age'] },
  familyMembers: { table: 'family_members', bools: [], nums: ['age'] },
  staff: { table: 'staff', bools: ['is_active'], nums: [] },
  appointments: {
    table: 'appointments',
    bools: [],
    nums: ['duration_minutes'],
  },
  offers: {
    table: 'offers',
    bools: ['is_active'],
    nums: ['price_egp', 'original_price_egp', 'sessions_count'],
  },
  purchasedPackages: {
    table: 'purchased_packages',
    bools: [],
    nums: ['sessions_total', 'sessions_used'],
  },
  reviews: { table: 'reviews', bools: ['is_verified'], nums: ['rating'] },
  articles: { table: 'blog_articles', bools: ['is_published'], nums: [] },
  whatsappTemplates: { table: 'whatsapp_templates', bools: [], nums: [] },
};

export function snake(name: string): string {
  return name.replace(/[A-Z]/g, (c) => `_${c.toLowerCase()}`);
}

function arg(value: SqlArg) {
  if (value === null || value === undefined) return { type: 'null' };
  if (typeof value === 'number') {
    return Number.isInteger(value)
      ? { type: 'integer', value: `${value}` }
      : { type: 'float', value };
  }
  return { type: 'text', value: `${value}` };
}

interface PipelineResult {
  results?: Array<{
    type?: string;
    response?: {
      type?: string;
      result?: {
        cols?: Array<{ name: string }>;
        rows?: Array<Array<{ type: string; value?: unknown }>>;
      };
    };
    error?: { message?: string };
  }>;
  error?: string;
}

function normaliseUrl(url: string): string {
  return url
    .trim()
    .replace(/^libsql:\/\//, 'https://')
    .replace(/^wss:\/\//, 'https://')
    .replace(/^ws:\/\//, 'http://')
    .replace(/\/+$/, '');
}

export class TursoClient {
  private readonly endpoint: string;
  private readonly token: string;

  constructor(config: TursoConfig) {
    this.endpoint = `${normaliseUrl(config.url)}/v2/pipeline`;
    this.token = config.token;
  }

  async pipeline(
    statements: Array<{ sql: string; args?: SqlArg[] }>,
  ): Promise<Array<{ cols: string[]; rows: Row[] }>> {
    const body = {
      requests: [
        ...statements.map((s) => ({
          type: 'execute',
          stmt: { sql: s.sql, args: (s.args ?? []).map(arg) },
        })),
        { type: 'close' },
      ],
    };

    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);
    let response: Response;
    try {
      response = await fetch(this.endpoint, {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${this.token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(body),
        signal: controller.signal,
      });
    } finally {
      clearTimeout(timeout);
    }

    if (!response.ok) {
      const text = await response.text().catch(() => '');
      throw new Error(`Turso HTTP ${response.status}: ${text.slice(0, 200)}`);
    }

    const payload = (await response.json()) as PipelineResult;
    const results = payload.results ?? [];
    const out: Array<{ cols: string[]; rows: Row[] }> = [];

    for (const entry of results) {
      if (entry.type === 'error' || entry.error) {
        throw new Error(entry.error?.message ?? 'Turso query failed');
      }
      const result = entry.response?.result;
      if (!result) continue;
      const cols = (result.cols ?? []).map((c) => c.name);
      const rows = (result.rows ?? []).map((raw) => {
        const row: Row = {};
        cols.forEach((name, i) => {
          const cell = raw[i];
          row[name] = cell && cell.value !== undefined && cell.value !== null
            ? String(cell.value)
            : null;
        });
        return row;
      });
      out.push({ cols, rows });
    }
    return out;
  }

  async execute(sql: string, args: SqlArg[] = []): Promise<void> {
    await this.pipeline([{ sql, args }]);
  }
}

/** Read every table into one Database object. */
export async function loadDatabase(client: TursoClient): Promise<Database> {
  const keys = Object.keys(META) as TableKey[];
  const results = await client.pipeline(
    keys.map((key) => ({ sql: `SELECT * FROM ${META[key].table}` })),
  );

  const db = {} as Database;
  keys.forEach((key, index) => {
    const meta = META[key];
    const rows = results[index]?.rows ?? [];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const list = rows.map((row) => {
      const entity: Record<string, unknown> = {};
      for (const [column, value] of Object.entries(row)) {
        const field = column.replace(/_([a-z])/g, (_, c: string) => c.toUpperCase());
        if (meta.bools.includes(column)) entity[field] = value === '1' || value === 'true';
        else if (meta.nums.includes(column)) entity[field] = value === null ? 0 : Number(value);
        else entity[field] = value;
      }
      return entity;
    });
    (db as unknown as Record<string, unknown[]>)[key] = list;
  });
  return db;
}

/** INSERT OR REPLACE one entity row. */
export async function upsertRow(
  client: TursoClient,
  key: TableKey,
  row: Record<string, unknown>,
): Promise<void> {
  const meta = META[key];
  const columns: string[] = [];
  const values: SqlArg[] = [];

  for (const [field, value] of Object.entries(row)) {
    if (value === undefined) continue;
    columns.push(snake(field));
    if (typeof value === 'boolean') values.push(value ? 1 : 0);
    else if (value === null) values.push(null);
    else if (typeof value === 'number') values.push(value);
    else values.push(String(value));
  }

  const placeholders = columns.map(() => '?').join(', ');
  await client.execute(
    `INSERT OR REPLACE INTO ${meta.table} (${columns.join(', ')}) VALUES (${placeholders})`,
    values,
  );
}

export async function deleteRow(
  client: TursoClient,
  key: TableKey,
  id: string,
): Promise<void> {
  const meta = META[key];
  await client.execute(`DELETE FROM ${META[key].table} WHERE id = ?`, [id]);
  void meta;
}

export function tableName(key: TableKey): string {
  return META[key].table;
}

export function hasIdColumn(key: TableKey): boolean {
  return !META[key].noId;
}
