import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth } from "@/lib/auth/rbac";

const MarkReadSchema = z.object({
  id: z.string().uuid().optional(),
});

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    const items = await prisma.notification.findMany({
      where: { userId: auth.userId },
      orderBy: { createdAt: "desc" },
      take: 30,
    });
    const unreadCount = items.filter((n) => !n.isRead).length;
    return ok({ items, unreadCount });
  } catch (err) {
    return handleApiError(err);
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    const body = await req.json().catch(() => ({}));
    const { id } = MarkReadSchema.parse(body);

    await prisma.notification.updateMany({
      where: {
        userId: auth.userId,
        ...(id ? { id } : { isRead: false }),
      },
      data: { isRead: true, readAt: new Date() },
    });

    return ok({ updated: true });
  } catch (err) {
    return handleApiError(err);
  }
}
