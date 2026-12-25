import { createClient } from "@/lib/supabase/server";
import { mapDatabaseError } from "@/lib/api/errors";
import type { Module } from "@/lib/types/database";

export async function getModulesByProject(
  projectId: string,
): Promise<Module[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("modules")
    .select("*")
    .eq("project_id", projectId)
    .order("name");

  if (error) {
    throw mapDatabaseError(error);
  }

  return (data ?? []) as Module[];
}