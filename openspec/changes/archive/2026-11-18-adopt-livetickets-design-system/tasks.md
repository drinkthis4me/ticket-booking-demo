# Tasks

## 1. Token foundation

- [x] 1.1 Replace the palette and semantic mapping in `packages/ui/src/styles/globals.css` with the LiveTickets tokens from DESIGN.md §15.1 (`--paper`, `--white`, `--concrete`, `--ash`, `--line-strong`, `--slate`, `--brand-ink`, `--ink-hover`, `--ink-active`, `--mist`, `--brand-red`, `--signal`, `--red-wash`) and the semantic shadcn mapping; verify the file defines every token named in the design table and `rg "oklch\(" packages/ui/src/styles/globals.css` returns the documented values.
- [x] 1.2 Delete the `.dark` block, `--chart-*`, and `--sidebar-*` tokens, set `color-scheme: light`, set every radius token to `0rem`, and set every shadow token to `none`; verify `rg "\.dark|--chart-|--sidebar-|calc\(var\(--radius\)" packages/ui/src/styles/globals.css` returns no matches and `rg "--shadow" packages/ui/src/styles/globals.css` shows only `none` values.
- [x] 1.3 Add the palette to `@theme inline` (`--color-paper`, `--color-white`, `--color-concrete`, `--color-ash`, `--color-line-strong`, `--color-slate`, `--color-mist`, `--color-brand-ink`, `--color-ink-hover`, `--color-ink-active`, `--color-brand-red`, `--color-signal`, `--color-red-wash`); verify `pnpm --filter @ticket-booking/web build` succeeds and the emitted CSS contains `--color-brand-ink` and `--color-signal`.
- [x] 1.4 Update `packages/ui/README.md` with the token layers (raw roles, semantic mapping, Tailwind theme colors) and the light-only, zero-radius, no-shadow rules; verify every token named in the README exists in `globals.css` and the documented import path still matches `package.json` exports.

## 2. Type and layout utilities

- [x] 2.1 Add the `.type-display-1`, `.type-display-2`, `.type-display-3`, `.type-title-1`, `.type-title-2`, `.type-body-lg`, `.type-body`, `.type-small`, `.type-caption`, `.type-price`, and `.type-micro` component classes with the DESIGN.md §5.2 size, weight, line-height, tracking, and `md`/`lg` steps, plus matching `@theme` text tokens; verify a build emits each class and `rg "system-ui|Geist|Sorts Mill Goudy|Geist Mono" packages/ui/src/styles/globals.css` returns no matches.
- [x] 2.2 Add the `.tabular` numeric utility, `.page-container` (max-width 1408px, 16px then 32px inline padding), and `.grid-12` (4/8/12 columns, 16px then 24px gaps) classes; verify the build emits all three and the media queries use only `768px` and `1024px`.
- [x] 2.3 Remove the consumer serif and monospace font tokens so Archivo plus tabular numerals covers both roles; verify `rg "font-serif|font-mono|--font-serif|--font-mono" packages/ui/src` returns only intentional documentation references, if any.

## 3. Existing primitive alignment

- [x] 3.1 Rework `packages/ui/src/components/button.tsx` to the `primary | secondary | tertiary | destructive` variants, `sm | md | lg` sizes (32/40/48px), square corners, 1px borders, ink focus rings, disabled colors, and an optional `loading` prop with `aria-busy` and a width-stable disabled state; verify `pnpm --filter @ticket-booking/ui typecheck` passes and `rg "rounded|shadow|dark:" packages/ui/src/components/button.tsx` returns no matches.
- [x] 3.2 Restyle `packages/ui/src/components/card.tsx` as a bounded surface (white, 1px ash border, `0` radius, no shadow) with no radius or elevation props; verify `pnpm --filter @ticket-booking/ui typecheck` passes and `rg "rounded|shadow|dark:" packages/ui/src/components/card.tsx` returns no matches.
- [x] 3.3 Restyle `packages/ui/src/components/dropdown-menu.tsx` to a white panel with a 1px ink border, no shadow, no radius, and no dark variants; verify `pnpm --filter @ticket-booking/ui typecheck` passes and `rg "rounded|shadow|dark:" packages/ui/src/components/dropdown-menu.tsx` returns no matches.

## 4. Form primitives

- [x] 4.1 Add `packages/ui/src/components/input.tsx` with 48px height, 1px `--line-strong` border, visible label composition, inset 2px ink focus ring, signal border plus red-wash fill and linked message when invalid, and concrete/slate disabled styling; verify `pnpm --filter @ticket-booking/ui typecheck` passes and the file contains no radius, shadow, or dark utilities.
- [x] 4.2 Add `packages/ui/src/components/select.tsx` using a native `<select>` with a 16px chevron, 1px `--line-strong` border, 40–48px heights, and the same label, helper, error, and disabled contract as Input; verify `pnpm --filter @ticket-booking/ui typecheck` passes and the source contains no custom listbox implementation.
- [x] 4.3 Add `packages/ui/src/components/checkbox.tsx` using the Radix checkbox primitive with a 16px square, 1px `--line-strong` border, ink checked fill with a paper check, and a 44px row target; verify `pnpm --filter @ticket-booking/ui typecheck` passes and manual keyboard check shows Space toggles the state with a visible focus ring.

