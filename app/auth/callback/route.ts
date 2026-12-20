import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  let destination = "/login?erro=callback";
  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) destination = "/dashboard";
  }
  return new NextResponse(null, {
    status: 307,
    headers: {
      Location: destination,
      "Cache-Control": "private, no-store",
    },
  });
}
