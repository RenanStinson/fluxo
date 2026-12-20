import {
  CarFront, Coins, Fuel, Gamepad2, GraduationCap, HeartPulse, House, KeyRound, Percent,
  ReceiptText, Repeat, Shapes, ShoppingBag, Tag, TrendingUp, Utensils, Wallet, Wrench,
} from "lucide-react";
import type { Category } from "@/lib/personal/model";

const icons = {
  food: Utensils, home: House, transport: CarFront, fuel: Fuel, health: HeartPulse, education: GraduationCap,
  leisure: Gamepad2, shopping: ShoppingBag, subscriptions: Repeat, bills: ReceiptText, services: Wrench,
  salary: Wallet, commission: Percent, investment: TrendingUp, rent: KeyRound, sales: Tag, extra: Coins, other: Shapes,
} satisfies Record<Category["icon"], typeof Shapes>;

export function CategoryMark({ category, large = false }: { category: Pick<Category, "icon" | "color">; large?: boolean }) {
  const Icon = icons[category.icon];
  return <span aria-hidden="true" className={`relative inline-flex shrink-0 items-center justify-center border bg-background align-middle
    text-foreground ${large ? "size-10 rounded-full" : "size-6 rounded-md"}`}>
    <Icon className={large ? "size-4.5" : "size-3.5"} />
    <span className="absolute -right-0.5 -bottom-0.5 size-2 rounded-full border border-foreground/45"
      style={{ backgroundColor: category.color }} />
  </span>;
}
