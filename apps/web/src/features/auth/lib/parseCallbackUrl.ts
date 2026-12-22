import { safeCallbackPath } from "@/lib/routes";

export function parseCallbackUrl(url: string | string[] | undefined): string | undefined {
  const rawCallbackUrl = Array.isArray(url) ? url[0] : url;

  return safeCallbackPath(rawCallbackUrl) ?? undefined;
}
