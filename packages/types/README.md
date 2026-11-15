# @ticket-booking/types

Private shared contract package for the workspace. It owns the Zod schemas and inferred TypeScript types used by the NestJS server and the Next.js web app. Consumers import everything from the package root; no deep imports are supported.

## Usage

```ts
import { bookingSummarySchema, createUserSchema } from "@ticket-booking/types";
import type { BookingSummary, CreateUserDto } from "@ticket-booking/types";
```

## Bundled build

The package is bundled by [tsdown](https://tsdown.dev) from `src/index.ts`. `pnpm build` regenerates `dist` with:

- `index.js` — the single ESM bundle
- `index.js.map` — bundle source map
- `index.d.ts` — the bundled declaration file
- `index.d.ts.map` — declaration source map

`clean: true` clears the previous output first, so removed source modules never leave stale files behind. `zod` stays external and remains a normal runtime dependency; it is not inlined into the bundle. `package.json` keeps `main`, `types`, and `exports` pointing at `dist/index.js` and `dist/index.d.ts`.

## Type checking

`tsdown` owns emit. `tsconfig.json` is type-check-only (`noEmit: true`) and has no `rootDir`/`outDir`, so `tsc` validates types without writing to `dist`. It also enables `isolatedDeclarations`, which lets tsdown emit declarations with its fast oxc transformer; exported schemas therefore carry explicit `z.Zod*` annotations. Source uses extensionless relative imports, resolved by `moduleResolution: "Bundler"` during type checking and by Rolldown during bundling.

## Commands

Run from the package directory or with a workspace filter:

```bash
pnpm --filter @ticket-booking/types build      # bundle dist with tsdown
pnpm --filter @ticket-booking/types typecheck  # tsc --noEmit only
pnpm --filter @ticket-booking/types test       # vitest schema suite
```

The root `pnpm build`, `pnpm typecheck`, and `pnpm test` commands include this package through Turborepo.
