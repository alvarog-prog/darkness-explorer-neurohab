import { createClient } from "@supabase/supabase-js";
import type { Database } from "@/types/database";

/** Solo servidor. Opcional: NEUROHAB_PATIENT_ID + esta clave si no usas sesión de usuario. */
export function createServiceRoleClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient<Database>(url, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
