import { NextRequest } from "next/server";
import { AppError, handleApiError, ok } from "@/lib/api-response";
import { requireAuth, requirePermission } from "@/lib/auth/rbac";

export async function POST(req: NextRequest) {
  try {
    const auth = await requireAuth(req);
    requirePermission(auth, "procurement:create");

    if (process.env.ENABLE_HARDWARE_SIMULATOR !== "true") {
      throw new AppError("SIMULATOR_DISABLED", "Hardware simulator is disabled in this environment", 403);
    }

    const body = await req.json().catch(() => ({}));
    const milkType = body.milkType === "BUFFALO" ? "BUFFALO" : "COW";

    const reading =
      milkType === "BUFFALO"
        ? {
            deviceId: "BT-MILK-ANALYZER-SIM-01",
            milkType: "BUFFALO",
            fatPercent: Number((6.4 + Math.random() * 1.1).toFixed(2)),
            snfPercent: Number((8.8 + Math.random() * 0.6).toFixed(2)),
            temperatureC: Number((4.0 + Math.random() * 1.2).toFixed(1)),
            density: 1.031,
            adulterationPass: true,
          }
        : {
            deviceId: "BT-MILK-ANALYZER-SIM-01",
            milkType: "COW",
            fatPercent: Number((3.8 + Math.random() * 0.8).toFixed(2)),
            snfPercent: Number((8.3 + Math.random() * 0.5).toFixed(2)),
            temperatureC: Number((4.1 + Math.random() * 1.1).toFixed(1)),
            density: 1.028,
            adulterationPass: true,
          };

    return ok(reading);
  } catch (err) {
    return handleApiError(err);
  }
}
