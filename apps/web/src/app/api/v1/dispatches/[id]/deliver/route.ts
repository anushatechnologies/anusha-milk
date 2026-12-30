import { NextRequest } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";

const DeliverSchema = z.object({
  clientRequestId: z.string().uuid().optional(),
  receivedByName: z.string().min(2),
  shortageQty: z.number().int().min(0).default(0),
  returnedQty: z.number().int().min(0).default(0),
  notes: z.string().optional(),
});

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "dispatch:deliver");

    const { id } = await context.params;
    const body = await req.json();
    const input = DeliverSchema.parse(body);

    if (input.clientRequestId) {
      const existing = await prisma.deliveryConfirmation.findUnique({
        where: { clientRequestId: input.clientRequestId },
      });
      if (existing) return ok(existing, { deduplicated: true });
    }

    const [confirmation] = await prisma.$transaction([
      prisma.deliveryConfirmation.create({
        data: {
          dispatchId: id,
          clientRequestId: input.clientRequestId ?? null,
          receivedByName: input.receivedByName,
          shortageQty: input.shortageQty,
          returnedQty: input.returnedQty,
          notes: input.notes ?? null,
        },
      }),
      prisma.dispatch.update({
        where: { id },
        data: {
          status: input.returnedQty > 0 ? "PARTIAL_RETURN" : "DELIVERED",
        },
      }),
    ]);

    return ok(confirmation, undefined, 201);
  } catch (err) {
    return handleApiError(err);
  }
}
