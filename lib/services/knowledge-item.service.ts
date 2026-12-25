
import { createClient } from "@/lib/supabase/server";
import { ApiError, mapDatabaseError } from "@/lib/api/errors";
import {
  requireNonEmptyString,
  requireUuid,
  validateEnum,
} from "@/lib/api/validation";
import type { Json, KnowledgeItem } from "@/lib/types/database";

const VALID_KNOWLEDGE_STATUSES = [
  "candidate",
  "under_review",
  "approved",
  "rejected",
  "archived",
] as const;

export interface KnowledgeItemFilters {
  projectId: string;
  moduleId?: string;
  featureId?: string;
  generationId?: string;
  knowledgeType?: string;
  status?: string;
  search?: string;
}

export type CreateKnowledgeItemInput = Pick<
  KnowledgeItem,
  "project_id" | "knowledge_type" | "title" | "content"
> &
  Partial<
    Omit<
      KnowledgeItem,
      | "id"
      | "project_id"
      | "knowledge_type"
      | "title"
      | "content"
      | "created_at"
      | "updated_at"
    >
  >;

export type UpdateKnowledgeItemInput = Partial<
  Omit<KnowledgeItem, "id" | "created_at" | "updated_at">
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

function validateConfidence(value: unknown): number | null | undefined {
  if (value === undefined || value === null) return value;

  if (
    typeof value !== "number" ||
    !Number.isFinite(value) ||
    value < 0 ||
    value > 1
  ) {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      "confidence must be a number between 0 and 1.",
    );
  }

  return value;
}

function validateNullableUuid(
  value: unknown,
  fieldName: string,
): string | null | undefined {
  if (value === undefined) return undefined;
  if (value === null) return null;

  return requireUuid(value, fieldName);
}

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

export async function getKnowledgeItems(
  filters: KnowledgeItemFilters,
): Promise<KnowledgeItem[]> {
  const supabase = await createClient();

  const projectId = requireUuid(filters.projectId, "projectId");

  let query = supabase
    .from("knowledge_items")
    .select("*")
    .eq("project_id", projectId)
    .order("updated_at", { ascending: false });

  if (filters.moduleId) {
    query = query.eq(
      "module_id",
      requireUuid(filters.moduleId, "moduleId"),
    );
  }

  if (filters.featureId) {
    query = query.eq(
      "feature_id",
      requireUuid(filters.featureId, "featureId"),
    );
  }

  if (filters.generationId) {
    query = query.eq(
      "generation_id",
      requireUuid(filters.generationId, "generationId"),
    );
  }

  if (filters.knowledgeType) {
    query = query.eq(
      "knowledge_type",
      requireNonEmptyString(filters.knowledgeType, "knowledgeType"),
    );
  }

  if (filters.status) {
    query = query.eq(
      "status",
      validateEnum(
        filters.status,
        "status",
        VALID_KNOWLEDGE_STATUSES,
      ),
    );
  }

  if (filters.search?.trim()) {
    const safeSearch = filters.search
      .trim()
      .replace(/[,%()_*\\]/g, " ")
      .trim();

    if (safeSearch) {
      query = query.or(
        `title.ilike.%${safeSearch}%,content.ilike.%${safeSearch}%`,
      );
    }
  }

  const { data, error } = await query;

  if (error) throw mapDatabaseError(error);

  return (data ?? []) as KnowledgeItem[];
}

export async function getKnowledgeItemById(
  knowledgeItemId: string,
): Promise<KnowledgeItem | null> {
  const supabase = await createClient();
  const id = requireUuid(knowledgeItemId, "knowledgeItemId");

  const { data, error } = await supabase
    .from("knowledge_items")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (error) throw mapDatabaseError(error);

  return data as KnowledgeItem | null;
}

