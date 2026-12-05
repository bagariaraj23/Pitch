import { getViewer } from "@/lib/auth";
import { error, json } from "@/lib/http";
import { getOccasionView } from "@/lib/occasions";

export async function GET(request: Request, context: { params: Promise<{ code: string }> }) {
  const { code } = await context.params;
  const viewer = await getViewer(request);
  const view = await getOccasionView(code, viewer);
  if (!view) return error("That occasion link does not exist.", 404);
  return json(view);
}
