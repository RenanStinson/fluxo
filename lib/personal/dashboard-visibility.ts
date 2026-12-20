import "server-only";

import { cookies } from "next/headers";
import { requireCurrentUser } from "@/lib/auth/session";

export async function dashboardValuesHidden(userId: string) {
  return (await cookies()).get(`fluxo-dashboard-valores-${userId}`)?.value === "hidden";
}

export async function setDashboardValuesHidden(hidden: boolean) {
  "use server";
  const { user } = await requireCurrentUser();
  const jar = await cookies();
  const cookie = `fluxo-dashboard-valores-${user.id}`;
  if (hidden === true) {
    jar.set(cookie, "hidden", {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  } else {
    jar.delete(cookie);
  }
}
