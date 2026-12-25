import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

type DatabaseError = {
  message?: string;
  code?: string;
  details?: string | null;
  hint?: string | null;
};

function isValidUuid(value: unknown): value is string {
  return (
    typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      value
    )
  );
}

function isJsonObject(value: unknown): value is Record<string, unknown> {
  return (
    typeof value === "object" &&
    value !== null &&
    !Array.isArray(value)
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

function databaseErrorResponse(error: unknown, operation: string) {
  const details = getErrorDetails(error);

  console.error(`${operation}:`, error);

  switch (details.code) {
    case "42501":
      return NextResponse.json(
        {
          success: false,
          error: "Database access denied",
          message: `You do not have permission to ${operation}. Check the Supabase RLS policies.`,
          code: "DATABASE_ACCESS_DENIED",
        },
        { status: 403 }
      );

    case "23503":
      return NextResponse.json(
        {
          success: false,
          error: "Related record not found",
          message:
            "The supplied generation_id does not refer to an existing generation.",
          code: "RELATED_RECORD_NOT_FOUND",
          databaseDetails: details.details || null,
        },
        { status: 404 }
      );

    case "23505":
      return NextResponse.json(
        {
          success: false,
          error: "Duplicate reference",
          message:
            "A reference with the supplied unique information already exists.",
          code: "DUPLICATE_REFERENCE",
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
            "One or more supplied values have an invalid database format.",
          code: "INVALID_VALUE_FORMAT",
          databaseDetails: details.details || null,
        },
        { status: 400 }
      );

    case "23514":
      return NextResponse.json(
        {
          success: false,
          error: "Invalid reference data",
          message:
            "One or more supplied values do not satisfy the database validation rules.",
          code: "INVALID_REFERENCE_DATA",
          databaseDetails: details.details || null,
        },
        { status: 422 }
      );

    default:
      return NextResponse.json(
        {
          success: false,
          error: "Generation reference operation failed",
          message:
            "An unexpected database error occurred while processing the reference request.",
          code: details.code || "DATABASE_ERROR",
          databaseDetails: details.details || null,
          hint: details.hint || null,
        },
        { status: 500 }
      );
  }
}

/**
 * GET /api/generation-references?generationId=<uuid>
 *
 * Returns all references belonging to a generation.
 */
export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const generationId = searchParams.get("generationId");

    if (!generationId) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required query parameter",
          message: "generationId is required.",
          field: "generationId",
          code: "GENERATION_ID_REQUIRED",
        },
        { status: 400 }
      );
    }

    if (!isValidUuid(generationId)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid generationId",
          message: "generationId must be a valid UUID.",
          field: "generationId",
          code: "INVALID_GENERATION_ID",
        },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    const { data, error } = await supabase
      .from("generation_references")
      .select("*")
      .eq("generation_id", generationId)
      .order("created_at", { ascending: true });

    if (error) {
      return databaseErrorResponse(
        error,
        "fetch generation references"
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
      "fetch generation references"
    );
  }
}