## 5. Overlay primitives

- [x] 5.1 Add `packages/ui/src/components/dialog.tsx` on Radix Dialog with a white surface, 1px ink border, 24px padding, 560px max width at `md`, square corners, no shadow, an ink 48% backdrop, focus trap, Escape close, and focus return to the trigger; verify `pnpm --filter @ticket-booking/ui typecheck` passes and opening the dialog renders no box shadow in devtools.
- [x] 5.2 Add `packages/ui/src/components/sheet.tsx` sharing the dialog surface recipe but anchored to a viewport edge and full width below 768px; verify `pnpm --filter @ticket-booking/ui typecheck` passes and the rendered sheet has a 1px ink border, no radius, and no shadow at 360px and 1440px.

## 6. Navigation and data primitives

- [x] 6.1 Add `packages/ui/src/components/tabs.tsx` on Radix Tabs with 14/500 triggers, a 1px ash baseline, a 2px ink active underline at -1px, and no filled or pill states; verify `pnpm --filter @ticket-booking/ui typecheck` passes and the active trigger renders an underline rather than a background fill.
- [x] 6.2 Add `packages/ui/src/components/table.tsx` with semantic `table`, `thead`, `tbody`, `tr`, `th`, and `td` wrappers, 1px ash row rules, no cell borders, no card surface, and a `.tabular` hook for numeric columns; verify `pnpm --filter @ticket-booking/ui typecheck` passes and a rendered table contains no `rounded` or `shadow` classes.
- [x] 6.3 Add `packages/ui/src/components/separator.tsx` on Radix Separator wrapping a 1px ash hairline with horizontal and vertical orientation; verify `pnpm --filter @ticket-booking/ui typecheck` passes and the rendered separator computes a 1px dimension.

## 7. Status and toast primitives

- [x] 7.1 Add `packages/ui/src/components/status-label.tsx` with text-first variants for available, low, sold-out, on-sale, held, and on-hold states using signal and slate tokens, with no pill, dot, or background; verify `pnpm --filter @ticket-booking/ui typecheck` passes and every variant renders a readable status word.
- [x] 7.2 Add `packages/ui/src/components/toast.tsx` on Radix Toast with a white surface, 1px ink border, no shadow, `role="status"` for success, `role="alert"` for errors, auto-dismiss for success, persistence for errors, and pause on hover/focus; verify `pnpm --filter @ticket-booking/ui typecheck` passes and the rendered toast exposes the expected live-region role.
- [x] 7.3 Update the primitive inventory in `packages/ui/README.md` to list Button, Input, Select, Checkbox, Dialog, Sheet, Tabs, Table, StatusLabel, Toast, Separator, Card, and DropdownMenu with their import paths and variant names; verify every documented path resolves through `package.json` exports.

## 8. Web app integration

- [x] 8.1 Load Archivo in `apps/web/src/app/layout.tsx` with `next/font/google` (`latin` subset, `display: swap`, variable weight, `variable: "--font-archivo"`) and apply the generated class/variable to the document; verify `pnpm --filter @ticket-booking/web typecheck` passes and the rendered HTML carries the Archivo font variable and class.
- [x] 8.2 Remove the `scroll-behavior: smooth` rule and its reduced-motion override from `apps/web/src/app/globals.css`; verify `rg "scroll-behavior" apps/web/src` returns no matches and the design-token import and `@source` globs remain intact.
- [x] 8.3 Add a temporary `apps/web/src/app/design/page.tsx` (Next.js private folders prefixed with `_` are not routable) that renders every base primitive, a color-token swatch row, the type scale, and the page grid; verify with `pnpm --filter @ticket-booking/web dev` that the page returns 200, shows square corners and no shadows, and the 360px and 1440px layouts have no horizontal page scroll.
- [x] 8.4 Remove the temporary `design` page once the smoke check passes; verify the route no longer exists and no navigation links to it.

## 9. Integration verification

- [x] 9.1 Run `pnpm typecheck` from the repository root; verify it includes `packages/ui` and `apps/web` and completes without type errors.
- [x] 9.2 Run `pnpm --filter @ticket-booking/web build`; verify the build succeeds, no `packages/ui/dist` directory appears, the emitted CSS contains `--color-brand-ink`, a type class such as `.type-display-2`, `.page-container`, and a utility used only by `packages/ui`.
- [x] 9.3 Run `rg "dark:|shadow-|drop-shadow|rounded-|chart-|sidebar-|system-ui|scroll-behavior: smooth" packages/ui/src apps/web/src`; verify every remaining match is an intentional documentation or test reference, not rendered styling.
- [x] 9.4 Start `pnpm --filter @ticket-booking/web dev`, request the home page, and verify a 200 response with the LiveTickets paper background, ink text, Archivo, and no smooth scrolling.
- [x] 9.5 Run `pnpm lint` and `pnpm format`; fix reported issues with `pnpm lint:fix` / `pnpm format:fix`, then verify both checks pass.

## Workflow follow-up

- Archive the change after review and verification are complete.
