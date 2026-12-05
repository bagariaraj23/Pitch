import { error } from "@/lib/http";

/** Kept so older clients get a clear refusal. This path never marks a chip-in paid. */
export async function POST() {
  return error("A chip-in is recorded only after Razorpay confirms the payment.", 410);
}
