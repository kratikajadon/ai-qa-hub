
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const VALID_FEATURE_STATUSES = [
  "active",
  "inactive",
  "archived",
] as const;

type FeatureStatus = (typeof VALID_FEATURE_STATUSES)[number];

type SupabaseError = {
  code?: string;
  message?: string;
  details?: string;
  hint?: string;
};

function isValidUuid(value: string) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
    value
  );
}

function isFeatureStatus(value: unknown): value is FeatureStatus {
  return (
    typeof value === "string" &&
    VALID_FEATURE_STATUSES.includes(value as FeatureStatus)
  );
}

function isStringArray(value: unknown): value is string[] {
  return (
    Array.isArray(value) &&
    value.every((item) => typeof item === "string")
  );
}

function getErrorDetails(error: unknown): SupabaseError {
  if (typeof error === "object" && error !== null) {
    return error as SupabaseError;
  }

  return {};
}

function getDatabaseErrorResponse(
  error: unknown,
  fallbackMessage: string
) {
  const dbError = getErrorDetails(error);

  switch (dbError.code) {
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
          error: "Related module not found",
          code: "MODULE_NOT_FOUND",
        },
        { status: 404 }
      );

    case "23505":
      return NextResponse.json(
        {
          success: false,
          error:
            "A feature with the same unique value already exists",
          code: "DUPLICATE_FEATURE",
        },
        { status: 409 }
      );

    case "23514":
      return NextResponse.json(
        {
          success: false,
          error: "Invalid feature data",
          code: "INVALID_FEATURE_DATA",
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
      console.error("Database error:", {
        code: dbError.code,
        message: dbError.message,
        details: dbError.details,
        hint: dbError.hint,
      });

      return NextResponse.json(
        {
          success: false,
          error: fallbackMessage,
          code: "FEATURE_DATABASE_ERROR",
        },
        { status: 500 }
      );
  }
}

