import { NextRequest } from "next/server";
import { handleApiError, ok } from "@/lib/api-response";
import { revokeRefreshToken } from "@/server/modules/auth/auth.service";
import { ACCESS_COOKIE_NAME, REFRESH_COOKIE_NAME } from "@/lib/auth/rbac";

export async function POST(req: NextRequest) {
  try {
    const cookieRefresh = req.cookies.get(REFRESH_COOKIE_NAME)?.value;
    const body = await req.json().catch(() => ({}));
    const rawToken = cookieRefresh || (typeof body.refreshToken === "string" ? body.refreshToken : null);

    if (rawToken) {
      await revokeRefreshToken(rawToken);
    }

    const response = ok({ loggedOut: true });
    response.cookies.delete(ACCESS_COOKIE_NAME);
    response.cookies.delete(REFRESH_COOKIE_NAME);
    return response;
  } catch (err) {
    return handleApiError(err);
  }
}
