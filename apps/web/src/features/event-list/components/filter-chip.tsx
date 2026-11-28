import Link from "next/link";
import { XIcon } from "lucide-react";

interface FilterChipProps {
  label: string;
  href: string;
}

/** Applied-filter chip. Only rendered for active filters. */
export function FilterChip({ label, href }: FilterChipProps) {
  return (
    <Link
      href={href}
      aria-label={`Remove ${label} filter`}
      className="border-ash focus-visible:outline-brand-ink inline-flex h-8 shrink-0 items-center gap-2 border bg-white px-2 text-xs font-medium focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      <span>{label}</span>
      <span aria-hidden="true" className="flex size-6 items-center justify-center">
        <XIcon className="size-4" />
      </span>
    </Link>
  );
}
