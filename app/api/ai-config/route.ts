import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const VALID_STATUSES = ["active", "inactive", "archived"] as const;

const VALID_GENERATION_STRATEGIES = [
  "generate_then_review",
  "generate_only",
  "review_only",
] as const;

const ALLOWED_PATCH_FIELDS = [
  "project_id",
  "name",
  "description",
  "provider",
  "model",
  "generator_provider",
  "generator_model",
  "reviewer_provider",
  "reviewer_model",
  "selected_agents",
  "generation_strategy",
  "configuration",
  "orchestration_config",
  "status",
] as const;

type JsonObject = Record<string, unknown>;

type SupabaseError = {
  code?: string;
  message?: string;
  details?: string;
  hint?: string;
};

function isValidUUID(value: unknown): value is string {
  if (typeof value !== "string") {
    return false;
  }

  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );
}

function isValidObject(value: unknown): value is JsonObject {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
  );
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((item) => typeof item === "string")
  );
}

function isValidStatus(
  value: unknown
): value is (typeof VALID_STATUSES)[number] {
  return (
    typeof value === "string" &&
    VALID_STATUSES.includes(value as (typeof VALID_STATUSES)[number])
  );
}

function isValidGenerationStrategy(
  value: unknown
): value is (typeof VALID_GENERATION_STRATEGIES)[number] {
  return (
    typeof value === "string" &&
    VALID_GENERATION_STRATEGIES.includes(
      value as (typeof VALID_GENERATION_STRATEGIES)[number]
    )
  );
}

function getErrorDetails(error: unknown): SupabaseError {
  if (typeof error === "object" && error !== null) {
    const candidate = error as Record<string, unknown>;

    return {
      code:
        typeof candidate.code === "string"
          ? candidate.code
          : undefined,
      message:
        typeof candidate.message === "string"
          ? candidate.message
          : undefined,
      details:
        typeof candidate.details === "string"
          ? candidate.details
          : undefined,
      hint:
        typeof candidate.hint === "string"
          ? candidate.hint
          : undefined,
    };
  }

  if (error instanceof Error) {
    return {
      message: error.message,
    };
  }

  return {};
}

