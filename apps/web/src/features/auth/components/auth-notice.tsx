import type { ReactNode } from "react";

/** The one demo notice on an auth page: 12px slate in a dashed ash frame. */
export function AuthNotice({ children }: { children: ReactNode }) {
  return <p className="type-caption text-slate border-ash border border-dashed p-3">{children}</p>;
}
