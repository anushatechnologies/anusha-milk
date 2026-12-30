import { NextRequest } from "next/server";
import { z } from "zod";
import { ROLES } from "@dairyflow/shared";
import { prisma } from "@/lib/prisma";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";
import { enforceRateLimit } from "@/lib/rate-limit";

const ChatSchema = z.object({
  question: z.string().min(2).max(500),
});

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "ai:assistant");
    await enforceRateLimit(`ai:chat:${auth.userId}`, 20, 60);

    const body = await req.json();
    const { question } = ChatSchema.parse(body);

    const canQueryFinancials =
      auth.roles.includes(ROLES.SUPER_ADMIN) ||
      auth.permissions.includes("ai:query_financials");

    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const expiryHorizon = new Date();
    expiryHorizon.setDate(expiryHorizon.getDate() + 3);

    const [milkToday, tankSum, expiringCount, topDist] = await Promise.all([
      prisma.milkCollection.aggregate({
        where: { collectionDate: { gte: today } },
        _sum: { quantityLiters: true },
      }),
      prisma.milkTank.aggregate({ _sum: { currentVolumeLiters: true } }),
      prisma.inventoryLot.count({
        where: { quantityAvailable: { gt: 0 }, expiryDate: { lte: expiryHorizon } },
      }),
      canQueryFinancials
        ? prisma.distributor.findFirst({
            where: { isActive: true },
            orderBy: { outstandingBalance: "desc" },
            select: { businessName: true, outstandingBalance: true },
          })
        : Promise.resolve(null),
    ]);

    const plantSnapshot = {
      milk_collected_today_l: Number(milkToday._sum.quantityLiters ?? 0),
      tank_available_l: Number(tankSum._sum.currentVolumeLiters ?? 0),
      expiring_lots_count: expiringCount,
      top_outstanding_distributor: topDist
        ? {
            business_name: topDist.businessName,
            outstanding_balance: Number(topDist.outstandingBalance),
          }
        : null,
    };

    const aiUrl = process.env.AI_SERVICE_URL || "http://localhost:8000";
    const secret = process.env.AI_SERVICE_SHARED_SECRET || "replace-with-service-hmac-secret";

    try {
      const upstream = await fetch(`${aiUrl}/v1/assistant/chat`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "X-Service-Secret": secret,
        },
        body: JSON.stringify({
          question,
          can_query_financials: canQueryFinancials,
          plant_snapshot: plantSnapshot,
        }),
      });
      if (upstream.ok) {
        return ok(await upstream.json());
      }
    } catch {
      // Fallback to deterministic permission-aware summary if FastAPI container is not running
    }

    const q = question.toLowerCase();
    if ((q.includes("outstanding") || q.includes("revenue")) && !canQueryFinancials) {
      return ok({
        answer: "You do not have permission (ai:query_financials) to access financial outstandings.",
        authorized: false,
        sources: [],
      });
    }

    return ok({
      answer: `Plant Live Snapshot: ${plantSnapshot.milk_collected_today_l} L milk collected today, ${plantSnapshot.tank_available_l} L in silos, and ${plantSnapshot.expiring_lots_count} lot(s) expiring within 3 days.`,
      authorized: true,
      sources: ["milk_collections", "milk_tanks", "inventory_lots"],
    });
  } catch (err) {
    return handleApiError(err);
  }
}
