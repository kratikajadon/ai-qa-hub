
import { createClient } from "@/lib/supabase/server";
import { ApiError, mapDatabaseError } from "@/lib/api/errors";
import {
  requireNonEmptyString,
  requireUuid,
  requireJsonObject,
} from "@/lib/api/validation";
import type {
  GenerationReference,
  Json,
} from "@/lib/types/database";

type NullableString = string | null;

export interface CreateGenerationReferenceInput {
  generation_id: string;
  reference_type: string;
  title: string;
  source?: NullableString;
  source_url?: NullableString;
  content?: NullableString;
  file_name?: NullableString;
  storage_path?: NullableString;
  metadata?: Json;
  extracted_information?: Json;
}

export type UpdateGenerationReferenceInput = Partial<
  Pick<
    GenerationReference,
    | "reference_type"
    | "title"
    | "source"
    | "source_url"
    | "content"
    | "file_name"
    | "storage_path"
    | "metadata"
    | "extracted_information"
  >
>;

function validateNullableString(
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

function validateObject(
  value: unknown,
  fieldName: string,
): Json {
  if (value === undefined || value === null) return {};

  return requireJsonObject(value, fieldName) as unknown as Json;
}

export async function getGenerationReferences(
  generationId: string,
): Promise<GenerationReference[]> {
  const supabase = await createClient();
  const id = requireUuid(generationId, "generationId");

  const { data, error } = await supabase
    .from("generation_references")
    .select("*")
    .eq("generation_id", id)
    .order("created_at", { ascending: false });

  if (error) throw mapDatabaseError(error);

  return (data ?? []) as GenerationReference[];
}

export async function getGenerationReferenceById(
  referenceId: string,
): Promise<GenerationReference | null> {
  const supabase = await createClient();
  const id = requireUuid(referenceId, "referenceId");

  const { data, error } = await supabase
    .from("generation_references")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw mapDatabaseError(error);

  return data as GenerationReference | null;
}

export async function createGenerationReference(
  input: CreateGenerationReferenceInput,
): Promise<GenerationReference> {
  const supabase = await createClient();

  const payload = {
    generation_id: requireUuid(input.generation_id, "generation_id"),
    reference_type: requireNonEmptyString(
      input.reference_type,
      "reference_type",
    ),
    title: requireNonEmptyString(input.title, "title"),
    source: validateNullableString(input.source, "source") ?? null,
    source_url:
      validateNullableString(input.source_url, "source_url") ?? null,
    content: validateNullableString(input.content, "content") ?? null,
    file_name:
      validateNullableString(input.file_name, "file_name") ?? null,
    storage_path:
      validateNullableString(input.storage_path, "storage_path") ?? null,
    metadata: validateObject(input.metadata, "metadata"),
    extracted_information: validateObject(
      input.extracted_information,
      "extracted_information",
    ),
  };

  const { data, error } = await supabase
    .from("generation_references")
    .insert(payload)
    .select("*")
    .single();

  if (error) throw mapDatabaseError(error);

  return data as GenerationReference;
}

export async function updateGenerationReference(
  referenceId: string,
  updates: UpdateGenerationReferenceInput,
): Promise<GenerationReference> {
  const supabase = await createClient();
  const id = requireUuid(referenceId, "referenceId");

  if (Object.keys(updates).length === 0) {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      "At least one field is required to update a reference.",
    );
  }

  const payload: Record<string, unknown> = {};

  if (updates.reference_type !== undefined) {
    payload.reference_type = requireNonEmptyString(
      updates.reference_type,
      "reference_type",
    );
  }

  if (updates.title !== undefined) {
    payload.title = requireNonEmptyString(updates.title, "title");
  }

  const nullableFields = [
    "source",
    "source_url",
    "content",
    "file_name",
    "storage_path",
  ] as const;

  for (const field of nullableFields) {
    if (updates[field] !== undefined) {
      payload[field] = validateNullableString(
        updates[field],
        field,
      );
    }
  }

  if (updates.metadata !== undefined) {
    payload.metadata = validateObject(updates.metadata, "metadata");
  }

  if (updates.extracted_information !== undefined) {
    payload.extracted_information = validateObject(
      updates.extracted_information,
      "extracted_information",
    );
  }

  const { data, error } = await supabase
    .from("generation_references")
    .update(payload)
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw mapDatabaseError(error);

  return data as GenerationReference;
}

export async function deleteGenerationReference(
  referenceId: string,
): Promise<GenerationReference> {
  const supabase = await createClient();
  const id = requireUuid(referenceId, "referenceId");

  const { data, error } = await supabase
    .from("generation_references")
    .delete()
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw mapDatabaseError(error);

  return data as GenerationReference;
}