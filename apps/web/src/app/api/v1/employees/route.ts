import { NextRequest } from "next/server";
import { prisma } from "@/lib/prisma";
import { handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";

export async function GET(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "employees:read");

    const employees = await prisma.employee.findMany({
      where: { deletedAt: null },
      orderBy: { employeeCode: "asc" },
      include: {
        user: { select: { fullName: true, email: true, phone: true } },
        department: { select: { name: true } },
        assignments: { orderBy: { assignmentDate: "desc" }, take: 3 },
      },
    });

    return ok(employees);
  } catch (err) {
    return handleApiError(err);
  }
}
