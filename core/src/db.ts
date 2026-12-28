/**
 * Turso / libSQL access with an offline fallback.
 *
 * One client for every surface. When the network is down (or no URL is
 * configured, as in the demo) reads come from the local cache and writes are
 * queued, then flushed on the next successful connection.
 */

export interface DbClient {
  execute(sql: string, args?: unknown[]): Promise<{ rows: Record<string, unknown>[] }>;
}

export interface OfflineQueueEntry {
  sql: string;
  args: unknown[];
  queuedAt: string;
}

export class LocalCache {
  private queue: OfflineQueueEntry[] = [];
  private rows = new Map<string, Record<string, unknown>[]>();

  put(key: string, value: Record<string, unknown>[]): void {
    this.rows.set(key, value);
  }

  get(key: string): Record<string, unknown>[] {
    return this.rows.get(key) ?? [];
  }

  enqueue(sql: string, args: unknown[]): void {
    this.queue.push({ sql, args, queuedAt: new Date().toISOString() });
  }

  pending(): OfflineQueueEntry[] {
    return [...this.queue];
  }

  clear(): void {
    this.queue = [];
  }
}

/** Minimal libSQL HTTP client (v2 pipeline endpoint). */
export function createTursoClient(url: string, token: string): DbClient {
  const endpoint = url.replace(/\/$/, "") + "/v2/pipeline";
  return {
    async execute(sql, args = []) {
      const body = {
        requests: [
          { type: "execute", stmt: { sql, args: args.map(toLibSqlValue) } },
          { type: "close" },
        ],
      };
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${token}` },
        body: JSON.stringify(body),
      });
      if (!res.ok) throw new Error(`turso ${res.status}`);
      const json = (await res.json()) as {
        results: { type: string; response?: { result: { cols: { name: string }[]; rows: { value: unknown }[][] } } }[];
      };
      const first = json.results[0];
      if (!first.response) return { rows: [] };
      const { cols, rows } = first.response.result;
      return {
        rows: rows.map((row) =>
          Object.fromEntries(row.map((cell, i) => [cols[i].name, fromLibSqlValue(cell.value)])),
        ),
      };
    },
  };
}

function toLibSqlValue(value: unknown) {
  if (value === null || value === undefined) return { type: "null" };
  if (typeof value === "number") return { type: "integer", value: String(value) };
  return { type: "text", value: String(value) };
}

function fromLibSqlValue(value: unknown): unknown {
  if (value && typeof value === "object" && "value" in (value as Record<string, unknown>)) {
    return (value as { value: unknown }).value;
  }
  return value;
}

/** Runs against Turso, falls back to the cache, and flushes what it queued. */
export class OfflineFirstRepository {
  constructor(
    private readonly client: DbClient | null,
    private readonly cache: LocalCache,
  ) {}

  async select(key: string, sql: string, args: unknown[] = []): Promise<Record<string, unknown>[]> {
    if (this.client) {
      try {
        const { rows } = await this.client.execute(sql, args);
        this.cache.put(key, rows);
        await this.flush();
        return rows;
      } catch {
        /* offline: fall through to the cache */
      }
    }
    return this.cache.get(key);
  }

  async write(sql: string, args: unknown[] = []): Promise<"synced" | "queued"> {
    if (this.client) {
      try {
        await this.client.execute(sql, args);
        return "synced";
      } catch {
        /* offline: queue it */
      }
    }
    this.cache.enqueue(sql, args);
    return "queued";
  }

  async flush(): Promise<number> {
    if (!this.client) return 0;
    const pending = this.cache.pending();
    let sent = 0;
    for (const entry of pending) {
      try {
        await this.client.execute(entry.sql, entry.args);
        sent += 1;
      } catch {
        break;
      }
    }
    if (sent === pending.length) this.cache.clear();
    return sent;
  }
}
