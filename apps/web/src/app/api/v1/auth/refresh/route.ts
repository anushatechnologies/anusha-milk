import { NextRequest } from "next/server";
import { RefreshTokenRequestSchema } from "@dairyflow/shared";
import { AppError, handleApiError, ok } from "@/lib/api-response";
import { enforceRateLimit } from "@/lib/rate-limit";
import { rotateRefreshToken } from "@/server/modules/auth/auth.service";
import { ACCESS_COOKIE_NAME, REFRESH_COOKIE_NAME } from "@/lib/auth/rbac";

export async function POST(req: NextRequest) {
  try {
    const ip = req.headers.get("x-forwarded-for") ?? req.headers.get("x-real-ip") ?? "unknown";
    await enforceRateLimit(`auth:refresh:${ip}`, 30, 60);

    const cookieRefresh = req.cookies.get(REFRESH_COOKIE_NAME)?.value;
    let refreshToken = cookieRefresh;

    if (!refreshToken) {
      const body = await req.json().catch(() => ({}));
      const parsed = RefreshTokenRequestSchema.safeParse(body);
      if (!parsed.success) {
        throw new AppError("UNAUTHORIZED", "Refresh token is required", 401);
      }
      refreshToken = parsed.data.refreshToken;
    }

    const session = await rotateRefreshToken(refreshToken, ip);
    const response = ok(session);

    if (cookieRefresh) {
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
