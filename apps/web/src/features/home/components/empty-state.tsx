import Link from "next/link";
import { Button } from "@ticket-booking/ui/components/button";

type EmptyStateProps = {
  title: string;
  description: string;
  actionLabel: string;
  href: string;
};

export function EmptyState({ title, description, actionLabel, href }: EmptyStateProps) {
  return (
    <div data-slot="empty-state" className="mt-6">
      <p className="type-display-3">{title}</p>
      <p className="type-small text-slate mt-2 max-w-[52ch]">{description}</p>
      <div className="mt-6">
        <Button asChild>
          <Link href={href}>{actionLabel}</Link>
        </Button>
      </div>
    </div>
  );
}
