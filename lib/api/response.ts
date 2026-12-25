import { NextResponse } from "next/server";
import { ApiError, toApiError } from "./errors";

export function successResponse<T>(
  data: T,
  status = 200,
  meta?: Record<string, unknown>,
) {
  return NextResponse.json(
    {
      success: true,
      data,
      ...(meta ? { meta } : {}),
    },
    { status },
  );
}

export function errorResponse(error: unknown) {
  const apiError = toApiError(error);

  return NextResponse.json(
    {
      success: false,
      error: {
        code: apiError.code,
        message: apiError.message,
        ...(apiError.details !== undefined
          ? { details: apiError.details }
          : {}),
      },
    },
    {
      status: apiError.status,
    },
  );
}

export function notFoundResponse(message = "Resource not found.") {
  return errorResponse(
    new ApiError(404, "NOT_FOUND", message),
  );
}