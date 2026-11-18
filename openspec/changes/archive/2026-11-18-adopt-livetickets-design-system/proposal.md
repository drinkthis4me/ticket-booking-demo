# Proposal

## Why

`apps/web/DESIGN.md` is the source of truth for LiveTickets color, type, grid, and components, but `packages/ui` still ships the default shadcn/ui neutral theme: generic grays, rounded corners, shadow tokens, a `Geist` font stack, and a dark-mode block the design explicitly rejects. Any screen built on top of it today would drift from the design language before the first page ships. The tokens and the shared primitives they drive need to be replaced now, before feature work starts consuming them.

## What Changes

- Replace the theme in `packages/ui/src/styles/globals.css` with the LiveTickets token set from DESIGN.md §15.1: paper/ink/red palette, semantic shadcn mapping, `--radius: 0rem`, all shadow tokens `none`, Archivo font stack, and `color-scheme: light`.
- **BREAKING** Remove the `.dark` token block, chart/sidebar tokens, and nonzero radius/shadow values. Light-only v1 is a design decision, not a missing feature.
- Add the palette to `@theme inline` so utilities resolve every role (`--color-paper`, `--color-brand-ink`, `--color-brand-red`, `--color-signal`, etc.).
- Add the design-system utilities the tokens require: the 4px spacing scale, the `.page-container` and `.grid-12` layout classes, type-scale tokens, and a `.tabular` numeric utility.
- Add the base primitives that DESIGN.md §15.4 assigns to `packages/ui`: Button, Input, Select, Checkbox, Dialog, Sheet, Tabs, Table, StatusLabel, Toast, and Separator, restyled to the design language (square corners, 1px hairlines, ink focus rings, no shadows).
- Update the existing baseline primitives (`button`, `card`, `dropdown-menu`) so they no longer depend on removed radius/shadow/dark tokens and match the new component specs.
- Load Archivo through `next/font/google` in `apps/web/src/app/layout.tsx` and expose `--font-archivo`, so the shared `font-sans` token resolves.
- Remove the smooth-scroll rule and the stale serif/monospace consumer tokens called out in DESIGN.md §15.8.

Out of scope: page-level components (EventRow, DateStamp, SeatMap, OrderSummary, TicketStub, etc. remain `apps/web` ownership), building any application screens, dark mode, a component showcase/storybook, and `apps/server` changes.

## Capabilities

### New Capabilities

None. The design-token and primitive foundation is an evolution of the existing `shared-ui` capability.

### Modified Capabilities

- `shared-ui`: The package's styling foundation changes from generic shadcn/ui defaults to the LiveTickets token system, and its baseline primitive set expands to the components DESIGN.md §15.4 assigns to the package, with new requirements for tokens, typography, layout utilities, and primitive behavior.
- `web-application`: The web app loads the Archivo variable font, exposes it to the shared theme, and stops shipping the smooth-scroll and off-system theme rules that conflict with the design language.

## Impact

- **`packages/ui`:** `src/styles/globals.css` (full theme replacement), new primitives under `src/components`, updates to `button.tsx`, `card.tsx`, `dropdown-menu.tsx`, and `package.json` if a primitive needs a new runtime dependency.
- **`apps/web`:** `src/app/layout.tsx` (Archivo via `next/font/google`), `src/app/globals.css` (remove smooth scroll), possibly `src/app/page.tsx` for a token/primitive smoke render.
- **Dependencies:** no new framework; any primitive-specific Radix package must already be reachable through the existing `radix-ui` dependency, otherwise add it to `packages/ui`.
- **Docs:** `packages/ui/README.md` and/or root README updated with the token and primitive inventory.
- **No API, database, or server impact.**
