import * as SQLite from "expo-sqlite";
import { apiRequest } from "./api";

export interface OfflineQueueItem {
  clientRequestId: string;
  endpoint: string;
  method: "POST";
  payload: Record<string, unknown>;
  createdAt: string;
  label: string;
  retryCount: number;
  lastError: string | null;
}

export interface QueueStorage {
  listPending(): Promise<OfflineQueueItem[]>;
  insert(item: OfflineQueueItem): Promise<void>;
  remove(clientRequestId: string): Promise<void>;
  markFailure(clientRequestId: string, errorMessage: string): Promise<void>;
}

let dbPromise: Promise<SQLite.SQLiteDatabase> | null = null;

async function getDb(): Promise<SQLite.SQLiteDatabase> {
  if (!dbPromise) {
    dbPromise = (async () => {
      const db = await SQLite.openDatabaseAsync("dairyflow_staff.db");
      await db.execAsync(`
        PRAGMA journal_mode = WAL;
        CREATE TABLE IF NOT EXISTS offline_queue (
          client_request_id TEXT PRIMARY KEY NOT NULL,
          endpoint TEXT NOT NULL,
          method TEXT NOT NULL,
          payload_json TEXT NOT NULL,
          label TEXT NOT NULL,
          retry_count INTEGER NOT NULL DEFAULT 0,
          last_error TEXT,
          created_at TEXT NOT NULL
        );
      `);
      return db;
    })();
  }
  return dbPromise;
}

interface SqliteRow {
  client_request_id: string;
  endpoint: string;
  method: "POST";
  payload_json: string;
  label: string;
  retry_count: number;
  last_error: string | null;
  created_at: string;
}

export const sqliteQueueStorage: QueueStorage = {
  async listPending() {
    const db = await getDb();
    const rows = await db.getAllAsync<SqliteRow>(
      "SELECT * FROM offline_queue ORDER BY created_at ASC"
    );
    return rows.map((r) => ({
      clientRequestId: r.client_request_id,
      endpoint: r.endpoint,
      method: r.method,
      payload: JSON.parse(r.payload_json) as Record<string, unknown>,
      label: r.label,
      retryCount: r.retry_count,
      lastError: r.last_error,
      createdAt: r.created_at,
    }));
  },

  async insert(item) {
    const db = await getDb();
    await db.runAsync(
      `INSERT OR IGNORE INTO offline_queue
       (client_request_id, endpoint, method, payload_json, label, retry_count, last_error, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        item.clientRequestId,
        item.endpoint,
        item.method,
        JSON.stringify(item.payload),
        item.label,
        item.retryCount,
        item.lastError,
        item.createdAt,
      ]
    );
  },

  async remove(clientRequestId) {
    const db = await getDb();
    await db.runAsync("DELETE FROM offline_queue WHERE client_request_id = ?", [
      clientRequestId,
    ]);
  },

  async markFailure(clientRequestId, errorMessage) {
    const db = await getDb();
    await db.runAsync(
      "UPDATE offline_queue SET retry_count = retry_count + 1, last_error = ? WHERE client_request_id = ?",
      [errorMessage, clientRequestId]
    );
  },
};

export function generateClientUuid(): string {
  return "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
    const r = (Math.random() * 16) | 0;
    const v = c === "x" ? r : (r & 0x3) | 0x8;
    return v.toString(16);
  });
}

export async function getOfflineQueue(
  storage: QueueStorage = sqliteQueueStorage
): Promise<OfflineQueueItem[]> {
  return storage.listPending();
}

export async function enqueueOfflineAction(
  item: Omit<OfflineQueueItem, "clientRequestId" | "createdAt" | "retryCount" | "lastError">,
  storage: QueueStorage = sqliteQueueStorage
): Promise<OfflineQueueItem> {
  const entry: OfflineQueueItem = {
    ...item,
    clientRequestId: generateClientUuid(),
    retryCount: 0,
    lastError: null,
    createdAt: new Date().toISOString(),
  };
  await storage.insert(entry);
  return entry;
}

export async function syncOfflineQueue(
  storage: QueueStorage = sqliteQueueStorage,
  sender: (endpoint: string, body: Record<string, unknown>) => Promise<unknown> = (
    endpoint,
    body
  ) =>
    apiRequest(endpoint, {
      method: "POST",
      body: JSON.stringify(body),
    })
): Promise<{
  synced: number;
  failed: number;
  remaining: number;
}> {
  const queue = await storage.listPending();
  if (queue.length === 0) return { synced: 0, failed: 0, remaining: 0 };

  let synced = 0;
  let failed = 0;

  for (const item of queue) {
    try {
      await sender(item.endpoint, {
        ...item.payload,
        clientRequestId: item.clientRequestId,
      });
      await storage.remove(item.clientRequestId);
      synced += 1;
    } catch (err) {
      failed += 1;
      const msg = err instanceof Error ? err.message : "Sync failed";
      await storage.markFailure(item.clientRequestId, msg);
    }
  }

  const remainingList = await storage.listPending();
  return {
    synced,
    failed,
    remaining: remainingList.length,
  };
}
