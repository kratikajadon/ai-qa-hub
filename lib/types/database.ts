
export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Project {
  id: string;
  name: string;
  description: string | null;
  status: string;
  metadata: Json;
  created_at: string;
  updated_at: string;
}

export interface Module {
  id: string;
  project_id: string;
  name: string;
  description: string | null;
  status: string;
  metadata: Json;
  created_at: string;
  updated_at: string;
}

export interface Feature {
  id: string;
  module_id: string;
  name: string;
  description: string | null;
  status: string;
  testing_areas: Json;
  metadata: Json;
  created_at: string;
  updated_at: string;
}

export interface AIConfiguration {
  id: string;
  project_id: string;
  name: string;
  description: string | null;
  provider: string | null;
  model: string | null;
  generator_provider: string | null;
  generator_model: string | null;
  reviewer_provider: string | null;
  reviewer_model: string | null;
  selected_agents: Json;
  generation_strategy: string;
  configuration: Json;
  orchestration_config: Json;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface TestSuiteGeneration {
  id: string;
  feature_id: string;
  ai_configuration_id: string | null;
  name: string;
  status: string;
  feature_context: string | null;
  transcript: string | null;
  context_snapshot: Json;
  knowledge_snapshot: Json;
  ai_plan: Json;
  findings: Json;
  review_summary: Json;
  model_usage: Json;
  generation_metadata: Json;
  created_at: string;
  updated_at: string;
}

export interface GenerationReference {
  id: string;
  generation_id: string;
  reference_type: string;
  title: string;
  source: string | null;
  source_url: string | null;
  content: string | null;
  file_name: string | null;
  storage_path: string | null;
  metadata: Json;
  extracted_information: Json;
  created_at: string;
}

export interface TestCase {
  id: string;
  generation_id: string;
  sequence_number: number;
  test_case_id: string | null;
  title: string;
  objective: string | null;
  test_type: string | null;
  priority: string;
  preconditions: string | null;
  test_data: Json;
  steps: Json;
  expected_result: string | null;
  tags: Json;
  automation: Json;
  provenance: Json;
  review_status: string;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface KnowledgeItem {
  id: string;
  project_id: string;
  module_id: string | null;
  feature_id: string | null;
  generation_id: string | null;
  knowledge_type: string;
  title: string;
  content: string;
  source: string | null;
  source_reference: Json;
  confidence: number | null;
  status: string;
  tags: Json;
  relationships: Json;
  metadata: Json;
  approved_by: string | null;
  approved_at: string | null;
  created_at: string;
  updated_at: string;
}