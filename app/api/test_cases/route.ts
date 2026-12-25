import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

const VALID_PRIORITIES = [
  "critical",
  "high",
  "medium",
  "low",
] as const;

const VALID_REVIEW_STATUSES = [
  "generated",
  "reviewed",
  "approved",
  "rejected",
  "needs_update",
] as const;

const VALID_STATUSES = [
  "active",
  "inactive",
  "archived",
] as const;

const VALID_TEST_TYPES = [
  "functional",
  "negative",
  "positive",
  "edge",
  "boundary",
  "regression",
  "security",
  "performance",
  "concurrency",
  "api",
  "integration",
  "e2e",
  "ui",
  "data",
  "other",
] as const;

type SupabaseError = {
  message?: string;
  code?: string;
  hint?: string;
};

function getErrorDetails(error: unknown) {
  if (error && typeof error === "object") {
    const supabaseError = error as SupabaseError;

    return {
      details: supabaseError.message ?? String(error),
      code: supabaseError.code ?? null,
      hint: supabaseError.hint ?? null,
    };
  }

  return {
    details: String(error),
    code: null,
    hint: null,
  };
}

function isValidPriority(value: unknown): value is (typeof VALID_PRIORITIES)[number] {
  return (
    typeof value === "string" &&
    VALID_PRIORITIES.includes(value as (typeof VALID_PRIORITIES)[number])
  );
}

function isValidReviewStatus(
  value: unknown
): value is (typeof VALID_REVIEW_STATUSES)[number] {
  return (
    typeof value === "string" &&
    VALID_REVIEW_STATUSES.includes(
      value as (typeof VALID_REVIEW_STATUSES)[number]
    )
  );
}

function isValidStatus(value: unknown): value is (typeof VALID_STATUSES)[number] {
  return (
    typeof value === "string" &&
    VALID_STATUSES.includes(value as (typeof VALID_STATUSES)[number])
  );
}

function isValidTestType(
  value: unknown
): value is (typeof VALID_TEST_TYPES)[number] {
  return (
    typeof value === "string" &&
    VALID_TEST_TYPES.includes(value as (typeof VALID_TEST_TYPES)[number])
  );
}

/*
 * GET /api/test_cases
 *
 * Required:
 *   generationId
 *
 * Optional:
 *   reviewStatus
 *   priority
 */
export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient();

    const { searchParams } = new URL(request.url);

    const generationId = searchParams.get("generationId");
    const reviewStatus = searchParams.get("reviewStatus");
    const priority = searchParams.get("priority");

    if (!generationId) {
      return NextResponse.json(
        {
          success: false,
          error: "generationId is required",
          code: "MISSING_GENERATION_ID",
        },
        { status: 400 }
      );
    }

    if (reviewStatus && !isValidReviewStatus(reviewStatus)) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid reviewStatus. Allowed values: ${VALID_REVIEW_STATUSES.join(
            ", "
          )}`,
          code: "INVALID_REVIEW_STATUS",
        },
        { status: 400 }
      );
    }

    if (priority && !isValidPriority(priority)) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid priority. Allowed values: ${VALID_PRIORITIES.join(
            ", "
          )}`,
          code: "INVALID_PRIORITY",
        },
        { status: 400 }
      );
    }

    let query = supabase
      .from("test_cases")
      .select("*")
      .eq("generation_id", generationId)
      .order("sequence_number", { ascending: true });

    if (reviewStatus) {
      query = query.eq("review_status", reviewStatus);
    }

    if (priority) {
      query = query.eq("priority", priority);
    }

    const { data, error } = await query;

    if (error) {
      throw error;
    }

    return NextResponse.json({
      success: true,
      count: data?.length ?? 0,
      data: data ?? [],
    });
  } catch (error: unknown) {
    console.error("GET /api/test_cases:", error);

    const errorDetails = getErrorDetails(error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to fetch test cases",
        details: errorDetails.details,
        code: errorDetails.code,
        hint: errorDetails.hint,
      },
      { status: 500 }
    );
  }
}

/*
 * POST /api/test_cases
 *
 * Required:
 *   generation_id
 *   sequence_number
 *   title
 *
 * Defaults:
 *   priority = medium
 *   review_status = generated
 *   status = active
 */
