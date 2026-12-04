import { categoryLabel } from "../lib/constants";
import type { CategorySlug } from "@ticket-booking/types";

import { FilterChip } from "./filter-chip";

interface CategoryChipProps {
  category: CategorySlug;
  href: string;
}

export function CategoryChip({ category, href }: CategoryChipProps) {
  return <FilterChip label={categoryLabel(category)} href={href} />;
}
