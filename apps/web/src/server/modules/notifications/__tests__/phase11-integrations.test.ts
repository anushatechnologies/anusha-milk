import { describe, expect, it, vi } from "vitest";
import { publishPlantEvent, subscribePlantEvents } from "@/lib/realtime/event-bus";
import { isAbnormalTankTemp } from "@/server/modules/hardware/iot-tank.service";
import { sendNotification } from "../notification.service";

describe("Phase 11 Hardware, SSE & Notification Integrations", () => {
  it("publishes and delivers real-time SSE plant events", () => {
    const listener = vi.fn();
    const unsub = subscribePlantEvents(listener);

    publishPlantEvent("tank:temperature", { tankCode: "TNK-RAW-01", temperatureC: 4.2 });
    unsub();
    publishPlantEvent("tank:temperature", { tankCode: "TNK-RAW-02", temperatureC: 4.5 });

    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener.mock.calls[0][0].type).toBe("tank:temperature");
  });

  it("flags tank temperatures above 6.0°C as abnormal", () => {
    expect(isAbnormalTankTemp(4.5)).toBe(false);
    expect(isAbnormalTankTemp(6.0)).toBe(false);
    expect(isAbnormalTankTemp(6.1)).toBe(true);
  });

  it("dispatches FCM, Email, and WhatsApp notifications in simulation mode when keys are unset", async () => {
    const res = await sendNotification({
      title: "High Temp Alert",
      body: "Silo 1 exceeded 6.0°C",
      category: "TANK_TEMP_ALERT",
      channels: ["FCM", "EMAIL", "WHATSAPP"],
    });

    expect(res.deliveries).toEqual([
      { channel: "FCM", status: "SIMULATED" },
      { channel: "EMAIL", status: "SIMULATED" },
      { channel: "WHATSAPP", status: "SIMULATED" },
    ]);
  });
});
