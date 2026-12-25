import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const VALID_GENERATION_STATUSES = [
  "draft",
  "queued",
  "processing",
  "completed",
  "failed",
  "cancelled",
] as const;

type GenerationStatus = (typeof VALID_GENERATION_STATUSES)[number];

type DatabaseError = {
  message?: string;
  code?: string;
  details?: string | null;
  hint?: string | null;
};

function isValidUuid(value: unknown): value is string {
  if (typeof value !== "string") {
    return false;
  }

  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );
}

function getErrorDetails(error: unknown): Required<DatabaseError> {
  if (error && typeof error === "object") {
    const databaseError = error as DatabaseError;

    return {
      message: databaseError.message ?? "Unknown database error",
      code: databaseError.code ?? "",
      details: databaseError.details ?? "",
      hint: databaseError.hint ?? "",
    };
  }

  return {
    message: String(error),
    code: "",
    details: "",
    hint: "",
  };
}

function createDatabaseErrorResponse(error: unknown, operation: string) {
  const details = getErrorDetails(error);

  switch (details.code) {
    case "42501":
      return NextResponse.json(
        {
          success: false,
          error: "Database access denied",
          message: `You do not have permission to ${operation}. Check the Supabase RLS policies.`,
          code: details.code,
        },
        { status: 403 }
      );

    case "23503":
      return NextResponse.json(
        {
          success: false,
          error: "Related record not found",
          message:
            "The supplied feature_id or ai_configuration_id does not refer to an existing record.",
          code: details.code,
          databaseDetails: details.details || null,
        },
        { status: 404 }
      );

    case "23514":
      return NextResponse.json(
        {
          success: false,
          error: "Invalid generation data",
          message:
            "One or more values do not satisfy the database validation rules. Check the generation status and other field values.",
          code: details.code,
          databaseDetails: details.details || null,
          hint: details.hint || null,
        },
        { status: 422 }
      );

    case "23505":
      return NextResponse.json(
        {
          success: false,
          error: "Duplicate generation",
          message:
            "A generation with the supplied unique information already exists.",
          code: details.code,
          databaseDetails: details.details || null,
        },
        { status: 409 }
      );

    case "22P02":
      return NextResponse.json(
        {
          success: false,
          error: "Invalid value format",
          message:
            "One or more supplied values have an invalid format. Check all IDs and structured fields.",
          code: details.code,
          databaseDetails: details.details || null,
        },
        { status: 400 }
      );

    default:
      console.error("Generation database error:", details);

      return NextResponse.json(
        {
          success: false,
          error: "Generation operation failed",
          message:
            "An unexpected database error occurred while processing the generation request.",
          code: details.code || null,
          databaseDetails: details.details || null,
          hint: details.hint || null,
        },
        { status: 500 }
      );
  }
}

/**
 * GET /api/generations
 *
 * Optional query parameters:
 * - featureId
 * - status
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();
    const { searchParams } = new URL(request.url);

    const featureId = searchParams.get("featureId");
    const status = searchParams.get("status");

    if (featureId && !isValidUuid(featureId)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid featureId",
          message: "featureId must be a valid UUID.",
          field: "featureId",
        },
        { status: 400 }
      );
    }

    if (
      status &&
      !VALID_GENERATION_STATUSES.includes(status as GenerationStatus)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid generation status",
          message: `status must be one of: ${VALID_GENERATION_STATUSES.join(
            ", "
          )}.`,
          field: "status",
          received: status,
          allowedValues: VALID_GENERATION_STATUSES,
        },
        { status: 400 }
      );
    }

    let query = supabase
      .from("test_suite_generations")
      .select("*")
      .order("created_at", { ascending: false });

    if (featureId) {
      query = query.eq("feature_id", featureId);
    }

    if (status) {
      query = query.eq("status", status);
    }

    const { data, error } = await query;

    if (error) {
      return createDatabaseErrorResponse(error, "fetch generations");
    }

    return NextResponse.json({
      success: true,
      count: data?.length ?? 0,
      data: data ?? [],
    });
  } catch (error) {
    return createDatabaseErrorResponse(error, "fetch generations");
  }
}

/**
 * POST /api/generations
 *
 * Creates a new test-suite generation record.
 */
