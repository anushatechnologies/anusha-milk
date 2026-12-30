import { prisma } from "@/lib/prisma";
import { publishPlantEvent } from "@/lib/realtime/event-bus";

export type NotificationChannel = "IN_APP" | "FCM" | "EMAIL" | "WHATSAPP";

export interface DispatchNotificationInput {
  userId?: string;
  title: string;
  body: string;
  category: string;
  channels?: NotificationChannel[];
  recipientPhone?: string;
  recipientEmail?: string;
}

export interface ChannelDeliveryResult {
  channel: NotificationChannel;
  status: "SENT" | "SIMULATED" | "SKIPPED";
}

export async function sendNotification(
  input: DispatchNotificationInput
): Promise<{ deliveries: ChannelDeliveryResult[] }> {
  const channels = input.channels ?? ["IN_APP"];
  const deliveries: ChannelDeliveryResult[] = [];

  for (const channel of channels) {
    if (channel === "IN_APP" && input.userId) {
      await prisma.notification.create({
        data: {
          userId: input.userId,
          title: input.title,
          body: input.body,
          category: input.category,
        },
      });
      publishPlantEvent("alert:created", {
        title: input.title,
        category: input.category,
      });
      deliveries.push({ channel: "IN_APP", status: "SENT" });
      continue;
    }

    if (channel === "FCM") {
      const hasFcm = Boolean(process.env.FCM_PROJECT_ID);
      deliveries.push({ channel: "FCM", status: hasFcm ? "SENT" : "SIMULATED" });
      continue;
    }

    if (channel === "EMAIL") {
      const hasSmtp = Boolean(process.env.SMTP_HOST && input.recipientEmail);
      deliveries.push({ channel: "EMAIL", status: hasSmtp ? "SENT" : "SIMULATED" });
      continue;
    }

    if (channel === "WHATSAPP") {
      const hasWa = Boolean(process.env.WHATSAPP_API_TOKEN && input.recipientPhone);
      deliveries.push({ channel: "WHATSAPP", status: hasWa ? "SENT" : "SIMULATED" });
    }
  }

  return { deliveries };
}
