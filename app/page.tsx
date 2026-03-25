import { createClient } from "@/lib/supabase/server";
import HomeLanding from "./HomeLanding";

export const dynamic = "force-dynamic";

export default async function Home() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return <HomeLanding isLoggedIn={!!user} />;
}
