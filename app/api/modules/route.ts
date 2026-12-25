import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const VALID_MODULE_STATUSES = [
  "active",
  "inactive",
  "archived",
] as const;

type ModuleStatus = (typeof VALID_MODULE_STATUSES)[number];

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

function isModuleStatus(value: unknown): value is ModuleStatus {
  return (
    typeof value === "string" &&
    VALID_MODULE_STATUSES.includes(value as ModuleStatus)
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
          error: "Related project not found",
          code: "PROJECT_NOT_FOUND",
        },
        { status: 404 }
      );

    case "23505":
      return NextResponse.json(
        {
          success: false,
          error: "A module with the same unique value already exists",
          code: "DUPLICATE_MODULE",
        },
        { status: 409 }
      );

    case "23514":
      return NextResponse.json(
        {
          success: false,
          error: "Invalid module data",
          code: "INVALID_MODULE_DATA",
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
          code: "MODULE_DATABASE_ERROR",
        },
        { status: 500 }
      );
  }
}

export async function GET(request: NextRequest) {
  try {
    const projectId = request.nextUrl.searchParams.get("projectId");

    if (projectId && !isValidUuid(projectId)) {
      return NextResponse.json(
        {
          success: false,
          error: "projectId must be a valid UUID",
          code: "INVALID_PROJECT_ID",
        },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    let query = supabase
      .from("modules")
      .select("*")
      .order("created_at", { ascending: true });

    if (projectId) {
      query = query.eq("project_id", projectId);
    }

    const { data, error } = await query;

    if (error) {
      return getDatabaseErrorResponse(
        error,
        "Failed to fetch modules"
      );
    }

    return NextResponse.json({
      success: true,
      data: data ?? [],
      count: data?.length ?? 0,
    });
  } catch (error) {
    console.error("GET /api/modules:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch modules",
        code: "MODULES_FETCH_FAILED",
      },
      { status: 500 }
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

    const projectId =
      typeof body.project_id === "string"
        ? body.project_id.trim()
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

    const metadata =
      body.metadata === undefined
        ? {}
        : body.metadata;

    if (!projectId) {
      return NextResponse.json(
        {
          success: false,
          error: "project_id is required",
          code: "MODULE_PROJECT_ID_REQUIRED",
        },
        { status: 400 }
      );
    }

    if (!isValidUuid(projectId)) {
      return NextResponse.json(
        {
          success: false,
          error: "project_id must be a valid UUID",
          code: "INVALID_PROJECT_ID",
        },
        { status: 400 }
      );
    }

    if (!name) {
      return NextResponse.json(
        {
          success: false,
          error: "name is required",
          code: "MODULE_NAME_REQUIRED",
        },
        { status: 400 }
      );
    }

    if (!isModuleStatus(status)) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid status. Allowed values: ${VALID_MODULE_STATUSES.join(
            ", "
          )}`,
          code: "INVALID_MODULE_STATUS",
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
          code: "INVALID_MODULE_METADATA",
        },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    const { data, error } = await supabase
      .from("modules")
      .insert({
        project_id: projectId,
        name,
        description,
        status,
        metadata,
      })
      .select()
      .single();

    if (error) {
      return getDatabaseErrorResponse(
        error,
        "Failed to create module"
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
    console.error("POST /api/modules:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to create module",
        code: "MODULE_CREATE_FAILED",
      },
      { status: 500 }
    );
  }
}

export async function PATCH(request: NextRequest) {
  try {
    const id = request.nextUrl.searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: "id is required",
          code: "MODULE_ID_REQUIRED",
        },
        { status: 400 }
      );
    }

    if (!isValidUuid(id)) {
      return NextResponse.json(
        {
          success: false,
          error: "id must be a valid UUID",
          code: "INVALID_MODULE_ID",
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
      "project_id",
      "name",
      "description",
      "status",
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
          error: "At least one field must be provided for update",
          code: "NO_UPDATE_FIELDS",
        },
        { status: 400 }
      );
    }

    if (updates.project_id !== undefined) {
      if (
        typeof updates.project_id !== "string" ||
        !isValidUuid(updates.project_id)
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
            code: "INVALID_MODULE_NAME",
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
            code: "INVALID_MODULE_DESCRIPTION",
          },
          { status: 400 }
        );
      }

      if (typeof updates.description === "string") {
        updates.description = updates.description.trim();
      }
    }

    if (updates.status !== undefined) {
      if (!isModuleStatus(updates.status)) {
        return NextResponse.json(
          {
            success: false,
            error: `Invalid status. Allowed values: ${VALID_MODULE_STATUSES.join(
              ", "
            )}`,
            code: "INVALID_MODULE_STATUS",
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
            code: "INVALID_MODULE_METADATA",
          },
          { status: 400 }
        );
      }
    }

    const supabase = await createClient();

   const { data, error } = await supabase
  .from("modules")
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
    "Failed to update module"
  );
}

if (!data) {
  return NextResponse.json(
    {
      success: false,
      error: "Module not found",
      code: "MODULE_NOT_FOUND",
    },
    { status: 404 }
  );
}

return NextResponse.json({
  success: true,
  data,
});
  } catch (error) {
    console.error("PATCH /api/modules:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to update module",
        code: "MODULE_UPDATE_FAILED",
      },
      { status: 500 }
    );
  }
}

export async function DELETE(request: NextRequest) {
  try {
    const id = request.nextUrl.searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: "id is required",
          code: "MODULE_ID_REQUIRED",
        },
        { status: 400 }
      );
    }

    if (!isValidUuid(id)) {
      return NextResponse.json(
        {
          success: false,
          error: "id must be a valid UUID",
          code: "INVALID_MODULE_ID",
        },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    const { data, error } = await supabase
  .from("modules")
  .delete()
  .eq("id", id)
  .select()
  .maybeSingle();

if (error) {
  return getDatabaseErrorResponse(
    error,
    "Failed to delete module"
  );
}

if (!data) {
  return NextResponse.json(
    {
      success: false,
      error: "Module not found",
      code: "MODULE_NOT_FOUND",
    },
    { status: 404 }
  );
}

return NextResponse.json({
  success: true,
  data,
});
  } catch (error) {
    console.error("DELETE /api/modules:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to delete module",
        code: "MODULE_DELETE_FAILED",
      },
      { status: 500 }
    );
  }
}