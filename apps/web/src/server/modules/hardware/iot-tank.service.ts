import { prisma } from "@/lib/prisma";
import { AppError } from "@/lib/api-response";
import { publishPlantEvent } from "@/lib/realtime/event-bus";
import { sendNotification } from "@/server/modules/notifications/notification.service";

export function isAbnormalTankTemp(tempC: number): boolean {
  return tempC > 6.0;
}

export async function simulateTankTemperatureReadings(options?: {
  tankId?: string;
  simulateAlertSpike?: boolean;
  actorUserId?: string;
}) {
  if (process.env.ENABLE_HARDWARE_SIMULATOR !== "true") {
    throw new AppError("SIMULATOR_DISABLED", "Hardware simulator is disabled", 403);
  }

  const tanks = await prisma.milkTank.findMany({
    where: {
      status: "ACTIVE",
      ...(options?.tankId ? { id: options.tankId } : {}),
    },
  });

  const results = [];

  for (const tank of tanks) {
    const tempC = options?.simulateAlertSpike
      ? Number((6.6 + Math.random() * 1.4).toFixed(2))
      : Number((3.6 + Math.random() * 1.2).toFixed(2));

    const isAlert = isAbnormalTankTemp(tempC);

    const [log] = await prisma.$transaction([
      prisma.tankTemperatureLog.create({
        data: {
          tankId: tank.id,
          temperatureC: tempC,
          isAlert,
          source: "SENSOR",
        },
      }),
      prisma.milkTank.update({
        where: { id: tank.id },
        data: { currentTempC: tempC },
      }),
    ]);

    publishPlantEvent("tank:temperature", {
      tankId: tank.id,
      tankCode: tank.tankCode,
      temperatureC: tempC,
      isAlert,
    });

    if (isAlert && options?.actorUserId) {
      await sendNotification({
        userId: options.actorUserId,
        title: `High Tank Temp Alert: ${tank.tankCode}`,
        body: `Silo ${tank.name} reached ${tempC}°C (above 6.0°C threshold).`,
        category: "TANK_TEMP_ALERT",
        channels: ["IN_APP", "FCM", "WHATSAPP"],
      });
    }

    results.push({ tankCode: tank.tankCode, temperatureC: tempC, isAlert, logId: log.id });
  }

  return results;
}
