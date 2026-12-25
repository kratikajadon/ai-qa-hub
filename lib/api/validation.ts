import { ApiError } from "./errors";

export function isValidUuid(value: unknown): value is string {
  if (typeof value !== "string") {
    return false;
  }

  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value,
  );
}

export function requireUuid(
  value: unknown,
  fieldName: string,
): string {
  if (!isValidUuid(value)) {
    throw new ApiError(
      400,
      "BAD_REQUEST",
      `${fieldName} must be a valid UUID.`,
    );
  }

  return value;
}

export function requireNonEmptyString(
  value: unknown,
  fieldName: string,
): string {
  if (typeof value !== "string" || value.trim().length === 0) {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      `${fieldName} is required and must be a non-empty string.`,
    );
  }

  return value.trim();
}

export function optionalString(
  value: unknown,
  fieldName: string,
): string | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  if (typeof value !== "string") {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      `${fieldName} must be a string.`,
    );
  }

  return value.trim();
}

export function requirePositiveInteger(
  value: unknown,
  fieldName: string,
): number {
  if (
    typeof value !== "number" ||
    !Number.isInteger(value) ||
    value <= 0
  ) {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      `${fieldName} must be a positive integer.`,
    );
  }

  return value;
}

export function optionalNumber(
  value: unknown,
  fieldName: string,
): number | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  if (typeof value !== "number" || Number.isNaN(value)) {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      `${fieldName} must be a number.`,
    );
  }

  return value;
}

export function requireJsonObject(
  value: unknown,
  fieldName: string,
): Record<string, unknown> {
  if (
    typeof value !== "object" ||
    value === null ||
    Array.isArray(value)
  ) {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      `${fieldName} must be a JSON object.`,
    );
  }

  return value as Record<string, unknown>;
}

export function optionalJsonObject(
  value: unknown,
  fieldName: string,
): Record<string, unknown> | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  return requireJsonObject(value, fieldName);
}

export function requireStringArray(
  value: unknown,
  fieldName: string,
): string[] {
  if (
    !Array.isArray(value) ||
    !value.every((item) => typeof item === "string")
  ) {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      `${fieldName} must be an array of strings.`,
    );
  }

  return value.map((item) => item.trim());
}

export function validateEnum<T extends string>(
  value: unknown,
  fieldName: string,
  allowedValues: readonly T[],
): T {
  if (
    typeof value !== "string" ||
    !allowedValues.includes(value as T)
  ) {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      `${fieldName} must be one of: ${allowedValues.join(", ")}.`,
    );
  }

  return value as T;
}

export function validateOptionalEnum<T extends string>(
  value: unknown,
  fieldName: string,
  allowedValues: readonly T[],
): T | undefined {
  if (value === undefined || value === null) {
    return undefined;
  }

  return validateEnum(value, fieldName, allowedValues);
}

export function parseJsonBody<T = Record<string, unknown>>(
  body: unknown,
): T {
  if (
    typeof body !== "object" ||
    body === null ||
    Array.isArray(body)
  ) {
    throw new ApiError(
      400,
      "BAD_REQUEST",
      "Request body must be a JSON object.",
    );
  }

  return body as T;
}