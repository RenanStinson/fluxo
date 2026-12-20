import { readCurrentUser } from "@/lib/auth/session";
import { backgroundBucket } from "@/lib/personal/data";

const noStore = { "Cache-Control": "private, no-store", "X-Content-Type-Options": "nosniff" };

export async function GET() {
  const { supabase, user } = await readCurrentUser();
  if (!user) return new Response(null, { status: 401, headers: noStore });
  const { data, error } = await supabase.storage.from(backgroundBucket).download(`${user.id}/background`);
  if (error || !data) return new Response(null, { status: 404, headers: noStore });
  if (!["image/jpeg", "image/png", "image/webp"].includes(data.type)) {
    return new Response(null, { status: 415, headers: noStore });
  }
  return new Response(data, { headers: { ...noStore, "Content-Type": data.type } });
}
