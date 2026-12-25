
import { createClient } from "@/lib/supabase/server";
import { ApiError, mapDatabaseError } from "@/lib/api/errors";
import { requireUuid } from "@/lib/api/validation";
import type {
  Feature,
  GenerationReference,
  KnowledgeItem,
  Module,
  Project,
  TestCase,
  TestSuiteGeneration,
} from "@/lib/types/database";

export interface GenerationContext {
  project: Project;
  module: Module;
  feature: Feature;
  knowledgeItems: KnowledgeItem[];
  previousGenerations: TestSuiteGeneration[];
  previousTestCases: TestCase[];
  previousReferences: GenerationReference[];
  contextMetadata: {
    knowledgeCount: number;
    previousGenerationCount: number;
    previousTestCaseCount: number;
    previousReferenceCount: number;
    assembledAt: string;
  };
}

export async function getGenerationContext(
  featureId: string,
): Promise<GenerationContext> {
  const supabase = await createClient();
  const validFeatureId = requireUuid(featureId, "featureId");

  const { data: featureData, error: featureError } = await supabase
    .from("features")
    .select("*")
    .eq("id", validFeatureId)
    .maybeSingle();

  if (featureError) throw mapDatabaseError(featureError);

  if (!featureData) {
    throw new ApiError(
      404,
      "NOT_FOUND",
      "The requested feature was not found.",
    );
  }

  const feature = featureData as Feature;

  const { data: moduleData, error: moduleError } = await supabase
    .from("modules")
    .select("*")
    .eq("id", feature.module_id)
    .maybeSingle();

  if (moduleError) throw mapDatabaseError(moduleError);

  if (!moduleData) {
    throw new ApiError(
      404,
      "NOT_FOUND",
      "The module associated with this feature was not found.",
    );
  }

  const featureModule = moduleData as Module;

  const { data: projectData, error: projectError } = await supabase
    .from("projects")
    .select("*")
    .eq("id", featureModule.project_id)
    .maybeSingle();

  if (projectError) throw mapDatabaseError(projectError);

  if (!projectData) {
    throw new ApiError(
      404,
      "NOT_FOUND",
      "The project associated with this feature was not found.",
    );
  }

  const project = projectData as Project;

  const [knowledgeResult, generationsResult] = await Promise.all([
    supabase
      .from("knowledge_items")
      .select("*")
      .eq("project_id", project.id)
      .or(`module_id.is.null,module_id.eq.${featureModule.id}`)
      .order("updated_at", { ascending: false }),

    supabase
      .from("test_suite_generations")
      .select("*")
      .eq("feature_id", feature.id)
      .order("created_at", { ascending: false }),
  ]);

  if (knowledgeResult.error) {
    throw mapDatabaseError(knowledgeResult.error);
  }

  if (generationsResult.error) {
    throw mapDatabaseError(generationsResult.error);
  }

  const knowledgeItems = (knowledgeResult.data ??
    []) as KnowledgeItem[];

  const previousGenerations = (generationsResult.data ??
    []) as TestSuiteGeneration[];

  const generationIds = previousGenerations.map(
    (generation) => generation.id,
  );

  let previousTestCases: TestCase[] = [];
  let previousReferences: GenerationReference[] = [];

  if (generationIds.length > 0) {
    const [testCasesResult, referencesResult] = await Promise.all([
      supabase
        .from("test_cases")
        .select("*")
        .in("generation_id", generationIds)
        .order("sequence_number", { ascending: true }),

      supabase
        .from("generation_references")
        .select("*")
        .in("generation_id", generationIds)
        .order("created_at", { ascending: false }),
    ]);

    if (testCasesResult.error) {
      throw mapDatabaseError(testCasesResult.error);
    }

    if (referencesResult.error) {
      throw mapDatabaseError(referencesResult.error);
    }

    previousTestCases = (testCasesResult.data ?? []) as TestCase[];
    previousReferences = (referencesResult.data ??
      []) as GenerationReference[];
  }

  return {
    project,
    module: featureModule,
    feature,
    knowledgeItems,
    previousGenerations,
    previousTestCases,
    previousReferences,
    contextMetadata: {
      knowledgeCount: knowledgeItems.length,
      previousGenerationCount: previousGenerations.length,
      previousTestCaseCount: previousTestCases.length,
      previousReferenceCount: previousReferences.length,
      assembledAt: new Date().toISOString(),
    },
  };
}