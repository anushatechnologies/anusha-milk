import { NextResponse } from "next/server";

export async function GET() {
  return NextResponse.json({
    openapi: "3.1.0",
    info: {
      title: "DairyFlow AI Unified ERP API",
      version: "1.0.0",
      description:
        "Centralized Next.js API serving Admin Web ERP, Staff Mobile App, and Distributor Mobile App.",
    },
    servers: [{ url: "/api/v1" }],
    components: {
      securitySchemes: {
        BearerAuth: {
          type: "http",
          scheme: "bearer",
          bearerFormat: "JWT",
        },
      },
    },
    paths: {
      "/health": {
        get: {
          tags: ["System"],
          summary: "System health check",
          responses: { "200": { description: "Healthy" } },
        },
      },
      "/auth/login": {
        post: {
          tags: ["Authentication"],
          summary: "Authenticate Web, Staff Mobile, or Distributor Mobile user",
          responses: {
            "200": { description: "Authenticated with Access & Refresh tokens" },
            "401": { description: "Invalid credentials" },
            "429": { description: "Rate limit exceeded" },
          },
        },
      },
      "/auth/refresh": {
        post: {
          tags: ["Authentication"],
          summary: "Rotate refresh token and issue new access token",
          responses: { "200": { description: "Token rotated" }, "401": { description: "Invalid/revoked refresh token" } },
        },
      },
      "/auth/logout": {
        post: {
          tags: ["Authentication"],
          summary: "Revoke refresh token family and clear cookies",
          responses: { "200": { description: "Logged out" } },
        },
      },
      "/auth/me": {
        get: {
          tags: ["Authentication"],
          summary: "Get current authenticated user profile, roles & permissions",
          security: [{ BearerAuth: [] }],
          responses: { "200": { description: "User profile" }, "401": { description: "Unauthorized" } },
        },
      },
    },
  });
}
