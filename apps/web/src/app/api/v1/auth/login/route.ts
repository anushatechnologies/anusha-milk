import { NextRequest } from "next/server";
import { LoginRequestSchema } from "@dairyflow/shared";
import { handleApiError, ok } from "@/lib/api-response";
import { enforceRateLimit } from "@/lib/rate-limit";
import { loginWithCredentials } from "@/server/modules/auth/auth.service";
import { ACCESS_COOKIE_NAME, REFRESH_COOKIE_NAME } from "@/lib/auth/rbac";

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") ?? req.headers.get("x-real-ip") ?? "unknown";
    await enforceRateLimit(`auth:login:${ip}`, 15, 60);

    const body = await req.json();
    const input = LoginRequestSchema.parse(body);

    const session = await loginWithCredentials({
      identifier: input.identifier,
      password: input.password,
      appType: input.appType,
      deviceId: input.deviceId,
      ipAddress: ip,
    });

    const response = ok(session);

    if (input.appType === "WEB") {
      const isProd = process.env.NODE_ENV === "production";
      response.cookies.set(ACCESS_COOKIE_NAME, session.accessToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: isProd,
        path: "/",
        maxAge: 15 * 60,
      });
      response.cookies.set(REFRESH_COOKIE_NAME, session.refreshToken, {
        httpOnly: true,
        sameSite: "lax",
        secure: isProd,
        path: "/api/v1/auth",
        maxAge: 30 * 24 * 60 * 60,
      });
    }

    return response;
  } catch (err) {
    return handleApiError(err);
  }
}
