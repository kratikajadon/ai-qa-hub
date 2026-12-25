import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);

    const featureId = searchParams.get("featureId");

    if (!featureId) {
      return NextResponse.json(
        {
          success: false,
          error: "featureId is required",
        },
        { status: 400 }
      );
    }

    const supabase = await createClient();

    /*
     * 1. Fetch the feature
     */
    const { data: feature, error: featureError } = await supabase
      .from("features")
      .select("*")
      .eq("id", featureId)
      .single();

    if (featureError) {
      throw featureError;
    }

    /*
     * 2. Fetch the module
     */
    const { data: module, error: moduleError } = await supabase
      .from("modules")
      .select("*")
      .eq("id", feature.module_id)
      .single();

    if (moduleError) {
      throw moduleError;
    }

    /*
     * 3. Fetch the project
     */
    const { data: project, error: projectError } = await supabase
      .from("projects")
      .select("*")
      .eq("id", module.project_id)
      .single();

    if (projectError) {
      throw projectError;
    }

    /*
     * 4. Fetch project knowledge
     */
    const { data: knowledgeItems, error: knowledgeError } = await supabase
      .from("knowledge_items")
      .select("*")
      .eq("project_id", project.id)
      .order("created_at", { ascending: false });

    if (knowledgeError) {
      throw knowledgeError;
    }

    /*
     * 5. Fetch previous generations for this feature
     */
    const { data: previousGenerations, error: generationsError } =
      await supabase
        .from("test_suite_generations")
        .select("*")
        .eq("feature_id", featureId)
        .order("id", { ascending: false });

    if (generationsError) {
      throw generationsError;
    }

    const generationIds =
      previousGenerations?.map((generation) => generation.id) ?? [];

    /*
     * 6. Fetch previous test cases
     */
    let previousTestCases: Record<string, unknown>[] = [];

    if (generationIds.length > 0) {
      const { data: testCases, error: testCasesError } = await supabase
        .from("test_cases")
        .select("*")
        .in("generation_id", generationIds);

      if (testCasesError) {
        throw testCasesError;
      }

      previousTestCases = testCases ?? [];
    }

    /*
     * 7. Fetch previous references
     */
    let previousReferences: Record<string, unknown>[] = [];

    if (generationIds.length > 0) {
      const { data: references, error: referencesError } = await supabase
        .from("generation_references")
        .select("*")
        .in("generation_id", generationIds);

      if (referencesError) {
        throw referencesError;
      }

      previousReferences = references ?? [];
    }

    /*
     * 8. Return the complete generation context
     */
    return NextResponse.json({
      success: true,
      data: {
        project,
        module,
        feature,
        knowledgeItems: knowledgeItems ?? [],
        previousGenerations: previousGenerations ?? [],
        previousTestCases,
        previousReferences,
        contextMetadata: {
          projectId: project.id,
          moduleId: module.id,
          featureId: feature.id,
          knowledgeCount: knowledgeItems?.length ?? 0,
          previousGenerationCount: previousGenerations?.length ?? 0,
          previousTestCaseCount: previousTestCases.length,
          previousReferenceCount: previousReferences.length,
        },
      },
    });
  } catch (error) {
    console.error("GET /api/generation-context:", error);

    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : String(error),
      },
      { status: 500 }
    );
  }
}