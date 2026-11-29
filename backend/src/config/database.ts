import { createClient, type SupabaseClient } from "@supabase/supabase-js";

import { env } from "./env.js";

/** Anonymous client — used for public reads and for sign-up / sign-in. */
export const publicClient: SupabaseClient = createClient(env.supabaseUrl, env.supabaseKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

/**
 * Per-request client that acts as the signed-in user, so every query is
 * still enforced by row level security in the database.
 */
export function clientForToken(accessToken: string): SupabaseClient {
  return createClient(env.supabaseUrl, env.supabaseKey, {
    auth: { persistSession: false, autoRefreshToken: false },
    global: { headers: { Authorization: `Bearer ${accessToken}` } },
  });
}