export async function POST(request: NextRequest) {
  try {
    let body: Record<string, unknown>;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid JSON body",
          message:
            "The request body must contain valid JSON with Content-Type: application/json.",
        },
        { status: 400 }
      );
    }

    const featureId = body.feature_id;
    const aiConfigurationId = body.ai_configuration_id ?? null;
    const name = body.name;
    const featureContext = body.feature_context ?? null;
    const transcript = body.transcript ?? null;
    const contextSnapshot = body.context_snapshot ?? {};
    const knowledgeSnapshot = body.knowledge_snapshot ?? {};
    const aiPlan = body.ai_plan ?? {};
    const findings = body.findings ?? {};
    const reviewSummary = body.review_summary ?? {};
    const modelUsage = body.model_usage ?? {};
    const generationMetadata = body.generation_metadata ?? {};
    const status = body.status ?? "draft";

    if (!featureId) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required field",
          message: "feature_id is required.",
          field: "feature_id",
        },
        { status: 400 }
      );
    }

    if (!isValidUuid(featureId)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid feature_id",
          message: "feature_id must be a valid UUID.",
          field: "feature_id",
          received: featureId,
        },
        { status: 400 }
      );
    }

    if (
      aiConfigurationId !== null &&
      !isValidUuid(aiConfigurationId)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid ai_configuration_id",
          message:
            "ai_configuration_id must be a valid UUID or null.",
          field: "ai_configuration_id",
          received: aiConfigurationId,
        },
        { status: 400 }
      );
    }

    if (typeof name !== "string" || !name.trim()) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid generation name",
          message: "name is required and must not be empty.",
          field: "name",
        },
        { status: 400 }
      );
    }

    if (
      typeof status !== "string" ||
      !VALID_GENERATION_STATUSES.includes(status as GenerationStatus)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid generation status",
          message: `status must be one of: ${VALID_GENERATION_STATUSES.join(
            ", "
          )}.`,
          field: "status",
          received: status,
          allowedValues: VALID_GENERATION_STATUSES,
        },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    const generationPayload = {
      feature_id: featureId,
      ai_configuration_id: aiConfigurationId,
      name: name.trim(),
      feature_context: featureContext,
      transcript,
      context_snapshot: contextSnapshot,
      knowledge_snapshot: knowledgeSnapshot,
      ai_plan: aiPlan,
      findings,
      review_summary: reviewSummary,
      model_usage: modelUsage,
      generation_metadata: generationMetadata,
      status,
    };

    const { data, error } = await supabase
      .from("test_suite_generations")
      .insert(generationPayload)
      .select()
      .single();

    if (error) {
      return createDatabaseErrorResponse(error, "create generation");
    }

    return NextResponse.json(
      {
        success: true,
        message: "Generation created successfully.",
        data,
      },
      { status: 201 }
    );
  } catch (error) {
    return createDatabaseErrorResponse(error, "create generation");
  }
}

/**
 * PATCH /api/generations
 *
 * Example body:
 * {
 *   "id": "generation-id",
 *   "status": "processing"
 * }
 */
export async function PATCH(request: NextRequest) {
  try {
    let body: Record<string, unknown>;

    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid JSON body",
          message:
            "The request body must contain valid JSON with Content-Type: application/json.",
        },
        { status: 400 }
      );
    }

    const { id, ...updates } = body;

    if (typeof id !== "string" || !isValidUuid(id)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid generation ID",
          message: "id is required and must be a valid UUID.",
          field: "id",
        },
        { status: 400 }
      );
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "No update fields provided",
          message:
            "Provide at least one field to update, such as status or review_summary.",
        },
        { status: 400 }
      );
    }

    if (updates.status !== undefined) {
      if (
        typeof updates.status !== "string" ||
        !VALID_GENERATION_STATUSES.includes(
          updates.status as GenerationStatus
        )
      ) {
        return NextResponse.json(
          {
            success: false,
            error: "Invalid generation status",
            message: `status must be one of: ${VALID_GENERATION_STATUSES.join(
              ", "
            )}.`,
            field: "status",
            received: updates.status,
            allowedValues: VALID_GENERATION_STATUSES,
          },
          { status: 400 }
        );
      }
    }

    const supabase = await createClient();

    const { data, error } = await supabase
      .from("test_suite_generations")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return createDatabaseErrorResponse(error, "update generation");
    }

    return NextResponse.json({
      success: true,
      message: "Generation updated successfully.",
      data,
    });
  } catch (error) {
    return createDatabaseErrorResponse(error, "update generation");
  }
}