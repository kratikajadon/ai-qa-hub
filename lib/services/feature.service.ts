
import { createClient } from "@/lib/supabase/server";
import { mapDatabaseError } from "@/lib/api/errors";
import type { Feature } from "@/lib/types/database";

export async function getFeaturesByModule(
  moduleId: string,
): Promise<Feature[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("features")
    .select("*")
    .eq("module_id", moduleId)
    .order("name");

  if (error) {
    throw mapDatabaseError(error);
  }

  return (data ?? []) as Feature[];
}

export async function getFeatureById(
  featureId: string,
): Promise<Feature | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("features")
    .select("*")
    .eq("id", featureId)
    .maybeSingle();

  if (error) {
    throw mapDatabaseError(error);
  }

  return data as Feature | null;
}