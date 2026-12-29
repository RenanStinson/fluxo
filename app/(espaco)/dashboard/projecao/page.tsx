import { redirect } from "next/navigation";
import { ForecastPage } from "@/components/personal/forecast-page";
import { MonthlyProjection } from "@/components/personal/monthly-projection";
import { releasedFeature } from "@/lib/beta/model";
import { personalWorkspace } from "@/lib/personal/data";

export default async function ProjectionPage({ searchParams }: PageProps<"/dashboard/projecao">) {
  const workspace = await personalWorkspace();
  const feature = releasedFeature("FLX-03");
  if (!feature) redirect("/dashboard");

  return <ForecastPage feature={feature.id}>
    <MonthlyProjection title={feature.title} workspace={workspace} requested={(await searchParams).meses} />
  </ForecastPage>;
}
