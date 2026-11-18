# @ticket-booking/ui

Private, source-only shared UI package for the workspace. It owns the shadcn/ui theme tokens, the `cn` helper, and reusable React primitives. Each consuming app owns its Tailwind entry point.

## Usage

Import primitives through the package's public entry points:

```tsx
import { Button } from "@ticket-booking/ui/components/button";
import { Card, CardContent, CardHeader, CardTitle } from "@ticket-booking/ui/components/card";
import { cn } from "@ticket-booking/ui/lib/utils";
```

The consuming app owns its global stylesheet, imports the shared theme, and scans this package for utility classes:

```css
/* apps/web/app/globals.css */
@import "tailwindcss";
@import "@ticket-booking/ui/globals.css";

@source "../**/*.{ts,tsx}";
@source "../../../packages/ui/src/**/*.{ts,tsx}";
```

Then import that app stylesheet once in the root layout:

```tsx
// apps/web/app/layout.tsx
import "./globals.css";
```

The `@source` directive pointing at `packages/ui` is required so Tailwind emits utility classes used only by shared components. Without it, consumers compile their own classes but shared primitives render unstyled.

Consumers re-export the package PostCSS configuration rather than duplicating Tailwind setup:

```js
export { default } from "@ticket-booking/ui/postcss.config";
```

## Theme tokens

`src/styles/globals.css` implements the LiveTickets design language from `apps/web/DESIGN.md`. The tokens are defined in three layers:

1. **Raw roles** on `:root`: `--brand-red`, `--brand-ink`, `--paper`, `--white`, `--concrete`, `--ash`, `--line-strong`, `--slate`, `--mist`, `--ink-hover`, `--ink-active`, `--signal`, and `--red-wash`.
2. **Semantic mapping** on `:root`: `--background`, `--foreground`, `--card`, `--card-foreground`, `--popover`, `--popover-foreground`, `--primary`, `--primary-foreground`, `--secondary`, `--secondary-foreground`, `--muted`, `--muted-foreground`, `--accent`, `--accent-foreground`, `--destructive`, `--destructive-foreground`, `--border`, `--input`, and `--ring`. These keep generated shadcn primitives working without a rewrite.
3. **Tailwind theme colors** in `@theme inline`: `--color-paper`, `--color-white`, `--color-concrete`, `--color-ash`, `--color-line-strong`, `--color-slate`, `--color-mist`, `--color-brand-ink`, `--color-ink-hover`, `--color-ink-active`, `--color-brand-red`, `--color-signal`, `--color-red-wash`, plus the semantic `--color-*` equivalents.

Consumers can use either intent (`bg-background`, `text-primary`) or brand role (`bg-paper`, `text-brand-red`, `border-ash`, `text-slate`). Signal red is available through `signal` and `red-wash`, but `primary` stays brand ink so red never becomes the primary action fill.

Theme rules enforced by the token layer:

- **Light only.** There is no `.dark` block, no dark color-scheme, and no dark-variant overrides. Ink surfaces are local components, not a theme.
- **Zero radius.** `--radius` and every `--radius-*` token are `0rem`. Square corners are the design, not a missing style.
- **No shadows.** Every `--shadow-*` token is `none`. Elevation comes from 1px ink borders and the ink overlay, never from a shadow or `drop-shadow` filter.
- **Archivo first.** `--font-sans` resolves to `var(--font-archivo)` with Helvetica-family fallbacks and no `system-ui` fallback. The consuming app loads Archivo and supplies `--font-archivo`.

The stylesheet is exported at `@ticket-booking/ui/globals.css` as declared in `package.json`.

## Type and layout utilities

The theme also ships the documented type and layout classes:

- Type scale: `.type-display-1`, `.type-display-2`, `.type-display-3`, `.type-title-1`, `.type-title-2`, `.type-body-lg`, `.type-body`, `.type-small`, `.type-caption`, `.type-price`, `.type-micro`. Each sets size, weight, line height, and tracking and steps up at `768px` (`md`) and `1024px` (`lg`). Matching `text-*` tokens (`text-display-1`, `text-price`, `text-caption`, and so on) are available for one-off server-rendered markup.
- `.tabular`: tabular lining figures for prices, totals, timers, seat labels, and numeric columns.
- `.page-container`: 1408px max width with 16px inline padding, rising to 32px at `md`.
- `.grid-12`: 4 columns with 16px gaps on compact, 8 columns at `md`, 12 columns at `lg` with 24px gaps.

Use the `.type-*` classes instead of re-deriving responsive `text-*` sizes at each call site. Component classes live in `@layer components`, so a utility can still override a one-off value when a documented exception applies.

## Primitives

