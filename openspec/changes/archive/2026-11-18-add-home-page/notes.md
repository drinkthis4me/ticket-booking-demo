# Change Notes

## 1.1 Next.js 16 API review

Reviewed on 2026-11-18 before writing code.

Files consulted:

- `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/02-components/image.md`
- `apps/web/node_modules/next/dist/docs/01-app/03-api-reference/04-functions/generate-viewport.md`
- `apps/web/node_modules/next/dist/docs/01-app/01-getting-started/12-images.md`
- `apps/web/node_modules/next/dist/docs/01-app/01-getting-started/13-fonts.md`
- `apps/web/node_modules/next/dist/docs/01-app/01-getting-started/14-metadata-and-og-images.md`

Differences from the design's assumptions:

- `next/image` `priority` is deprecated in Next.js 16. The replacement is `preload`, which inserts a `<link>` in the document head. The hero passes `preload`; every other image stays lazy. Tests assert the preload flag only on the hero.
- `themeColor` is a field of the `viewport` export, not `metadata`. `layout.tsx` exports `viewport = { themeColor: "#FAFBFC" }`.
- `next/font/google` still supports variable weights. The existing `Archivo({ subsets: ["latin"], display: "swap", weight: "variable", variable: "--font-archivo" })` call matches the current guide and is kept.
- `next/image` with `fill` requires a positioned parent and a `sizes` value to generate a useful `srcset`. `MediaFrame` owns a `relative` element with a reserved aspect ratio and always passes `sizes`.

## 4.7 QA audit

Scanned `apps/web/src/app` and `apps/web/src/components` for `rounded|shadow|drop-shadow|backdrop-blur|gradient|dark:`. No rendered styling matches. The only hits anywhere are the shared theme's `--shadow-*: none` declarations and its "zero radius, no shadows" comment.

- **Zero radius:** no `rounded*` utility on the page or its components; every `--radius-*` token is `0rem`.
- **No elevation or effects:** no shadow, drop shadow, backdrop blur, gradient, or dark variant on any rendered element.
- **1px hairlines:** header bottom rule, category baseline, event-row dividers, trust-strip tops, and the footer legal rule are all `border-ash` at 1px.
- **Ink primary button:** "Browse events" is the primary Button variant, `bg-brand-ink` with paper text. No button uses a red fill.
- **Red budget and roles:** Brand Red appears only in the wordmark's "Tickets" half. Signal Ink appears only on "Low availability" and the newsletter error rule. No other red; well under 5% of the screen.
- **No middot metadata:** dates and venues are separated with commas, never middots.
- **No all-caps labels:** the uppercase `.type-micro` step is unused on this page; headings and labels are sentence case.
- **No arrow glyphs:** no `→`, `›`, or `»` characters or arrow icons.
- **No invented urgency:** the only availability copy comes from fixture data ("Low availability", "Sold out"), and the sold-out label stays Slate.
- **Fixed during the audit:** the newsletter error message used `text-red-wash`, which is a background token, as text on ink. It now uses paper text with a 2px Signal left rule, keeping red in the permitted error role.

## 5. Integration verification

- `pnpm typecheck` passed for all five workspace packages.
- `pnpm --filter @ticket-booking/web build` passed; `/` is statically prerendered. The emitted CSS contains `--color-brand-ink`, `.type-display-1`, `.grid-12`, `.page-container`, and `.no-scrollbar`.
- `pnpm lint` and `pnpm format` both pass. Lint fixes replaced `role="search"` forms with the semantic `<search>` element and the newsletter status paragraph with `<output>`.
- The existing dev server returned 200 for `/`, with the paper body background, Archivo on the H1, and the hero loading through `/_next/image`.
- Responsive checks at 320/360/768/1024/1440/1920 found no horizontal scroll. The hero is stacked at 320/360, 4/4 at 768, and 5/7 from 1024. Cards render 1/2/3-up, rows are 80/88px, category tabs overflow below 768, footer groups are 1/2/4-up, and the wide/compact headers swap at 768.
- Keyboard checks: tab order follows visual order; category tabs show a 2px ink ring at +2px offset and rows show the inset 2px ring at -2px; both compact sheets trap focus and return it to the Menu or Search events trigger on Escape; the newsletter form validates and confirms using only typed input and Enter.
- Focus-ring fix found during keyboard verification: `outline-none` sets `--tw-outline-style: none`, which cancels `focus-visible:outline-2`. Removed it from the home-page links, inputs, buttons, and the shared Button variants.