export async function createKnowledgeItem(
  input: CreateKnowledgeItemInput,
): Promise<KnowledgeItem> {
  const supabase = await createClient();

  const status = input.status
    ? validateEnum(
        input.status,
        "status",
        VALID_KNOWLEDGE_STATUSES,
      )
    : "candidate";

  const payload = {
    project_id: requireUuid(input.project_id, "project_id"),
    module_id: validateNullableUuid(input.module_id, "module_id") ?? null,
    feature_id: validateNullableUuid(input.feature_id, "feature_id") ?? null,
    generation_id: validateNullableUuid(
      input.generation_id,
      "generation_id",
    ) ?? null,
    knowledge_type: requireNonEmptyString(
      input.knowledge_type,
      "knowledge_type",
    ),
    title: requireNonEmptyString(input.title, "title"),
    content: requireNonEmptyString(input.content, "content"),
    source: validateNullableString(input.source, "source") ?? null,
    source_reference: validateJson(
      input.source_reference,
      "source_reference",
    ),
    confidence: validateConfidence(input.confidence) ?? null,
    status,
    tags: validateJson(input.tags ?? [], "tags"),
    relationships: validateJson(
      input.relationships,
      "relationships",
    ),
    metadata: validateJson(input.metadata, "metadata"),
    approved_by: validateNullableUuid(
      input.approved_by,
      "approved_by",
    ) ?? null,
    approved_at: validateNullableString(
      input.approved_at,
      "approved_at",
    ) ?? null,
  };

  const { data, error } = await supabase
    .from("knowledge_items")
    .insert(payload)
    .select("*")
    .single();

  if (error) throw mapDatabaseError(error);

  return data as KnowledgeItem;
}

export async function updateKnowledgeItem(
  knowledgeItemId: string,
  updates: UpdateKnowledgeItemInput,
): Promise<KnowledgeItem> {
  const supabase = await createClient();
  const id = requireUuid(knowledgeItemId, "knowledgeItemId");

  if (Object.keys(updates).length === 0) {
    throw new ApiError(
      400,
      "VALIDATION_ERROR",
      "At least one field is required to update a knowledge item.",
    );
  }

  const allowedFields = new Set([
    "project_id",
    "module_id",
    "feature_id",
    "generation_id",
    "knowledge_type",
    "title",
    "content",
    "source",
    "source_reference",
    "confidence",
    "status",
    "tags",
    "relationships",
    "metadata",
    "approved_by",
    "approved_at",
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

  for (const field of [
    "project_id",
    "module_id",
    "feature_id",
    "generation_id",
    "approved_by",
  ] as const) {
    if (updates[field] !== undefined) {
      payload[field] = validateNullableUuid(updates[field], field);
    }
  }

  for (const field of [
    "knowledge_type",
    "title",
    "content",
  ] as const) {
    if (updates[field] !== undefined) {
      payload[field] = requireNonEmptyString(updates[field], field);
    }
  }

  if (updates.source !== undefined) {
    payload.source = validateNullableString(updates.source, "source");
  }

  if (updates.approved_at !== undefined) {
    payload.approved_at = validateNullableString(
      updates.approved_at,
      "approved_at",
    );
  }

  if (updates.confidence !== undefined) {
    payload.confidence = validateConfidence(updates.confidence);
  }

  if (updates.status !== undefined) {
    payload.status = validateEnum(
      updates.status,
      "status",
      VALID_KNOWLEDGE_STATUSES,
    );

    if (updates.status === "approved" && updates.approved_at === undefined) {
      payload.approved_at = new Date().toISOString();
    }
  }

  for (const field of [
    "source_reference",
    "tags",
    "relationships",
    "metadata",
  ] as const) {
    if (updates[field] !== undefined) {
      payload[field] = validateJson(updates[field], field);
    }
  }

  const { data, error } = await supabase
    .from("knowledge_items")
    .update(payload)
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw mapDatabaseError(error);

  return data as KnowledgeItem;
}

export async function setKnowledgeItemStatus(
  knowledgeItemId: string,
  status: (typeof VALID_KNOWLEDGE_STATUSES)[number],
  approvedBy?: string,
): Promise<KnowledgeItem> {
  const validStatus = validateEnum(
    status,
    "status",
    VALID_KNOWLEDGE_STATUSES,
  );

  const updates: UpdateKnowledgeItemInput = {
    status: validStatus,
  };

  if (validStatus === "approved") {
    updates.approved_at = new Date().toISOString();

    if (approvedBy !== undefined) {
      updates.approved_by = requireUuid(approvedBy, "approvedBy");
    }
  }

  return updateKnowledgeItem(knowledgeItemId, updates);
}

export async function deleteKnowledgeItem(
  knowledgeItemId: string,
): Promise<KnowledgeItem> {
  const supabase = await createClient();
  const id = requireUuid(knowledgeItemId, "knowledgeItemId");

  const { data, error } = await supabase
    .from("knowledge_items")
    .delete()
    .eq("id", id)
    .select("*")
    .single();

  if (error) throw mapDatabaseError(error);

  return data as KnowledgeItem;
}