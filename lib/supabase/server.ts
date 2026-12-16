import { createServerClient } from "@supabase/ssr";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import {
  assertSupabaseAdminConfig,
  assertSupabasePublicConfig,
  supabaseConfig,
} from "@/lib/supabase/config";

export const createSessionClient = async () => {
  assertSupabasePublicConfig();
  const cookieStore = await cookies();

  return createServerClient(supabaseConfig.url, supabaseConfig.anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // Called from a Server Component where setting cookies is not allowed.
          // proxy.ts handles refreshing expired sessions on navigation.
        }
      },
    },
  });
};

export const createAdminClient = async () => {
  assertSupabaseAdminConfig();

  return createSupabaseClient(
    supabaseConfig.url,
    supabaseConfig.serviceRoleKey,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    },
  );
};
