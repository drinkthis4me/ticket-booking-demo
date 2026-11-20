export const trustStatements = [
  "Official box office. Every ticket comes from the venue or promoter, never a reseller.",
  "Fees are included in the price. The first price you see is the total for that seat.",
  "Mobile entry. Tickets live in your account, ready to scan at the door.",
] as const;

/** Three statements with 1px top rules that stack on compact. */
export function TrustStrip() {
  return (
    <ul className="grid-12 border-ash border-t">
      {trustStatements.map((statement) => (
        <li key={statement} className="type-small text-slate col-span-4 pt-4">
          {statement}
        </li>
      ))}
    </ul>
  );
}
