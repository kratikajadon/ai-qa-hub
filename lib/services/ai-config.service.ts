
import { createClient } from "@/lib/supabase/server";
import { mapDatabaseError } from "@/lib/api/errors";
import type { AIConfiguration } from "@/lib/types/database";

export type CreateAIConfigurationInput = Pick<
  AIConfiguration,
  "project_id" | "name"
> &
  Partial<
    Omit<AIConfiguration, "id" | "project_id" | "name" | "created_at" | "updated_at">
  >;

export type UpdateAIConfigurationInput = Partial<
  Omit<AIConfiguration, "id" | "created_at" | "updated_at">
>;

export async function getAIConfigurations(
  projectId?: string,
  status?: string,
): Promise<AIConfiguration[]> {
  const supabase = await createClient();

  let query = supabase
    .from("ai_configuration")
    .select("*")
    .order("name");

  if (projectId) {
    query = query.eq("project_id", projectId);
  }

  if (status) {
    query = query.eq("status", status);
  }

  const { data, error } = await query;

  if (error) {
    throw mapDatabaseError(error);
  }

  return (data ?? []) as AIConfiguration[];
}

export async function getAIConfigurationById(
  configId: string,
): Promise<AIConfiguration | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("ai_configuration")
    .select("*")
    .eq("id", configId)
    .maybeSingle();

  if (error) {
    throw mapDatabaseError(error);
  }

  return data as AIConfiguration | null;
}

export async function createAIConfiguration(
  input: CreateAIConfigurationInput,
): Promise<AIConfiguration> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("ai_configuration")
    .insert(input)
    .select("*")
    .single();

  if (error) {
    throw mapDatabaseError(error);
  }

  return data as AIConfiguration;
}

export async function updateAIConfiguration(
  configId: string,
  updates: UpdateAIConfigurationInput,
): Promise<AIConfiguration> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("ai_configuration")
    .update(updates)
    .eq("id", configId)
    .select("*")
    .single();

  if (error) {
    throw mapDatabaseError(error);
  }

  return data as AIConfiguration;
}

export async function deleteAIConfiguration(
  configId: string,
): Promise<AIConfiguration> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("ai_configuration")
    .delete()
    .eq("id", configId)
    .select("*")
    .single();

  if (error) {
    throw mapDatabaseError(error);
  }

  return data as AIConfiguration;
}