// GET: Fetch all features or filter by moduleId
export async function GET(request: NextRequest) {
  try {
    const moduleId = request.nextUrl.searchParams.get("moduleId");

    if (moduleId && !isValidUuid(moduleId)) {
      return NextResponse.json(
        {
          success: false,
          error: "moduleId must be a valid UUID",
          code: "INVALID_MODULE_ID",
        },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    let query = supabase
      .from("features")
      .select("*")
      .order("created_at", { ascending: true });

    if (moduleId) {
      query = query.eq("module_id", moduleId);
    }

    const { data, error } = await query;

    if (error) {
      return getDatabaseErrorResponse(
        error,
        "Failed to fetch features"
      );
    }

    return NextResponse.json({
      success: true,
      data: data ?? [],
      count: data?.length ?? 0,
    });
  } catch (error) {
    console.error("GET /api/features:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch features",
        code: "FEATURES_FETCH_FAILED",
      },
      { status: 500 }
    );
  }
}

// POST: Create a new feature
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

    const moduleId =
      typeof body.module_id === "string"
        ? body.module_id.trim()
        : "";

    const name =
      typeof body.name === "string"
        ? body.name.trim()
        : "";

    const description =
      body.description === undefined ||
      body.description === null
        ? null
        : typeof body.description === "string"
          ? body.description.trim()
          : null;

    const status =
      body.status === undefined
        ? "active"
        : body.status;

    const testingAreas =
      body.testing_areas === undefined
        ? []
        : body.testing_areas;

    const metadata =
      body.metadata === undefined
        ? {}
        : body.metadata;

    if (!moduleId) {
      return NextResponse.json(
        {
          success: false,
          error: "module_id is required",
          code: "FEATURE_MODULE_ID_REQUIRED",
        },
        { status: 400 }
      );
    }

    if (!isValidUuid(moduleId)) {
      return NextResponse.json(
        {
          success: false,
          error: "module_id must be a valid UUID",
          code: "INVALID_MODULE_ID",
        },
        { status: 400 }
      );
    }

    if (!name) {
      return NextResponse.json(
        {
          success: false,
          error: "name is required",
          code: "FEATURE_NAME_REQUIRED",
        },
        { status: 400 }
      );
    }

    if (!isFeatureStatus(status)) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid status. Allowed values: ${VALID_FEATURE_STATUSES.join(
            ", "
          )}`,
          code: "INVALID_FEATURE_STATUS",
        },
        { status: 400 }
      );
    }

    if (!isStringArray(testingAreas)) {
      return NextResponse.json(
        {
          success: false,
          error: "testing_areas must be an array of strings",
          code: "INVALID_TESTING_AREAS",
        },
        { status: 400 }
      );
    }

    if (
      typeof metadata !== "object" ||
      metadata === null ||
      Array.isArray(metadata)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "metadata must be a JSON object",
          code: "INVALID_FEATURE_METADATA",
        },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    const { data, error } = await supabase
      .from("features")
      .insert({
        module_id: moduleId,
        name,
        description,
        status,
        testing_areas: testingAreas,
        metadata,
      })
      .select()
      .single();

    if (error) {
      return getDatabaseErrorResponse(
        error,
        "Failed to create feature"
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
    console.error("POST /api/features:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to create feature",
        code: "FEATURE_CREATE_FAILED",
      },
      { status: 500 }
    );
  }
}

// PATCH: Update an existing feature
export async function PATCH(request: NextRequest) {
  try {
    const id = request.nextUrl.searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: "id is required",
          code: "FEATURE_ID_REQUIRED",
        },
        { status: 400 }
      );
    }

    if (!isValidUuid(id)) {
      return NextResponse.json(
        {
          success: false,
          error: "id must be a valid UUID",
          code: "INVALID_FEATURE_ID",
        },
        { status: 400 }
      );
    }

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

    const allowedFields = [
      "module_id",
      "name",
      "description",
      "status",
      "testing_areas",
      "metadata",
    ] as const;

    const updates: Record<string, unknown> = {};

    for (const field of allowedFields) {
      if (body[field] !== undefined) {
        updates[field] = body[field];
      }
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        {
          success: false,
          error:
            "At least one field must be provided for update",
          code: "NO_UPDATE_FIELDS",
        },
        { status: 400 }
      );
    }

    if (updates.module_id !== undefined) {
      if (
        typeof updates.module_id !== "string" ||
        !isValidUuid(updates.module_id)
      ) {
        return NextResponse.json(
          {
            success: false,
            error: "module_id must be a valid UUID",
            code: "INVALID_MODULE_ID",
          },
          { status: 400 }
        );
      }
    }

    if (updates.name !== undefined) {
      if (
        typeof updates.name !== "string" ||
        updates.name.trim().length === 0
      ) {
        return NextResponse.json(
          {
            success: false,
            error: "name must be a non-empty string",
            code: "INVALID_FEATURE_NAME",
          },
          { status: 400 }
        );
      }

      updates.name = updates.name.trim();
    }

    if (updates.description !== undefined) {
      if (
        updates.description !== null &&
        typeof updates.description !== "string"
      ) {
        return NextResponse.json(
          {
            success: false,
            error: "description must be a string or null",
            code: "INVALID_FEATURE_DESCRIPTION",
          },
          { status: 400 }
        );
      }

      if (typeof updates.description === "string") {
        updates.description = updates.description.trim();
      }
    }

    if (updates.status !== undefined) {
      if (!isFeatureStatus(updates.status)) {
        return NextResponse.json(
          {
            success: false,
            error: `Invalid status. Allowed values: ${VALID_FEATURE_STATUSES.join(
              ", "
            )}`,
            code: "INVALID_FEATURE_STATUS",
          },
          { status: 400 }
        );
      }
    }

    if (updates.testing_areas !== undefined) {
      if (!isStringArray(updates.testing_areas)) {
        return NextResponse.json(
          {
            success: false,
            error:
              "testing_areas must be an array of strings",
            code: "INVALID_TESTING_AREAS",
          },
          { status: 400 }
        );
      }
    }

    if (updates.metadata !== undefined) {
      if (
        typeof updates.metadata !== "object" ||
        updates.metadata === null ||
        Array.isArray(updates.metadata)
      ) {
        return NextResponse.json(
          {
            success: false,
            error: "metadata must be a JSON object",
            code: "INVALID_FEATURE_METADATA",
          },
          { status: 400 }
        );
      }
    }

    const supabase = await createClient();

    const { data, error } = await supabase
      .from("features")
      .update({
        ...updates,
        updated_at: new Date().toISOString(),
      })
      .eq("id", id)
      .select()
      .maybeSingle();

    if (error) {
      return getDatabaseErrorResponse(
        error,
        "Failed to update feature"
      );
    }

    if (!data) {
      return NextResponse.json(
        {
          success: false,
          error: "Feature not found",
          code: "FEATURE_NOT_FOUND",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("PATCH /api/features:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to update feature",
        code: "FEATURE_UPDATE_FAILED",
      },
      { status: 500 }
    );
  }
}

// DELETE: Delete an existing feature
export async function DELETE(request: NextRequest) {
  try {
    const id = request.nextUrl.searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: "id is required",
          code: "FEATURE_ID_REQUIRED",
        },
        { status: 400 }
      );
    }

    if (!isValidUuid(id)) {
      return NextResponse.json(
        {
          success: false,
          error: "id must be a valid UUID",
          code: "INVALID_FEATURE_ID",
        },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    const { data, error } = await supabase
      .from("features")
      .delete()
      .eq("id", id)
      .select()
      .maybeSingle();

    if (error) {
      return getDatabaseErrorResponse(
        error,
        "Failed to delete feature"
      );
    }

    if (!data) {
      return NextResponse.json(
        {
          success: false,
          error: "Feature not found",
          code: "FEATURE_NOT_FOUND",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("DELETE /api/features:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to delete feature",
        code: "FEATURE_DELETE_FAILED",
      },
      { status: 500 }
    );
  }
}