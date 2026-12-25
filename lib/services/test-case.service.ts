
import { createClient } from "@/lib/supabase/server";
import { ApiError, mapDatabaseError } from "@/lib/api/errors";
import {
  requireNonEmptyString,
  requirePositiveInteger,
  requireUuid,
  validateEnum,
} from "@/lib/api/validation";
import type { Json, TestCase } from "@/lib/types/database";

const VALID_PRIORITIES = [
  "critical",
  "high",
  "medium",
  "low",
] as const;

const VALID_REVIEW_STATUSES = [
  "generated",
  "reviewed",
  "approved",
  "rejected",
  "needs_update",
] as const;

const VALID_STATUSES = [
  "active",
  "inactive",
  "archived",
] as const;

const VALID_TEST_TYPES = [
  "functional",
  "negative",
  "positive",
  "edge",
  "boundary",
  "regression",
  "security",
  "performance",
  "concurrency",
  "api",
  "integration",
  "e2e",
  "ui",
  "data",
  "other",
] as const;

export type CreateTestCaseInput = Pick<
  TestCase,
  "generation_id" | "sequence_number" | "title"
> &
  Partial<
    Omit<
      TestCase,
      "id" | "generation_id" | "sequence_number" | "title" |
      "created_at" | "updated_at"
    >
  >;

export type UpdateTestCaseInput = Partial<
  Omit<TestCase, "id" | "created_at" | "updated_at">
>;

function isJsonValue(value: unknown): value is Json {
  if (
    value === null ||
    typeof value === "string" ||
    typeof value === "boolean"
  ) {
    return true;
  }

  if (typeof value === "number") {
    return Number.isFinite(value);
  }

  if (Array.isArray(value)) {
    return value.every(isJsonValue);
  }

  if (typeof value === "object") {
    return Object.values(value).every(isJsonValue);
  }

  return false;
}

function validateJson(value: unknown, fieldName: string): Json {
  if (value === undefined) return {};

  if (!isJsonValue(value)) {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      `${fieldName} must contain valid JSON data.`,
    );
  }

  return value;
}

function validateNullableText(
  value: unknown,
  fieldName: string,
): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;

  if (typeof value !== "string") {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      `${fieldName} must be a string or null.`,
    );
  }

  return value.trim();
}

function buildCreatePayload(input: CreateTestCaseInput) {
  return {
    generation_id: requireUuid(input.generation_id, "generation_id"),
    sequence_number: requirePositiveInteger(
      input.sequence_number,
      "sequence_number",
    ),
    title: requireNonEmptyString(input.title, "title"),
    test_case_id: validateNullableText(
      input.test_case_id,
      "test_case_id",
    ) ?? null,
    objective: validateNullableText(
      input.objective,
      "objective",
    ) ?? null,
    test_type:
      input.test_type == null
        ? null
        : validateEnum(input.test_type, "test_type", VALID_TEST_TYPES),
    priority: input.priority
      ? validateEnum(input.priority, "priority", VALID_PRIORITIES)
      : "medium",
    preconditions: validateNullableText(
      input.preconditions,
      "preconditions",
    ) ?? null,
    test_data: validateJson(input.test_data, "test_data"),
    steps: validateJson(input.steps, "steps"),
    expected_result: validateNullableText(
      input.expected_result,
      "expected_result",
    ) ?? null,
    tags: validateJson(input.tags ?? [], "tags"),
    automation: validateJson(input.automation, "automation"),
    provenance: validateJson(input.provenance, "provenance"),
    review_status: input.review_status
      ? validateEnum(
          input.review_status,
          "review_status",
          VALID_REVIEW_STATUSES,
        )
      : "generated",
    status: input.status
      ? validateEnum(input.status, "status", VALID_STATUSES)
      : "active",
  };
}

export async function getTestCasesByGeneration(
  generationId: string,
): Promise<TestCase[]> {
  const supabase = await createClient();
  const id = requireUuid(generationId, "generationId");

  const { data, error } = await supabase
    .from("test_cases")
    .select("*")
    .eq("generation_id", id)
    .order("sequence_number", { ascending: true });

  if (error) throw mapDatabaseError(error);

  return (data ?? []) as TestCase[];
}

