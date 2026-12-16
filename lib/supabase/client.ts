import { createBrowserClient } from "@supabase/ssr";
import {
  assertSupabasePublicConfig,
  supabaseConfig,
} from "@/lib/supabase/config";

export const createClient = () => {
  assertSupabasePublicConfig();

  return createBrowserClient(supabaseConfig.url, supabaseConfig.anonKey);
};
