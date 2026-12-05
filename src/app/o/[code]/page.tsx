import { notFound } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { getOccasionView } from "@/lib/occasions";
import { OccasionBoard } from "@/components/occasion-board";

export default async function OccasionPage({
  params,
  searchParams,
}: {
  params: Promise<{ code: string }>;
  searchParams: Promise<{ claim?: string }>;
}) {
  const { code } = await params;
  const query = await searchParams;
  const viewer = await getViewer();
  const view = await getOccasionView(code, viewer, query.claim ?? null);
  if (!view) notFound();

  return <OccasionBoard view={{ ...view, signedIn: Boolean(viewer) }} />;
}
