import { notFound } from "next/navigation";
import { MissionClient } from "@/components/MissionClient";
import { getMission, listMissions } from "@/lib/missions";

type Props = {
  params: Promise<{ id: string }>;
};

export function generateStaticParams() {
  return listMissions().map((m) => ({ id: m.id }));
}

export default async function MissionPage({ params }: Props) {
  const { id } = await params;
  const mission = getMission(id);
  if (!mission) notFound();
  return <MissionClient mission={mission} />;
}
