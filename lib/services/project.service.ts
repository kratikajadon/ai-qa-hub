import { createClient } from "@/lib/supabase/server";
import { mapDatabaseError } from "@/lib/api/errors";
import type { Project } from "@/lib/types/database";

export async function getProjects(): Promise<Project[]> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .order("name");

  if (error) {
    throw mapDatabaseError(error);
  }

  return (data ?? []) as Project[];
}

export async function getProjectById(
  projectId: string,
): Promise<Project | null> {
  const supabase = await createClient();

  const { data, error } = await supabase
    .from("projects")
    .select("*")
    .eq("id", projectId)
    .maybeSingle();

  if (error) {
    throw mapDatabaseError(error);
  }

  return data as Project | null;
}