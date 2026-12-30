import { NextResponse } from "next/server";
import { ZodError } from "zod";
import { randomUUID } from "crypto";

export class AppError extends Error {
  constructor(
    public readonly code: string,
    message: string,
    public readonly statusCode: number = 400,
    public readonly details?: unknown
  ) {
    super(message);
    this.name = "AppError";
  }
}

export function ok<T>(data: T, meta?: Record<string, unknown>, status = 200) {
  return NextResponse.json(
    {
      success: true,
      data,
      ...(meta ? { meta } : {}),
      requestId: randomUUID(),
    },
    { status }
  );
}

export function handleApiError(err: unknown) {
  const requestId = randomUUID();

  if (err instanceof AppError) {
    return NextResponse.json(
      {
        success: false,
        error: { code: err.code, message: err.message, details: err.details ?? [] },
        requestId,
      },
      { status: err.statusCode }
    );
  }

  if (err instanceof ZodError) {
    return NextResponse.json(
      {
        success: false,
        error: {
          code: "VALIDATION_ERROR",
          message: "Request validation failed",
          details: err.flatten().fieldErrors,
        },
        requestId,
      },
      { status: 422 }
    );
  }

  console.error(`[API Error ${requestId}]`, err);
  return NextResponse.json(
    {
      success: false,
      error: { code: "INTERNAL_ERROR", message: "An unexpected server error occurred" },
      requestId,
    },
    { status: 500 }
  );
}
