import { getViewer } from "@/lib/auth";
import { error, json } from "@/lib/http";
import { getOccasionView } from "@/lib/occasions";
import { clientAddress, rateLimit } from "@/lib/rate-limit";

export async function GET(request: Request, context: { params: Promise<{ code: string }> }) {
  if (!(await rateLimit(`occasion:${clientAddress(request)}`, 60, 60 * 1000))) {
    return error("Too many list lookups. Wait a moment.", 429);
  }
  const { code } = await context.params;
  const viewer = await getViewer(request);
  const claim = new URL(request.url).searchParams.get("claim");
  const view = await getOccasionView(code, viewer, claim);
  if (!view) return error("That occasion link does not exist.", 404);
  return json(view);
}
