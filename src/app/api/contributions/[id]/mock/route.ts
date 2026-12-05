import { getViewer } from "@/lib/auth";
import { error, json } from "@/lib/http";
import { confirmMock } from "@/lib/payments";

export async function POST(request: Request, context: { params: Promise<{ id: string }> }) {
  const viewer = await getViewer(request);
  if (!viewer) return error("Sign in first.", 401);
  const { id } = await context.params;
  try {
    await confirmMock(id, viewer.id);
  } catch (err) {
    return error(err instanceof Error ? err.message : "Could not record the payment.", 400);
  }
  return json({ ok: true });
}
