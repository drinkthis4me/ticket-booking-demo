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

## Source-only (no build)

`packages/ui` ships TypeScript/TSX and CSS directly. It has no `build` script and emits no `dist` directory. Consumers add the package to Next.js `transpilePackages` and TypeScript resolves it through the package `exports` with `moduleResolution: "Bundler"`.

## Adding components

Run the shadcn CLI from the repository root, targeting the web app. Both `components.json` files route UI primitives into `packages/ui` and keep app-only components in `apps/web`.

```bash
pnpm dlx shadcn@latest add <component> -c apps/web
```

Review the generated diff: components should land in `packages/ui/src/components`, import `@ticket-booking/ui/*` entry points (not `@/` or internal source paths), and any runtime dependencies they introduce belong in `packages/ui/package.json`.