function databaseErrorResponse(
  error: unknown,
  operation: string
) {
  const details = getErrorDetails(error);

  console.error(`${operation}:`, error);

  switch (details.code) {
    case "42501":
      return NextResponse.json(
        {
          success: false,
          error: "Database access denied",
          code: "DATABASE_ACCESS_DENIED",
        },
        { status: 403 }
      );

    case "23503":
      return NextResponse.json(
        {
          success: false,
          error: "Related record not found",
          code: "RELATED_RECORD_NOT_FOUND",
        },
        { status: 404 }
      );

    case "23505":
      return NextResponse.json(
        {
          success: false,
          error: "AI configuration already exists",
          code: "DUPLICATE_AI_CONFIGURATION",
        },
        { status: 409 }
      );

    case "23514":
      return NextResponse.json(
        {
          success: false,
          error: "Invalid AI configuration data",
          code: "INVALID_AI_CONFIGURATION",
        },
        { status: 422 }
      );

    case "22P02":
      return NextResponse.json(
        {
          success: false,
          error: "Invalid value format",
          code: "INVALID_VALUE_FORMAT",
        },
        { status: 400 }
      );

    default:
      return NextResponse.json(
        {
          success: false,
          error:
            details.message ||
            `Failed to ${operation.toLowerCase()}`,
          code: "DATABASE_ERROR",
        },
        { status: 500 }
      );
  }
}

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();

    const { searchParams } = new URL(request.url);
    const projectId = searchParams.get("projectId");
    const status = searchParams.get("status");

    if (projectId && !isValidUUID(projectId)) {
      return NextResponse.json(
        {
          success: false,
          error: "projectId must be a valid UUID",
          code: "INVALID_PROJECT_ID",
        },
        { status: 400 }
      );
    }

    if (status && !isValidStatus(status)) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid status. Allowed values: ${VALID_STATUSES.join(", ")}`,
          code: "INVALID_STATUS",
        },
        { status: 400 }
      );
    }

    let query = supabase
      .from("ai_configuration")
      .select("*")
      .order("created_at", { ascending: false });

    if (projectId) {
      query = query.eq("project_id", projectId);
    }

    if (status) {
      query = query.eq("status", status);
    }

    const { data, error } = await query;

    if (error) {
      return databaseErrorResponse(
        error,
        "GET /api/ai-config"
      );
    }

    return NextResponse.json({
      success: true,
      count: data?.length ?? 0,
      data: data ?? [],
    });
  } catch (error) {
    return databaseErrorResponse(
      error,
      "GET /api/ai-config"
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    let body: Record<string, unknown>;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          error: "Request body must contain valid JSON",
          code: "INVALID_JSON",
        },
        { status: 400 }
      );
    }

    const {
      project_id,
      name,
      description = null,
      provider = null,
      model = null,
      generator_provider = null,
      generator_model = null,
      reviewer_provider = null,
      reviewer_model = null,
      selected_agents = [],
      generation_strategy = "generate_then_review",
      configuration = {},
      orchestration_config = {},
      status = "active",
    } = body;

    if (!project_id) {
      return NextResponse.json(
        {
          success: false,
          error: "project_id is required",
          code: "PROJECT_ID_REQUIRED",
        },
        { status: 400 }
      );
    }

    if (!isValidUUID(project_id)) {
      return NextResponse.json(
        {
          success: false,
          error: "project_id must be a valid UUID",
          code: "INVALID_PROJECT_ID",
        },
        { status: 400 }
      );
    }

    if (
      typeof name !== "string" ||
      name.trim().length === 0
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "name is required and must be a non-empty string",
          code: "NAME_REQUIRED",
        },
        { status: 400 }
      );
    }

    if (name.trim().length > 200) {
      return NextResponse.json(
        {
          success: false,
          error: "name must not exceed 200 characters",
          code: "NAME_TOO_LONG",
        },
        { status: 400 }
      );
    }

    if (
      description !== null &&
      typeof description !== "string"
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "description must be a string or null",
          code: "INVALID_DESCRIPTION",
        },
        { status: 400 }
      );
    }

    if (!isStringArray(selected_agents)) {
      return NextResponse.json(
        {
          success: false,
          error: "selected_agents must be an array of strings",
          code: "INVALID_SELECTED_AGENTS",
        },
        { status: 400 }
      );
    }

    if (!isValidGenerationStrategy(generation_strategy)) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid generation_strategy. Allowed values: ${VALID_GENERATION_STRATEGIES.join(", ")}`,
          code: "INVALID_GENERATION_STRATEGY",
        },
        { status: 400 }
      );
    }

    if (!isValidStatus(status)) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid status. Allowed values: ${VALID_STATUSES.join(", ")}`,
          code: "INVALID_STATUS",
        },
        { status: 400 }
      );
    }

    if (!isValidObject(configuration)) {
      return NextResponse.json(
        {
          success: false,
          error: "configuration must be a JSON object",
          code: "INVALID_CONFIGURATION",
        },
        { status: 400 }
      );
    }

    if (!isValidObject(orchestration_config)) {
      return NextResponse.json(
        {
          success: false,
          error: "orchestration_config must be a JSON object",
          code: "INVALID_ORCHESTRATION_CONFIG",
        },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    const { data, error } = await supabase
      .from("ai_configuration")
      .insert({
        project_id,
        name: name.trim(),
        description,
        provider,
        model,
        generator_provider,
        generator_model,
        reviewer_provider,
        reviewer_model,
        selected_agents,
        generation_strategy,
        configuration,
        orchestration_config,
        status,
      })
      .select()
      .single();

    if (error) {
      return databaseErrorResponse(
        error,
        "POST /api/ai-config"
      );
    }

    return NextResponse.json(
      {
        success: true,
        data,
      },
      { status: 201 }
    );
  } catch (error) {
    return databaseErrorResponse(
      error,
      "POST /api/ai-config"
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    let body: Record<string, unknown>;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          error: "Request body must contain valid JSON",
          code: "INVALID_JSON",
        },
        { status: 400 }
      );
    }

    const { id, ...updates } = body;

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: "id is required",
          code: "ID_REQUIRED",
        },
        { status: 400 }
      );
    }

    if (!isValidUUID(id)) {
      return NextResponse.json(
        {
          success: false,
          error: "id must be a valid UUID",
          code: "INVALID_ID",
        },
        { status: 400 }
      );
    }

    const updateKeys = Object.keys(updates);

    if (updateKeys.length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "At least one field is required for update",
          code: "NO_UPDATE_FIELDS",
        },
        { status: 400 }
      );
    }

    const invalidFields = updateKeys.filter(
      (field) =>
        !ALLOWED_PATCH_FIELDS.includes(
          field as (typeof ALLOWED_PATCH_FIELDS)[number]
        )
    );

    if (invalidFields.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error: `Unsupported update fields: ${invalidFields.join(", ")}`,
          code: "INVALID_UPDATE_FIELDS",
        },
        { status: 400 }
      );
    }

    if (
      "project_id" in updates &&
      !isValidUUID(updates.project_id)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "project_id must be a valid UUID",
          code: "INVALID_PROJECT_ID",
        },
        { status: 400 }
      );
    }

    if (
      "name" in updates &&
      (
        typeof updates.name !== "string" ||
        updates.name.trim().length === 0
      )
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "name must be a non-empty string",
          code: "INVALID_NAME",
        },
        { status: 400 }
      );
    }

    if (
      "name" in updates &&
      typeof updates.name === "string" &&
      updates.name.trim().length > 200
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "name must not exceed 200 characters",
          code: "NAME_TOO_LONG",
        },
        { status: 400 }
      );
    }

    if (
      "description" in updates &&
      updates.description !== null &&
      typeof updates.description !== "string"
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "description must be a string or null",
          code: "INVALID_DESCRIPTION",
        },
        { status: 400 }
      );
    }

    if (
      "selected_agents" in updates &&
      !isStringArray(updates.selected_agents)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "selected_agents must be an array of strings",
          code: "INVALID_SELECTED_AGENTS",
        },
        { status: 400 }
      );
    }

    if (
      "generation_strategy" in updates &&
      !isValidGenerationStrategy(updates.generation_strategy)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid generation_strategy. Allowed values: ${VALID_GENERATION_STRATEGIES.join(", ")}`,
          code: "INVALID_GENERATION_STRATEGY",
        },
        { status: 400 }
      );
    }

    if (
      "status" in updates &&
      !isValidStatus(updates.status)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid status. Allowed values: ${VALID_STATUSES.join(", ")}`,
          code: "INVALID_STATUS",
        },
        { status: 400 }
      );
    }

    if (
      "configuration" in updates &&
      !isValidObject(updates.configuration)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "configuration must be a JSON object",
          code: "INVALID_CONFIGURATION",
        },
        { status: 400 }
      );
    }

    if (
      "orchestration_config" in updates &&
      !isValidObject(updates.orchestration_config)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "orchestration_config must be a JSON object",
          code: "INVALID_ORCHESTRATION_CONFIG",
        },
        { status: 400 }
      );
    }

    if (
      "generator_provider" in updates &&
      updates.generator_provider !== null &&
      typeof updates.generator_provider !== "string"
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "generator_provider must be a string or null",
          code: "INVALID_GENERATOR_PROVIDER",
        },
        { status: 400 }
      );
    }

    if (
      "generator_model" in updates &&
      updates.generator_model !== null &&
      typeof updates.generator_model !== "string"
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "generator_model must be a string or null",
          code: "INVALID_GENERATOR_MODEL",
        },
        { status: 400 }
      );
    }

    if (
      "reviewer_provider" in updates &&
      updates.reviewer_provider !== null &&
      typeof updates.reviewer_provider !== "string"
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "reviewer_provider must be a string or null",
          code: "INVALID_REVIEWER_PROVIDER",
        },
        { status: 400 }
      );
    }

    if (
      "reviewer_model" in updates &&
      updates.reviewer_model !== null &&
      typeof updates.reviewer_model !== "string"
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "reviewer_model must be a string or null",
          code: "INVALID_REVIEWER_MODEL",
        },
        { status: 400 }
      );
    }

    const normalizedUpdates = {
      ...updates,
      ...(typeof updates.name === "string"
        ? { name: updates.name.trim() }
        : {}),
    };

    const supabase = await createClient();

    const { data, error } = await supabase
      .from("ai_configuration")
      .update(normalizedUpdates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return databaseErrorResponse(
        error,
        "PATCH /api/ai-config"
      );
    }

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (error) {
    return databaseErrorResponse(
      error,
      "PATCH /api/ai-config"
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: "id is required",
          code: "ID_REQUIRED",
        },
        { status: 400 }
      );
    }

    if (!isValidUUID(id)) {
      return NextResponse.json(
        {
          success: false,
          error: "id must be a valid UUID",
          code: "INVALID_ID",
        },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    const { data, error } = await supabase
      .from("ai_configuration")
      .delete()
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return databaseErrorResponse(
        error,
        "DELETE /api/ai-config"
      );
    }

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (error) {
    return databaseErrorResponse(
      error,
      "DELETE /api/ai-config"
    );
  }
}