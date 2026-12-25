export type ApiErrorCode =
  | "BAD_REQUEST"
  | "VALIDATION_ERROR"
  | "UNAUTHORIZED"
  | "FORBIDDEN"
  | "NOT_FOUND"
  | "CONFLICT"
  | "DATABASE_ACCESS_DENIED"
  | "RELATED_RECORD_NOT_FOUND"
  | "DUPLICATE_RECORD"
  | "INVALID_DATABASE_VALUE"
  | "INTERNAL_SERVER_ERROR";

export class ApiError extends Error {
  public readonly status: number;
  public readonly code: ApiErrorCode;
  public readonly details?: unknown;

  constructor(
    status: number,
    code: ApiErrorCode,
    message: string,
    details?: unknown,
  ) {
    super(message);

    this.name = "ApiError";
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

type SupabaseLikeError = {
  code?: string;
  message?: string;
  details?: string;
  hint?: string;
};

export function mapDatabaseError(error: unknown): ApiError {
  const dbError = error as SupabaseLikeError | null;

  switch (dbError?.code) {
    case "42501":
      return new ApiError(
        403,
        "DATABASE_ACCESS_DENIED",
        "Database access denied.",
        dbError,
      );

    case "23503":
      return new ApiError(
        404,
        "RELATED_RECORD_NOT_FOUND",
        "A related record was not found.",
        dbError,
      );

    case "23505":
      return new ApiError(
        409,
        "DUPLICATE_RECORD",
        "A record with the same unique value already exists.",
        dbError,
      );

    case "23514":
      return new ApiError(
        422,
        "INVALID_DATABASE_VALUE",
        "The provided value violates a database constraint.",
        dbError,
      );

    case "22P02":
      return new ApiError(
        400,
        "BAD_REQUEST",
        "One or more provided values have an invalid format.",
        dbError,
      );

    default:
      return new ApiError(
        500,
        "INTERNAL_SERVER_ERROR",
        "An unexpected database error occurred.",
        dbError,
      );
  }
}

export function toApiError(error: unknown): ApiError {
  if (error instanceof ApiError) {
    return error;
  }

  return mapDatabaseError(error);
}