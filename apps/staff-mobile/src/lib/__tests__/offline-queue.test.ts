import { describe, expect, it, vi } from "vitest";
import {
  enqueueOfflineAction,
  generateClientUuid,
  getOfflineQueue,
  syncOfflineQueue,
  type OfflineQueueItem,
  type QueueStorage,
} from "../offline-queue";

vi.mock("expo-sqlite", () => ({
  openDatabaseAsync: vi.fn(),
}));

vi.mock("../api", () => ({
  apiRequest: vi.fn(),
}));

function createMemoryQueueStorage(): QueueStorage {
  const rows: OfflineQueueItem[] = [];
  return {
    async listPending() {
      return [...rows];
    },
    async insert(item) {
      if (!rows.some((r) => r.clientRequestId === item.clientRequestId)) {
        rows.push(item);
      }
    },
    async remove(clientRequestId) {
      const idx = rows.findIndex((r) => r.clientRequestId === clientRequestId);
      if (idx >= 0) rows.splice(idx, 1);
    },
    async markFailure(clientRequestId, errorMessage) {
      const item = rows.find((r) => r.clientRequestId === clientRequestId);
      if (item) {
        item.retryCount += 1;
        item.lastError = errorMessage;
      }
    },
  };
}

describe("Staff Mobile SQLite Offline Sync Queue", () => {
  it("generates unique UUID v4 clientRequestIds", () => {
    const a = generateClientUuid();
    const b = generateClientUuid();
    expect(a).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
    expect(a).not.toBe(b);
  });

  it("enqueues offline actions and syncs them with idempotency keys", async () => {
    const storage = createMemoryQueueStorage();
    const item = await enqueueOfflineAction(
      {
        endpoint: "/procurement/collections",
        method: "POST",
        payload: { quantityLiters: 45, milkType: "COW" },
        label: "Milk 45L",
      },
      storage
    );

    expect((await getOfflineQueue(storage)).length).toBe(1);

    const sender = vi.fn().mockResolvedValue({ id: "col-1" });
    const res = await syncOfflineQueue(storage, sender);

    expect(sender).toHaveBeenCalledWith("/procurement/collections", {
      quantityLiters: 45,
      milkType: "COW",
      clientRequestId: item.clientRequestId,
    });
    expect(res).toEqual({ synced: 1, failed: 0, remaining: 0 });
  });

  it("retains failed items, increments retryCount, and records lastError", async () => {
    const storage = createMemoryQueueStorage();
    await enqueueOfflineAction(
      {
        endpoint: "/quality/checks",
        method: "POST",
        payload: { overallStatus: "APPROVED" },
        label: "QC Check",
      },
      storage
    );

    const failingSender = vi.fn().mockRejectedValue(new Error("Network timeout"));
    const res = await syncOfflineQueue(storage, failingSender);

    expect(res).toEqual({ synced: 0, failed: 1, remaining: 1 });
    const remaining = await getOfflineQueue(storage);
    expect(remaining[0].retryCount).toBe(1);
    expect(remaining[0].lastError).toBe("Network timeout");
  });
});
