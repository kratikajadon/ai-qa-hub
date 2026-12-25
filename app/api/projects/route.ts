
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const VALID_PROJECT_STATUSES = [
  "active",
  "inactive",
  "archived",
] as const;

type ProjectStatus = (typeof VALID_PROJECT_STATUSES)[number];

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

function isProjectStatus(value: unknown): value is ProjectStatus {
  return (
    typeof value === "string" &&
    VALID_PROJECT_STATUSES.includes(value as ProjectStatus)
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

    case "23505":
      return NextResponse.json(
        {
          success: false,
          error: "A project with the same unique value already exists",
          code: "DUPLICATE_PROJECT",
        },
        { status: 409 }
      );

    case "23514":
      return NextResponse.json(
        {
          success: false,
          error: "Invalid project data",
          code: "INVALID_PROJECT_DATA",
        },
        { status: 422 }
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
          code: "PROJECT_DATABASE_ERROR",
        },
        { status: 500 }
      );
  }
}

// GET /api/projects
export async function GET() {
  try {
    const supabase = await createClient();

    const { data, error } = await supabase
      .from("projects")
      .select("*")
      .order("created_at", { ascending: true });

    if (error) {
      return getDatabaseErrorResponse(
        error,
        "Failed to fetch projects"
      );
    }

    return NextResponse.json({
      success: true,
      data: data ?? [],
      count: data?.length ?? 0,
    });
  } catch (error) {
    console.error("GET /api/projects:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch projects",
        code: "PROJECTS_FETCH_FAILED",
      },
      { status: 500 }
    );
  }
}

// POST /api/projects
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

    const name =
      typeof body.name === "string"
        ? body.name.trim()
        : "";

    let description: string | null = null;

    if (body.description !== undefined && body.description !== null) {
      if (typeof body.description !== "string") {
        return NextResponse.json(
          {
            success: false,
            error: "description must be a string or null",
            code: "INVALID_PROJECT_DESCRIPTION",
          },
          { status: 400 }
        );
      }

      description = body.description.trim();
    }

    const status =
      body.status === undefined
        ? "active"
        : body.status;

    const metadata =
      body.metadata === undefined
        ? {}
        : body.metadata;

    if (!name) {
      return NextResponse.json(
        {
          success: false,
          error: "name is required",
          code: "PROJECT_NAME_REQUIRED",
        },
        { status: 400 }
      );
    }

    if (!isProjectStatus(status)) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid status. Allowed values: ${VALID_PROJECT_STATUSES.join(
            ", "
          )}`,
          code: "INVALID_PROJECT_STATUS",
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
          code: "INVALID_PROJECT_METADATA",
        },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    const { data, error } = await supabase
      .from("projects")
      .insert({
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
        "Failed to create project"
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
    console.error("POST /api/projects:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to create project",
        code: "PROJECT_CREATE_FAILED",
      },
      { status: 500 }
    );
  }
}

// PATCH /api/projects?id=<uuid>
export async function PATCH(request: NextRequest) {
  try {
    const id = request.nextUrl.searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: "id is required",
          code: "PROJECT_ID_REQUIRED",
        },
        { status: 400 }
      );
    }

    if (!isValidUuid(id)) {
      return NextResponse.json(
        {
          success: false,
          error: "id must be a valid UUID",
          code: "INVALID_PROJECT_ID",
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

    if (updates.name !== undefined) {
      if (
        typeof updates.name !== "string" ||
        updates.name.trim().length === 0
      ) {
        return NextResponse.json(
          {
            success: false,
            error: "name must be a non-empty string",
            code: "INVALID_PROJECT_NAME",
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
            code: "INVALID_PROJECT_DESCRIPTION",
          },
          { status: 400 }
        );
      }

      if (typeof updates.description === "string") {
        updates.description = updates.description.trim();
      }
    }

    if (updates.status !== undefined) {
      if (!isProjectStatus(updates.status)) {
        return NextResponse.json(
          {
            success: false,
            error: `Invalid status. Allowed values: ${VALID_PROJECT_STATUSES.join(
              ", "
            )}`,
            code: "INVALID_PROJECT_STATUS",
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
            code: "INVALID_PROJECT_METADATA",
          },
          { status: 400 }
        );
      }
    }

    const supabase = await createClient();

    const { data, error } = await supabase
      .from("projects")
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
        "Failed to update project"
      );
    }

    if (!data) {
      return NextResponse.json(
        {
          success: false,
          error: "Project not found",
          code: "PROJECT_NOT_FOUND",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("PATCH /api/projects:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to update project",
        code: "PROJECT_UPDATE_FAILED",
      },
      { status: 500 }
    );
  }
}

// DELETE /api/projects?id=<uuid>
export async function DELETE(request: NextRequest) {
  try {
    const id = request.nextUrl.searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: "id is required",
          code: "PROJECT_ID_REQUIRED",
        },
        { status: 400 }
      );
    }

    if (!isValidUuid(id)) {
      return NextResponse.json(
        {
          success: false,
          error: "id must be a valid UUID",
          code: "INVALID_PROJECT_ID",
        },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    const { data, error } = await supabase
      .from("projects")
      .delete()
      .eq("id", id)
      .select()
      .maybeSingle();

    if (error) {
      return getDatabaseErrorResponse(
        error,
        "Failed to delete project"
      );
    }

    if (!data) {
      return NextResponse.json(
        {
          success: false,
          error: "Project not found",
          code: "PROJECT_NOT_FOUND",
        },
        { status: 404 }
      );
    }

    return NextResponse.json({
      success: true,
      data,
    });
  } catch (error) {
    console.error("DELETE /api/projects:", error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to delete project",
        code: "PROJECT_DELETE_FAILED",
      },
      { status: 500 }
    );
  }
}