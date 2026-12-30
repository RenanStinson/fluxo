import "server-only";

import type { WorkspaceContext } from "./data";
import type { ReserveGoal, ReserveMovement } from "./reserves";

export async function readReserves({ user, supabase }: WorkspaceContext) {
  async function goals() {
    const result: ReserveGoal[] = [];
    for (let offset = 0; ; offset += 100) {
      const { data, error } = await supabase.from("personal_reserve_goals").select("id, name, target_cents")
        .eq("user_id", user.id).order("name").order("id").range(offset, offset + 99).returns<ReserveGoal[]>();
      if (error) throw new Error("Não foi possível consultar as metas.");
      result.push(...data);
      if (data.length < 100) return result;
    }
  }

  async function movements() {
    const grouped = new Map<string, ReserveMovement[]>();
    for (let offset = 0; ; offset += 500) {
      const { data, error } = await supabase.from("personal_reserve_movements").select("id, goal_id, month, change_cents")
        .eq("user_id", user.id).order("month", { ascending: false }).order("created_at", { ascending: false })
        .order("id").range(offset, offset + 499).returns<ReserveMovement[]>();
      if (error) throw new Error("Não foi possível consultar o histórico das reservas.");
      for (const record of data) {
        const list = grouped.get(record.goal_id) ?? [];
        list.push(record);
        grouped.set(record.goal_id, list);
      }
      if (data.length < 500) return grouped;
    }
  }

  const [items, history] = await Promise.all([goals(), movements()]);
  return items.map(goal => ({ ...goal, movements: history.get(goal.id) ?? [] }));
}