export async function getTestCaseById(
  testCaseId: string,
): Promise<TestCase | null> {
  const supabase = await createClient();
  const id = requireUuid(testCaseId, "testCaseId");

  const { data, error } = await supabase
    .from("test_cases")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw mapDatabaseError(error);

  return data as TestCase | null;
}

export async function createTestCase(
  input: CreateTestCaseInput,
): Promise<TestCase> {
  const supabase = await createClient();
  const payload = buildCreatePayload(input);

  const { data, error } = await supabase
    .from("test_cases")
    .insert(payload)
    .select("*")
    .single();

  if (error) throw mapDatabaseError(error);

  return data as TestCase;
}

export async function createTestCases(
  inputs: CreateTestCaseInput[],
): Promise<TestCase[]> {
  if (inputs.length === 0) {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      "At least one test case is required.",
    );
  }

  const supabase = await createClient();
  const payload = inputs.map(buildCreatePayload);

  const { data, error } = await supabase
    .from("test_cases")
    .insert(payload)
    .select("*")
    .order("sequence_number", { ascending: true });

  if (error) throw mapDatabaseError(error);

  return (data ?? []) as TestCase[];
}

export async function updateTestCase(
  testCaseId: string,
  updates: UpdateTestCaseInput,
): Promise<TestCase> {
  const supabase = await createClient();
  const id = requireUuid(testCaseId, "testCaseId");

  if (Object.keys(updates).length === 0) {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      "At least one field is required to update a test case.",
    );
  }

  const allowedFields = new Set([
    "generation_id",
    "sequence_number",
    "test_case_id",
    "title",
    "objective",
    "test_type",
    "priority",
    "preconditions",
    "test_data",
    "steps",
    "expected_result",
    "tags",
    "automation",
    "provenance",
    "review_status",
    "status",
  ]);

  const invalidFields = Object.keys(updates).filter(
    (field) => !allowedFields.has(field),
  );

  if (invalidFields.length > 0) {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      `Fields cannot be updated: ${invalidFields.join(", ")}.`,
    );
  }

  const payload: Record<string, unknown> = {};

  if (updates.generation_id !== undefined) {
    payload.generation_id = requireUuid(
      updates.generation_id,
      "generation_id",
    );
  }

  if (updates.sequence_number !== undefined) {
    payload.sequence_number = requirePositiveInteger(
      updates.sequence_number,
      "sequence_number",
    );
  }

  if (updates.title !== undefined) {
    payload.title = requireNonEmptyString(updates.title, "title");
  }

  for (const field of [
    "test_case_id",
    "objective",
    "preconditions",
    "expected_result",
  ] as const) {
    if (updates[field] !== undefined) {
      payload[field] = validateNullableText(updates[field], field);
    }
  }

  if (updates.test_type !== undefined) {
    payload.test_type =
      updates.test_type === null
        ? null
        : validateEnum(
            updates.test_type,
            "test_type",
            VALID_TEST_TYPES,
          );
  }

  if (updates.priority !== undefined) {
    payload.priority = validateEnum(
      updates.priority,
      "priority",
      VALID_PRIORITIES,
    );
  }

  if (updates.review_status !== undefined) {
    payload.review_status = validateEnum(
      updates.review_status,
      "review_status",
      VALID_REVIEW_STATUSES,
    );
  }

  if (updates.status !== undefined) {
    payload.status = validateEnum(
      updates.status,
      "status",
      VALID_STATUSES,
    );
  }

  for (const field of [
    "test_data",
    "steps",
    "tags",
    "automation",
    "provenance",
  ] as const) {
    if (updates[field] !== undefined) {
      payload[field] = validateJson(updates[field], field);
    }
  }

  const { data, error } = await supabase
    .from("test_cases")
    .update(payload)
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw mapDatabaseError(error);

  return data as TestCase;
}

export async function deleteTestCase(
  testCaseId: string,
): Promise<TestCase> {
  const supabase = await createClient();
  const id = requireUuid(testCaseId, "testCaseId");

  const { data, error } = await supabase
    .from("test_cases")
    .delete()
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw mapDatabaseError(error);

  return data as TestCase;
}