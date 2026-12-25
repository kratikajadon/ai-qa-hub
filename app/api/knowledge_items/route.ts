import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const KNOWLEDGE_STATUSES = [
  "candidate",
  "under_review",
  "approved",
  "rejected",
  "archived",
] as const;

type KnowledgeStatus = (typeof KNOWLEDGE_STATUSES)[number];

function isKnowledgeStatus(value: unknown): value is KnowledgeStatus {
  return (
    typeof value === "string" &&
    KNOWLEDGE_STATUSES.includes(value as KnowledgeStatus)
  );
}

function isValidUuid(value: unknown): boolean {
  if (typeof value !== "string") {
    return false;
  }

  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );
}

function isPlainObject(value: unknown): boolean {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function getErrorDetails(error: unknown) {
  if (typeof error === "object" && error !== null) {
    const typedError = error as {
      message?: string;
      code?: string;
      hint?: string;
      details?: string;
    };

    return {
      message: typedError.message ?? "Unknown database error",
      code: typedError.code ?? null,
      hint: typedError.hint ?? null,
      details: typedError.details ?? null,
    };
  }

  return {
    message: String(error),
    code: null,
    hint: null,
    details: null,
  };
}

function errorResponse(
  message: string,
  status: number,
  error?: unknown
) {
  const details = error ? getErrorDetails(error) : null;

  return NextResponse.json(
    {
      success: false,
      error: message,
      ...(details
        ? {
            details: details.message,
            code: details.code,
            hint: details.hint,
            databaseDetails: details.details,
          }
        : {}),
    },
    { status }
  );
}

/**
 * GET /api/knowledge-items
 *
 * Required:
 *   projectId
 *
 * Optional:
 *   moduleId
 *   featureId
 *   generationId
 *   knowledgeType
 *   status
 *   search
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();

    const { searchParams } = new URL(request.url);

    const projectId = searchParams.get("projectId");
    const moduleId = searchParams.get("moduleId");
    const featureId = searchParams.get("featureId");
    const generationId = searchParams.get("generationId");
    const knowledgeType = searchParams.get("knowledgeType");
    const status = searchParams.get("status");
    const search = searchParams.get("search");

    if (!projectId) {
      return errorResponse("projectId is required", 400);
    }

    if (!isValidUuid(projectId)) {
      return errorResponse("projectId must be a valid UUID", 400);
    }

    if (moduleId && !isValidUuid(moduleId)) {
      return errorResponse("moduleId must be a valid UUID", 400);
    }

    if (featureId && !isValidUuid(featureId)) {
      return errorResponse("featureId must be a valid UUID", 400);
    }

    if (generationId && !isValidUuid(generationId)) {
      return errorResponse("generationId must be a valid UUID", 400);
    }

    if (status && !isKnowledgeStatus(status)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid knowledge status",
          allowedStatuses: KNOWLEDGE_STATUSES,
        },
        { status: 400 }
      );
    }

    let query = supabase
      .from("knowledge_items")
      .select("*", { count: "exact" })
      .eq("project_id", projectId)
      .order("created_at", { ascending: false });

    if (moduleId) {
      query = query.eq("module_id", moduleId);
    }

    if (featureId) {
      query = query.eq("feature_id", featureId);
    }

    if (generationId) {
      query = query.eq("generation_id", generationId);
    }

    if (knowledgeType) {
      query = query.eq("knowledge_type", knowledgeType);
    }

    if (status) {
      query = query.eq("status", status);
    }

    if (search?.trim()) {
      const escapedSearch = search
        .trim()
        .replace(/\\/g, "\\\\")
        .replace(/%/g, "\\%")
        .replace(/_/g, "\\_")
        .replace(/,/g, "\\,");

      query = query.or(
        `title.ilike.%${escapedSearch}%,content.ilike.%${escapedSearch}%`
      );
    }

    const { data, count, error } = await query;

    if (error) {
      return errorResponse("Failed to fetch knowledge items", 500, error);
    }

    return NextResponse.json({
      success: true,
      count: count ?? data?.length ?? 0,
      data: data ?? [],
      filters: {
        projectId,
        moduleId,
        featureId,
        generationId,
        knowledgeType,
        status,
        search,
      },
    });
  } catch (error) {
    console.error("GET /api/knowledge-items:", error);

    return errorResponse("Unexpected error while fetching knowledge items", 500, error);
  }
}

/**
 * POST /api/knowledge-items
 *
 * Creates a new knowledge item in candidate status by default.
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const {
      project_id,
      module_id = null,
      feature_id = null,
      generation_id = null,
      knowledge_type,
      title,
      content,
      source = null,
      source_reference = {},
      confidence = null,
      status = "candidate",
      tags = {},
      relationships = {},
      metadata = {},
    } = body;

    if (!project_id || !knowledge_type || !title || !content) {
      return errorResponse(
        "project_id, knowledge_type, title and content are required",
        400
      );
    }

    if (!isValidUuid(project_id)) {
      return errorResponse("project_id must be a valid UUID", 400);
    }

    if (module_id !== null && !isValidUuid(module_id)) {
      return errorResponse("module_id must be a valid UUID or null", 400);
    }

    if (feature_id !== null && !isValidUuid(feature_id)) {
      return errorResponse("feature_id must be a valid UUID or null", 400);
    }

    if (generation_id !== null && !isValidUuid(generation_id)) {
      return errorResponse(
        "generation_id must be a valid UUID or null",
        400
      );
    }

    if (typeof knowledge_type !== "string" || !knowledge_type.trim()) {
      return errorResponse("knowledge_type must be a non-empty string", 400);
    }

    if (typeof title !== "string" || !title.trim()) {
      return errorResponse("title must be a non-empty string", 400);
    }

    if (typeof content !== "string" || !content.trim()) {
      return errorResponse("content must be a non-empty string", 400);
    }

    if (!isKnowledgeStatus(status)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid knowledge status",
          allowedStatuses: KNOWLEDGE_STATUSES,
        },
        { status: 400 }
      );
    }

    if (
      confidence !== null &&
      (typeof confidence !== "number" ||
        !Number.isFinite(confidence) ||
        confidence < 0 ||
        confidence > 1)
    ) {
      return errorResponse(
        "confidence must be a number between 0 and 1 or null",
        400
      );
    }

    if (!isPlainObject(source_reference)) {
      return errorResponse("source_reference must be a JSON object", 400);
    }

    if (!isPlainObject(tags)) {
      return errorResponse("tags must be a JSON object", 400);
    }

    if (!isPlainObject(relationships)) {
      return errorResponse("relationships must be a JSON object", 400);
    }

    if (!isPlainObject(metadata)) {
      return errorResponse("metadata must be a JSON object", 400);
    }

    const supabase = await createClient();

    const { data, error } = await supabase
      .from("knowledge_items")
      .insert({
        project_id,
        module_id,
        feature_id,
        generation_id,
        knowledge_type: knowledge_type.trim(),
        title: title.trim(),
        content: content.trim(),
        source,
        source_reference,
        confidence,
        status,
        tags,
        relationships,
        metadata,
      })
      .select("*")
      .single();

    if (error) {
      return errorResponse("Failed to create knowledge item", 500, error);
    }

    return NextResponse.json(
      {
        success: true,
        message: "Knowledge item created successfully",
        data,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("POST /api/knowledge-items:", error);

    return errorResponse("Unexpected error while creating knowledge item", 500, error);
  }
}

/**
 * PATCH /api/knowledge-items
 *
 * Body:
 * {
 *   "id": "knowledge-item-uuid",
 *   "title": "...",
 *   "content": "...",
 *   "status": "under_review"
 * }
 */
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();

    const { id, ...updates } = body;

    if (!id) {
      return errorResponse("id is required", 400);
    }

    if (!isValidUuid(id)) {
      return errorResponse("id must be a valid UUID", 400);
    }

    if (Object.keys(updates).length === 0) {
      return errorResponse(
        "At least one field is required to update",
        400
      );
    }

    const allowedFields = [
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
    ];

    const invalidFields = Object.keys(updates).filter(
      (field) => !allowedFields.includes(field)
    );

    if (invalidFields.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error: "One or more fields cannot be updated",
          invalidFields,
          allowedFields,
        },
        { status: 400 }
      );
    }

    if (updates.module_id !== undefined && updates.module_id !== null) {
      if (!isValidUuid(updates.module_id)) {
        return errorResponse(
          "module_id must be a valid UUID or null",
          400
        );
      }
    }

    if (updates.feature_id !== undefined && updates.feature_id !== null) {
      if (!isValidUuid(updates.feature_id)) {
        return errorResponse(
          "feature_id must be a valid UUID or null",
          400
        );
      }
    }

    if (
      updates.generation_id !== undefined &&
      updates.generation_id !== null
    ) {
      if (!isValidUuid(updates.generation_id)) {
        return errorResponse(
          "generation_id must be a valid UUID or null",
          400
        );
      }
    }

    if (updates.status !== undefined && !isKnowledgeStatus(updates.status)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid knowledge status",
          allowedStatuses: KNOWLEDGE_STATUSES,
        },
        { status: 400 }
      );
    }

    if (
      updates.confidence !== undefined &&
      updates.confidence !== null &&
      (typeof updates.confidence !== "number" ||
        !Number.isFinite(updates.confidence) ||
        updates.confidence < 0 ||
        updates.confidence > 1)
    ) {
      return errorResponse(
        "confidence must be a number between 0 and 1 or null",
        400
      );
    }

    if (updates.title !== undefined) {
      if (
        typeof updates.title !== "string" ||
        !updates.title.trim()
      ) {
        return errorResponse("title must be a non-empty string", 400);
      }

      updates.title = updates.title.trim();
    }

    if (updates.content !== undefined) {
      if (
        typeof updates.content !== "string" ||
        !updates.content.trim()
      ) {
        return errorResponse("content must be a non-empty string", 400);
      }

      updates.content = updates.content.trim();
    }

    const supabase = await createClient();

    const { data, error } = await supabase
      .from("knowledge_items")
      .update(updates)
      .eq("id", id)
      .select("*")
      .single();

    if (error) {
      return errorResponse("Failed to update knowledge item", 500, error);
    }

    return NextResponse.json({
      success: true,
      message: "Knowledge item updated successfully",
      data,
    });
  } catch (error) {
    console.error("PATCH /api/knowledge-items:", error);

    return errorResponse("Unexpected error while updating knowledge item", 500, error);
  }
}