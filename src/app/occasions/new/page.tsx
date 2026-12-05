import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { CreateOccasionForm } from "@/components/create-occasion-form";

export default async function NewOccasionPage() {
  const viewer = await getViewer();
  if (!viewer) redirect("/login?next=/occasions/new");
  return (
    <main>
      <CreateOccasionForm />
    </main>
  );
}