/**
 * POST /api/generation-references
 *
 * Creates a reference associated with a generation.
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
          code: "INVALID_JSON",
        },
        { status: 400 }
      );
    }

    const generationId = body.generation_id;
    const referenceType = body.reference_type;
    const title = body.title;

    if (!generationId) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required field",
          message: "generation_id is required.",
          field: "generation_id",
          code: "GENERATION_ID_REQUIRED",
        },
        { status: 400 }
      );
    }

    if (!isValidUuid(generationId)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid generation_id",
          message: "generation_id must be a valid UUID.",
          field: "generation_id",
          code: "INVALID_GENERATION_ID",
        },
        { status: 400 }
      );
    }

    if (
      typeof referenceType !== "string" ||
      !referenceType.trim()
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid reference_type",
          message:
            "reference_type is required and must not be empty.",
          field: "reference_type",
          code: "REFERENCE_TYPE_REQUIRED",
        },
        { status: 400 }
      );
    }

    if (
      typeof title !== "string" ||
      !title.trim()
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid title",
          message: "title is required and must not be empty.",
          field: "title",
          code: "TITLE_REQUIRED",
        },
        { status: 400 }
      );
    }

    const source =
      body.source === undefined || body.source === null
        ? null
        : body.source;

    const sourceUrl =
      body.source_url === undefined || body.source_url === null
        ? null
        : body.source_url;

    const content =
      body.content === undefined || body.content === null
        ? null
        : body.content;

    const fileName =
      body.file_name === undefined || body.file_name === null
        ? null
        : body.file_name;

    const storagePath =
      body.storage_path === undefined ||
      body.storage_path === null
        ? null
        : body.storage_path;

    const metadata = body.metadata ?? {};
    const extractedInformation =
      body.extracted_information ?? {};

    if (!isJsonObject(metadata)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid metadata",
          message: "metadata must be a JSON object.",
          field: "metadata",
          code: "INVALID_METADATA",
        },
        { status: 400 }
      );
    }

    if (!isJsonObject(extractedInformation)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid extracted_information",
          message:
            "extracted_information must be a JSON object.",
          field: "extracted_information",
          code: "INVALID_EXTRACTED_INFORMATION",
        },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    const payload = {
      generation_id: generationId,
      reference_type: referenceType.trim(),
      title: title.trim(),
      source,
      source_url: sourceUrl,
      content,
      file_name: fileName,
      storage_path: storagePath,
      metadata,
      extracted_information: extractedInformation,
    };

    const { data, error } = await supabase
      .from("generation_references")
      .insert(payload)
      .select()
      .single();

    if (error) {
      return databaseErrorResponse(
        error,
        "create generation reference"
      );
    }

    return NextResponse.json(
      {
        success: true,
        message: "Generation reference created successfully.",
        data,
      },
      { status: 201 }
    );
  } catch (error) {
    return databaseErrorResponse(
      error,
      "create generation reference"
    );
  }
}

/**
 * PATCH /api/generation-references
 *
 * Updates an existing generation reference.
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
          code: "INVALID_JSON",
        },
        { status: 400 }
      );
    }

    const { id, ...updates } = body;

    if (typeof id !== "string" || !isValidUuid(id)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid reference ID",
          message: "id is required and must be a valid UUID.",
          field: "id",
          code: "INVALID_ID",
        },
        { status: 400 }
      );
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "No update fields provided",
          message: "Provide at least one field to update.",
          code: "NO_UPDATE_FIELDS",
        },
        { status: 400 }
      );
    }

    const allowedFields = [
      "reference_type",
      "title",
      "source",
      "source_url",
      "content",
      "file_name",
      "storage_path",
      "metadata",
      "extracted_information",
    ];

    const invalidFields = Object.keys(updates).filter(
      (field) => !allowedFields.includes(field)
    );

    if (invalidFields.length > 0) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid update fields",
          message:
            "One or more fields cannot be updated.",
          fields: invalidFields,
          allowedFields,
          code: "INVALID_UPDATE_FIELDS",
        },
        { status: 400 }
      );
    }

    if (
      updates.reference_type !== undefined &&
      (typeof updates.reference_type !== "string" ||
        !updates.reference_type.trim())
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid reference_type",
          message:
            "reference_type must be a non-empty string.",
          field: "reference_type",
          code: "INVALID_REFERENCE_TYPE",
        },
        { status: 400 }
      );
    }

    if (
      updates.title !== undefined &&
      (typeof updates.title !== "string" ||
        !updates.title.trim())
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid title",
          message: "title must be a non-empty string.",
          field: "title",
          code: "INVALID_TITLE",
        },
        { status: 400 }
      );
    }

    if (
      updates.metadata !== undefined &&
      !isJsonObject(updates.metadata)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid metadata",
          message: "metadata must be a JSON object.",
          field: "metadata",
          code: "INVALID_METADATA",
        },
        { status: 400 }
      );
    }

    if (
      updates.extracted_information !== undefined &&
      !isJsonObject(updates.extracted_information)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid extracted_information",
          message:
            "extracted_information must be a JSON object.",
          field: "extracted_information",
          code: "INVALID_EXTRACTED_INFORMATION",
        },
        { status: 400 }
      );
    }

    const normalizedUpdates = {
      ...updates,
      ...(typeof updates.reference_type === "string"
        ? {
            reference_type:
              updates.reference_type.trim(),
          }
        : {}),
      ...(typeof updates.title === "string"
        ? {
            title: updates.title.trim(),
          }
        : {}),
    };

    const supabase = await createClient();

    const { data, error } = await supabase
      .from("generation_references")
      .update(normalizedUpdates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return databaseErrorResponse(
        error,
        "update generation reference"
      );
    }

    return NextResponse.json({
      success: true,
      message: "Generation reference updated successfully.",
      data,
    });
  } catch (error) {
    return databaseErrorResponse(
      error,
      "update generation reference"
    );
  }
}

/**
 * DELETE /api/generation-references?id=<uuid>
 *
 * Deletes a generation reference.
 */
export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: "Missing required query parameter",
          message: "id is required.",
          field: "id",
          code: "ID_REQUIRED",
        },
        { status: 400 }
      );
    }

    if (!isValidUuid(id)) {
      return NextResponse.json(
        {
          success: false,
          error: "Invalid reference ID",
          message: "id must be a valid UUID.",
          field: "id",
          code: "INVALID_ID",
        },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    const { data, error } = await supabase
      .from("generation_references")
      .delete()
      .eq("id", id)
      .select()
      .single();

    if (error) {
      return databaseErrorResponse(
        error,
        "delete generation reference"
      );
    }

    return NextResponse.json({
      success: true,
      message: "Generation reference deleted successfully.",
      data,
    });
  } catch (error) {
    return databaseErrorResponse(
      error,
      "delete generation reference"
    );
  }
}