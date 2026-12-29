import { redirect } from "next/navigation";
import { ForecastPage } from "@/components/personal/forecast-page";
import { FutureCommitments } from "@/components/personal/future-commitments";
import { releasedFeature } from "@/lib/beta/model";
import { personalWorkspace } from "@/lib/personal/data";

export default async function CommitmentsPage({ searchParams }: PageProps<"/dashboard/compromissos">) {
  const workspace = await personalWorkspace();
  const feature = releasedFeature("FLX-02");
  if (!feature) redirect("/dashboard");

  return <ForecastPage feature={feature.id}>
    <FutureCommitments title={feature.title} workspace={workspace} requested={(await searchParams).meses} />
  </ForecastPage>;
}
