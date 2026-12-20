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

export function CategoryMark({ category }: { category: Pick<Category, "icon" | "color"> }) {
  const Icon = icons[category.icon];
  return <span aria-hidden="true" className="relative inline-flex size-6 shrink-0 items-center justify-center rounded-md border bg-background align-middle text-foreground">
    <Icon className="size-3.5" />
    <span className="absolute -right-0.5 -bottom-0.5 size-2 rounded-full border border-foreground/45"
      style={{ backgroundColor: category.color }} />
  </span>;
}
