
import { createClient } from "@/lib/supabase/server";
import { mapDatabaseError } from "@/lib/api/errors";
import {
  ApiError,
} from "@/lib/api/errors";
import {
  requireNonEmptyString,
  requireUuid,
  validateEnum,
} from "@/lib/api/validation";
import type { TestSuiteGeneration } from "@/lib/types/database";

const VALID_GENERATION_STATUSES = [
  "draft",
  "queued",
  "processing",
  "completed",
  "failed",
  "cancelled",
] as const;

export type CreateGenerationInput = Pick<
  TestSuiteGeneration,
  "feature_id" | "name"
> &
  Partial<
    Omit<
      TestSuiteGeneration,
      "id" | "feature_id" | "name" | "created_at" | "updated_at"
    >
  >;

export type UpdateGenerationInput = Partial<
  Omit<TestSuiteGeneration, "id" | "created_at" | "updated_at">
>;

export interface GetGenerationsFilters {
  featureId?: string;
  status?: string;
}

export async function getGenerations(
  filters: GetGenerationsFilters = {},
): Promise<TestSuiteGeneration[]> {
  const supabase = await createClient();

  let query = supabase
    .from("test_suite_generations")
    .select("*")
    .order("created_at", { ascending: false });

  if (filters.featureId) {
    query = query.eq(
      "feature_id",
      requireUuid(filters.featureId, "featureId"),
    );
  }

  if (filters.status) {
    const status = validateEnum(
      filters.status,
      "status",
      VALID_GENERATION_STATUSES,
    );

    query = query.eq("status", status);
  }

  const { data, error } = await query;

  if (error) {
    throw mapDatabaseError(error);
  }

  return (data ?? []) as TestSuiteGeneration[];
}

export async function getGenerationById(
  generationId: string,
): Promise<TestSuiteGeneration | null> {
  const supabase = await createClient();

  const id = requireUuid(generationId, "generationId");

  const { data, error } = await supabase
    .from("test_suite_generations")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw mapDatabaseError(error);
  }

  return data as TestSuiteGeneration | null;
}

export async function createGeneration(
  input: CreateGenerationInput,
): Promise<TestSuiteGeneration> {
  const supabase = await createClient();

  const featureId = requireUuid(input.feature_id, "feature_id");
  const name = requireNonEmptyString(input.name, "name");

  const status = input.status
    ? validateEnum(
        input.status,
        "status",
        VALID_GENERATION_STATUSES,
      )
    : "draft";

  const payload = {
    ...input,
    feature_id: featureId,
    name,
    status,
  };

  const { data, error } = await supabase
    .from("test_suite_generations")
    .insert(payload)
    .select("*")
    .single();

  if (error) {
    throw mapDatabaseError(error);
  }

  return data as TestSuiteGeneration;
}

export async function updateGeneration(
  generationId: string,
  updates: UpdateGenerationInput,
): Promise<TestSuiteGeneration> {
  const supabase = await createClient();

  const id = requireUuid(generationId, "generationId");

  if (Object.keys(updates).length === 0) {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      "At least one field is required to update a generation.",
    );
  }

  const payload: UpdateGenerationInput = { ...updates };

  if (updates.feature_id !== undefined) {
    payload.feature_id = requireUuid(
      updates.feature_id,
      "feature_id",
    );
  }

  if (updates.ai_configuration_id) {
    payload.ai_configuration_id = requireUuid(
      updates.ai_configuration_id,
      "ai_configuration_id",
    );
  }

  if (updates.name !== undefined) {
    payload.name = requireNonEmptyString(updates.name, "name");
  }

  if (updates.status !== undefined) {
    payload.status = validateEnum(
      updates.status,
      "status",
      VALID_GENERATION_STATUSES,
    );
  }

  const { data, error } = await supabase
    .from("test_suite_generations")
    .update(payload)
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    throw mapDatabaseError(error);
  }

  return data as TestSuiteGeneration;
}

export async function deleteGeneration(
  generationId: string,
): Promise<TestSuiteGeneration> {
  const supabase = await createClient();

  const id = requireUuid(generationId, "generationId");

  const { data, error } = await supabase
    .from("test_suite_generations")
    .delete()
    .eq("id", id)
    .select("*")
    .single();

  if (error) {
    throw mapDatabaseError(error);
  }

  return data as TestSuiteGeneration;
}