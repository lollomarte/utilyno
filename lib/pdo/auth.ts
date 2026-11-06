import { createClient } from "@/lib/supabase/server";

// L'area admin del Pallone d'Oro usa lo stesso login dell'admin del sito.
export async function isPdoAdmin(): Promise<boolean> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  return !!user;
}