export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const {
      generation_id,
      sequence_number,
      test_case_id = null,
      title,
      objective = null,
      test_type = null,
      priority = "medium",
      preconditions = null,
      test_data = {},
      steps = [],
      expected_result = null,
      tags = {},
      automation = {},
      provenance = {},
      review_status = "generated",
      status = "active",
    } = body;

    if (
      !generation_id ||
      !title ||
      sequence_number === undefined ||
      sequence_number === null
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "generation_id, sequence_number and title are required",
          code: "MISSING_REQUIRED_FIELDS",
        },
        { status: 400 }
      );
    }

    if (
      typeof sequence_number !== "number" ||
      !Number.isInteger(sequence_number) ||
      sequence_number < 1
    ) {
      return NextResponse.json(
        {
          success: false,
          error: "sequence_number must be a positive integer",
          code: "INVALID_SEQUENCE_NUMBER",
        },
        { status: 400 }
      );
    }

    if (!isValidPriority(priority)) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid priority. Allowed values: ${VALID_PRIORITIES.join(
            ", "
          )}`,
          code: "INVALID_PRIORITY",
        },
        { status: 400 }
      );
    }

    if (test_type !== null && !isValidTestType(test_type)) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid test_type. Allowed values: ${VALID_TEST_TYPES.join(
            ", "
          )}`,
          code: "INVALID_TEST_TYPE",
        },
        { status: 400 }
      );
    }

    if (!isValidReviewStatus(review_status)) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid review_status. Allowed values: ${VALID_REVIEW_STATUSES.join(
            ", "
          )}`,
          code: "INVALID_REVIEW_STATUS",
        },
        { status: 400 }
      );
    }

    if (!isValidStatus(status)) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid status. Allowed values: ${VALID_STATUSES.join(
            ", "
          )}`,
          code: "INVALID_STATUS",
        },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    const { data, error } = await supabase
      .from("test_cases")
      .insert({
        generation_id,
        sequence_number,
        test_case_id,
        title,
        objective,
        test_type,
        priority,
        preconditions,
        test_data,
        steps,
        expected_result,
        tags,
        automation,
        provenance,
        review_status,
        status,
      })
      .select()
      .single();

    if (error) {
      throw error;
    }

    return NextResponse.json(
      {
        success: true,
        message: "Test case created successfully",
        data,
      },
      { status: 201 }
    );
  } catch (error: unknown) {
    console.error("POST /api/test_cases:", error);

    const errorDetails = getErrorDetails(error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to create test case",
        details: errorDetails.details,
        code: errorDetails.code,
        hint: errorDetails.hint,
      },
      { status: 500 }
    );
  }
}

/*
 * PATCH /api/test_cases
 *
 * Required:
 *   id
 *
 * At least one additional field must be supplied.
 */
export async function PATCH(request: NextRequest) {
  try {
    const body = await request.json();

    const { id, ...updates } = body;

    if (!id) {
      return NextResponse.json(
        {
          success: false,
          error: "id is required",
          code: "MISSING_ID",
        },
        { status: 400 }
      );
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json(
        {
          success: false,
          error: "At least one field is required to update",
          code: "NO_UPDATE_FIELDS",
        },
        { status: 400 }
      );
    }

    if (
      updates.priority !== undefined &&
      !isValidPriority(updates.priority)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid priority. Allowed values: ${VALID_PRIORITIES.join(
            ", "
          )}`,
          code: "INVALID_PRIORITY",
        },
        { status: 400 }
      );
    }

    if (
      updates.test_type !== undefined &&
      updates.test_type !== null &&
      !isValidTestType(updates.test_type)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid test_type. Allowed values: ${VALID_TEST_TYPES.join(
            ", "
          )}`,
          code: "INVALID_TEST_TYPE",
        },
        { status: 400 }
      );
    }

    if (
      updates.review_status !== undefined &&
      !isValidReviewStatus(updates.review_status)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid review_status. Allowed values: ${VALID_REVIEW_STATUSES.join(
            ", "
          )}`,
          code: "INVALID_REVIEW_STATUS",
        },
        { status: 400 }
      );
    }

    if (
      updates.status !== undefined &&
      !isValidStatus(updates.status)
    ) {
      return NextResponse.json(
        {
          success: false,
          error: `Invalid status. Allowed values: ${VALID_STATUSES.join(
            ", "
          )}`,
          code: "INVALID_STATUS",
        },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    const { data, error } = await supabase
      .from("test_cases")
      .update(updates)
      .eq("id", id)
      .select()
      .single();

    if (error) {
      throw error;
    }

    return NextResponse.json({
      success: true,
      message: "Test case updated successfully",
      data,
    });
  } catch (error: unknown) {
    console.error("PATCH /api/test_cases:", error);

    const errorDetails = getErrorDetails(error);

    return NextResponse.json(
      {
        success: false,
        error: "Failed to update test case",
        details: errorDetails.details,
        code: errorDetails.code,
        hint: errorDetails.hint,
      },
      { status: 500 }
    );
  }
}