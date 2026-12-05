import { notFound } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { getOccasionView } from "@/lib/occasions";
import { OccasionBoard } from "@/components/occasion-board";

export default async function OccasionPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  const viewer = await getViewer();
  const view = await getOccasionView(code, viewer);
  if (!view) notFound();

  return <OccasionBoard view={{ ...view, signedIn: Boolean(viewer) }} />;
}