Every primitive is exported through the package's `./components/*` export and imports as `@ticket-booking/ui/components/<file>`.

| Primitive    | Import                                        | Variants and sizes                                                                                                                                                                                                            |
| ------------ | --------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Button       | `@ticket-booking/ui/components/button`        | `variant`: `primary`, `secondary`, `tertiary`, `destructive`; `size`: `sm`, `md`, `lg`; `loading`                                                                                                                             |
| Input        | `@ticket-booking/ui/components/input`         | `Input`, `InputField` (label, hint, error)                                                                                                                                                                                    |
| InputGroup   | `@ticket-booking/ui/components/input-group`   | `InputGroup`, `InputGroupInput`, `InputGroupTextarea`, `InputGroupAddon` (`align`: `inline-start`, `inline-end`, `block-start`, `block-end`), `InputGroupButton` (`size`: `xs`, `sm`, `icon-xs`, `icon-sm`), `InputGroupText` |
| Textarea     | `@ticket-booking/ui/components/textarea`      | `Textarea` (96px minimum height)                                                                                                                                                                                              |
| Select       | `@ticket-booking/ui/components/select`        | `Select` (native, `selectSize`: `sm`, `md`), `SelectField`                                                                                                                                                                    |
| Checkbox     | `@ticket-booking/ui/components/checkbox`      | `Checkbox` (Radix), `CheckboxField` (44px row target)                                                                                                                                                                         |
| Dialog       | `@ticket-booking/ui/components/dialog`        | `Dialog`, `DialogTrigger`, `DialogContent`, `DialogHeader`, `DialogFooter`, `DialogTitle`, `DialogDescription`, `DialogClose`                                                                                                 |
| Sheet        | `@ticket-booking/ui/components/sheet`         | `Sheet`, `SheetContent` (`side`: `right`, `left`, `top`, `bottom`), `SheetHeader`, `SheetFooter`                                                                                                                              |
| Tabs         | `@ticket-booking/ui/components/tabs`          | `Tabs`, `TabsList`, `TabsTrigger`, `TabsContent`                                                                                                                                                                              |
| Table        | `@ticket-booking/ui/components/table`         | `Table`, `TableHeader`, `TableBody`, `TableFooter`, `TableRow`, `TableHead`, `TableCell`, `TableCaption`; `numeric` on head/cell                                                                                              |
| StatusLabel  | `@ticket-booking/ui/components/status-label`  | `variant`: `available`, `low`, `sold-out`, `on-sale`, `held`, `on-hold`                                                                                                                                                       |
| Toast        | `@ticket-booking/ui/components/toast`         | `ToastProvider`, `ToastViewport`, `Toast` (`variant`: `success`, `error`), `ToastTitle`, `ToastDescription`, `ToastAction`, `ToastClose`                                                                                      |
| Separator    | `@ticket-booking/ui/components/separator`     | `orientation`: `horizontal`, `vertical`                                                                                                                                                                                       |
| Skeleton     | `@ticket-booking/ui/components/skeleton`      | `Skeleton` (static concrete block; no shimmer)                                                                                                                                                                                |
| Card         | `@ticket-booking/ui/components/card`          | `Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardAction`, `CardContent`, `CardFooter`                                                                                                                               |
| DropdownMenu | `@ticket-booking/ui/components/dropdown-menu` | `DropdownMenu`, `DropdownMenuTrigger`, `DropdownMenuContent`, `DropdownMenuItem` (`variant`: `default`, `destructive`), groups, checkbox/radio items, submenus, separator, shortcut                                           |

Field composition helpers (`Field`, `Label`, `FieldMessage`) live at `@ticket-booking/ui/components/field` for custom controls that need the same label, hint, and error contract.

`Skeleton` is intentionally static: DESIGN.md §9 forbids shimmer and pulsing placeholders. `InputGroup` is an addon shell for prefixes, icons, and inline actions; the browse search still keeps its 48px field and separate 48px Search button with an 8px gap (DESIGN.md §10.4).

## Source-only (no build)

`packages/ui` ships TypeScript/TSX and CSS directly. It has no `build` script and emits no `dist` directory. Consumers add the package to Next.js `transpilePackages` and TypeScript resolves it through the package `exports` with `moduleResolution: "Bundler"`.

## Adding components

Run the shadcn CLI from the repository root, targeting the web app. Both `components.json` files route UI primitives into `packages/ui` and keep app-only components in `apps/web`.

```bash
pnpm dlx shadcn@latest add <component> -c apps/web
```

Review the generated diff: components should land in `packages/ui/src/components`, import `@ticket-booking/ui/*` entry points (not `@/` or internal source paths), and any runtime dependencies they introduce belong in `packages/ui/package.json`.
