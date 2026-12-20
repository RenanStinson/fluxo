import "server-only";

import { io } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function readCurrentUser() {
  await io();
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getUser();
  return { supabase, user: error ? null : data.user };
}

export async function requireCurrentUser() {
  const { supabase, user } = await readCurrentUser();
  if (!user) redirect("/login");
  return { supabase, user };
}
