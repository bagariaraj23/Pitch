/**
 * The first useful line of an unexpected error, with connection strings removed.
 * Stack traces and the Prisma invocation header stay off the page.
 */
export function clientErrorText(err: unknown) {
  if (!(err instanceof Error)) return "Something went wrong.";
  const cleaned = err.message
    .replace(/postgres(?:ql)?:\/\/\S+/gi, "postgresql://…")
    .replace(/(password|secret|token)\s*[:=]\s*\S+/gi, "$1=…");
  const line = cleaned
    .split("\n")
    .map((part) => part.trim())
    .find((part) => part && !part.startsWith("Invalid `") && !part.startsWith("Please make"));
  return (line || "Something went wrong.").slice(0, 300);
}
