import { AuthHydrator } from "@/features/auth/components/auth-hydrator";
import { resolveSession } from "@/lib/auth/data-access-layer";

export async function SessionHydrator() {
  const session = await resolveSession();

  return <AuthHydrator session={session} />;
}
