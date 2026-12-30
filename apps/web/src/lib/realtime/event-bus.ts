import { EventEmitter } from "events";

export interface RealtimePlantEvent {
  type: "tank:temperature" | "collection:recorded" | "order:updated" | "alert:created";
  payload: Record<string, unknown>;
  timestamp: string;
}

const globalForBus = globalThis as unknown as {
  plantEventBus: EventEmitter | undefined;
};

const bus = globalForBus.plantEventBus ?? new EventEmitter();
bus.setMaxListeners(100);

if (process.env.NODE_ENV !== "production") {
  globalForBus.plantEventBus = bus;
}

export function publishPlantEvent(
  type: RealtimePlantEvent["type"],
  payload: Record<string, unknown>
): RealtimePlantEvent {
  const event: RealtimePlantEvent = {
    type,
    payload,
    timestamp: new Date().toISOString(),
  };
  bus.emit("plant-event", event);
  return event;
}

export function subscribePlantEvents(
  listener: (event: RealtimePlantEvent) => void
): () => void {
  bus.on("plant-event", listener);
  return () => {
    bus.off("plant-event", listener);
  };
}
