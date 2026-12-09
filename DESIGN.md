# LiveTickets Design Specification

Version 2.0. November 2026. Consumer web.

LiveTickets is a consumer ticket marketplace for live events: concerts, comedy, theater, sports, and festivals, sold as the official box office. This document defines the visual language and the shape of every consumer surface. It replaces the earlier discovery-only specification and reconciles with the tokens already shipped in `packages/ui/src/styles/globals.css`.

`apps/web/DESIGN.md` remains the long-form blueprint for seat selection, checkout, the waiting room, and admin. It must not diverge from the tokens, type scale, or rules here; where it does, this document wins for language-level decisions.

---

## 1. Direction

Swiss International Typographic Style applied to box-office material: the season program, the seating chart, the ticket stub. Not an editorial magazine, not a deal site, not a dashboard with a hero image.

**Three decisions define every screen.**

1. **Paper, ink, one signal.** Cool paper, logo navy for text and actions, logo red for live inventory, scarcity, expiry, and failure. Red is never decoration and never a primary button fill.
2. **Type is the structure.** Archivo, set tight, on an asymmetric grid. Hierarchy comes from scale, weight, and space — not from badges, boxes, or color.
3. **Ledger, not cards.** Browsing is a ruled list. Photography is evidence, not wallpaper. Radius is zero, borders are one pixel, shadows are none.

**The signature pair** is the date stamp and the all-in price. A date tells you whether you can go; a price tells you whether you will. Both appear on every event surface, and both are set in tabular figures so columns never wobble.

**The audience** is 22–45, buying on a phone in the evening, often for a show days away. Mobile is the primary canvas. The desk experience is a wider version of the same page, not a different product.

**What success looks like:** a listing is scannable without its photo; the seat map is usable at 360px; the price on the confirmation equals the first price shown.

---

## 2. Principles

1. **The grid carries the page.** Every element sits on a 4px unit and a column. Asymmetry is intentional (5/7, 7/5, 8/4). Centering is reserved for the waiting room.
2. **Hierarchy comes from scale, weight, and space.** If a heading needs a colored bar to be noticed, it is the wrong size.
3. **One accent, spent carefully.** Red occupies no more than 5% of any screen and has a fixed list of jobs.
4. **Price is a promise.** The first price shown for a seat is the total for that seat. Fees are itemized at checkout but never added to the quoted total.
5. **The seat is the decision.** The seat map and order summary receive more care than the homepage. Everything else supports them.
6. **Calm at commitment.** Keep seat selection calm and reversible. Once a hold is created at checkout, remove choices, motion, and noise. In a healthy checkout the only red is the hold timer when it warns.
7. **Show real inventory.** Sold-out shows stay listed. Low availability is labeled from data. Empty shelves are never faked.

---

## 3. Avoid

These are rejected patterns, not preferences. If a screen needs one of them, redesign the screen.

| Rejected                                                                        | Why                                                               |
| ------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| Cream or beige backgrounds with serif display type                              | Reads as lifestyle editorial, not box office                      |
| Near-black canvas with an acid accent                                           | Reads as a developer tool                                         |
| Rounded cards, pills, soft shadows, glass panels                                | Flattens hierarchy and looks like SaaS                            |
| Gradients, glows, blurred backdrops, duotone images                             | Adds mood where the event should provide it                       |
| Numbered eyebrows above headings (`01 / DISCOVER`)                              | Decoration disguised as structure; sections are not a sequence    |
| Uppercase tracked labels, mono for dates, prices, or metadata                   | Costume Swiss, not Swiss. One grotesque sets nearly everything    |
| Autoplay carousels, scroll reveals, parallax, image zoom, confetti              | Motion must answer a person's action, not perform at them         |
| Filled red primary buttons                                                      | White on brand red measures 3.46:1 and fails AA for button labels |
| Countdown theater, "only 3 left!" without inventory data, struck-through prices | Manufactured urgency is a trust failure                           |
| Card inside card, bordered panel inside bordered card                           | Two containment levels is the maximum; prefer a rule or space     |
| Icon rows where a definition list works                                         | Icons repeat what the label already says                          |
| Skeleton shimmer                                                                | A static, correctly sized placeholder is calmer and cheaper       |

---

## 4. Logo and wordmark

There is no separate symbol. The wordmark is the mark.

| Property     | Specification                                                  |
| ------------ | -------------------------------------------------------------- |
| Construction | "LiveTickets" in Archivo 700, tracking `-0.035em`              |
| Color        | "Live" in Brand Ink, "Tickets" in Brand Red                    |
| Minimum size | 20px type, about 96px wide. Below that use the ink-only lockup |
| Clear space  | Cap height of the "L" on all sides, minimum 12px               |
| Header       | 20px compact, 24px from `md`                                   |
| On ink       | All-paper wordmark. Never two-tone on navy                     |
| Ink-only use | Print, favicon, co-branding, red backgrounds                   |

- The wordmark is exempt from text contrast rules; the 20px minimum keeps the red readable.
- No tagline, outline, shadow, gradient, or added spacing between the two words.
- The whole lockup links home. It is not underlined on hover.
- Never reuse Brand Red for running text. Body-sized red uses Signal Ink (`#BE241D`).
- Favicon: 32px ink square with a paper "LT" in Archivo 700; at 16px, the "L" alone.

---

## 5. Color

Values are authored in OKLCH. Hex is for tooling and fallback.

### 5.1 Palette

| Token           | OKLCH                         | Hex       | Role                                            |
| --------------- | ----------------------------- | --------- | ----------------------------------------------- |
| `--paper`       | `oklch(0.987 0.002 247)`      | `#FAFBFC` | Page background                                 |
| `--white`       | `oklch(1 0 0)`                | `#FFFFFF` | Panels, inputs, ticket surface                  |
| `--concrete`    | `oklch(0.945 0.004 247)`      | `#EBEDEF` | Section bands, hover, disabled fill             |
| `--ash`         | `oklch(0.86 0.008 247)`       | `#CDD2D6` | Structural hairlines and dividers               |
| `--line-strong` | `oklch(0.64 0.01 247)`        | `#858D95` | Borders of interactive controls                 |
| `--slate`       | `oklch(0.48 0.02 247)`        | `#555F69` | Secondary text, metadata                        |
| `--brand-ink`   | `oklch(0.2889 0.0619 247.56)` | `#0D2D48` | Primary text, primary actions, inverse surfaces |
| `--ink-hover`   | `oklch(0.36 0.055 247.56)`    | `#244059` | Primary action hover                            |
| `--ink-active`  | `oklch(0.24 0.055 247.56)`    | `#052138` | Primary action active                           |
| `--mist`        | `oklch(0.78 0.02 247)`        | `#AEB9C4` | Secondary text on ink surfaces                  |
| `--brand-red`   | `oklch(0.6546 0.1899 28.58)`  | `#EE5648` | Signal red: rules, marks, held-seat hatch       |
| `--signal`      | `oklch(0.52 0.19 28.58)`      | `#BE241D` | Red text, errors, destructive controls          |
| `--red-wash`    | `oklch(0.94 0.03 28.58)`      | `#FFE4E0` | Error field fill, error summary                 |

**No third hue.** The logo supplies red and navy; everything else is paper, white, or a cool neutral on hue 247. The palette gains a deeper red step (`--signal`) only because text-sized red on paper needs 4.5:1, which the logo red cannot reach.

Surfaces run roughly 85% paper and white, 10% concrete and ash, and at most 5% red.

### 5.2 Contrast

| Pair                   | Ratio   | Use                                       |
| ---------------------- | ------- | ----------------------------------------- |
| Brand Ink on Paper     | 13.61:1 | Body, headings                            |
| Brand Ink on White     | 14.13:1 | Panels, tickets                           |
| Slate on Paper         | 6.28:1  | Secondary text, metadata                  |
| Signal Ink on Paper    | 5.85:1  | Red text, errors                          |
| Signal Ink on Red Wash | 5.04:1  | Inline error text                         |
| Paper on Brand Ink     | 13.61:1 | Primary buttons, footer                   |
| Mist on Brand Ink      | 7.08:1  | Footer links, inverse secondary text      |
| Brand Red on Paper     | 3.34:1  | Graphics and type ≥24px, or ≥18.66px bold |
| Brand Ink on Brand Red | 4.08:1  | Large type only; not used in v1           |
| Ash on Paper           | 1.47:1  | Decorative dividers only                  |
| Line Strong on Paper   | 3.23:1  | Control borders                           |

Rules:

- Text below 24px never uses Brand Red on a light surface. Use Signal Ink.
- Paper text is never placed on Brand Red below 24px bold.
- Control borders use `--line-strong`, not `--ash`, because 3:1 is required against the surrounding surface.
- Sold out is Slate. Red means act now or something failed, never gone.
- Focus rings are ink. Links never use red underlines.
- Text selection: Red Wash background, Brand Ink text.

### 5.3 What red may do

| Allowed                                                  | Not allowed                                |
| -------------------------------------------------------- | ------------------------------------------ |
| The "Tickets" half of the wordmark                       | Primary button fills                       |
| A 2px rule on an expiring hold or the ticket stub header | Section backgrounds                        |
| 45° hatch on seats held by others                        | Decorative shapes                          |
| Error text, borders, field fill, summary, error actions  | Sold-out labels                            |
| "Low availability" text                                  | Prices, except a lost seat inside an error |
| Numerals at 24px or above                                | Decorative icons                           |

### 5.4 Dark mode

Not in v1. The token file is light-only. Ink surfaces — footer, primary buttons, stage bar — are local components, not a theme. Photography, dense availability grids, and fee tables need one stable contrast environment; a second palette doubles QA for no user benefit here.

---

## 6. Typography

### 6.1 Family

**Archivo** (Google Fonts, variable, OFL) for display, interface, and body. Weights 400, 500, 600, 700. No italics in product UI.

```
--font-sans: var(--font-archivo), "Helvetica Neue", Helvetica, Arial, sans-serif;
```

Archivo is chosen over a UI-neutral face because its closed apertures and horizontal terminals hold their shape at 96px and at 10px. That range is the whole page: a poster-scale headline above a 12px fee note. Pairing a separate display and text family would add a second voice to a product that needs one.

Do not fall back to `system-ui`; Segoe UI and the default Android face break the grotesque geometry the grid depends on. Load via `next/font/google`, Latin subset, `display: swap`, one variable file. Standard ligatures on, kerning normal.

**No monospace family.** Seat codes, order numbers, and prices use tabular lining figures in Archivo. Mono for small labels is a software-interface tell, and a seat code is no less legible in the product's own typeface.

### 6.2 Scale

Sizes are px at a 16px root. Compact is below 768, medium 768–1023, wide 1024 and up.

| Token       | Compact | Medium | Wide | Weight | Line height | Tracking | Use                                   |
| ----------- | ------- | ------ | ---- | ------ | ----------- | -------- | ------------------------------------- |
| `display-1` | 40      | 64     | 96   | 700    | 0.92        | -0.04em  | Home hero only                        |
| `display-2` | 32      | 44     | 64   | 700    | 0.95        | -0.035em | Event title, page title, confirmation |
| `display-3` | 24      | 32     | 40   | 700    | 1.05        | -0.03em  | Section headings                      |
| `title-1`   | 20      | 22     | 24   | 600    | 1.2         | -0.015em | Event row and card titles             |
| `title-2`   | 18      | 18     | 20   | 600    | 1.25        | -0.01em  | Summary headers, subsections          |
| `body-lg`   | 18      | 18     | 18   | 400    | 1.5         | 0        | Intro copy, event date line           |
| `body`      | 16      | 16     | 16   | 400    | 1.55        | 0        | Default                               |
| `small`     | 14      | 14     | 14   | 400    | 1.45        | 0        | Metadata, navigation, table cells     |
| `caption`   | 12      | 12     | 12   | 500    | 1.35        | 0.005em  | Field labels, fee notes, status       |
| `price`     | 28      | 32     | 40   | 600    | 1.0         | -0.02em  | Hero price, totals                    |
| `micro`     | 10      | 10     | 10   | 600    | 1.2         | 0.09em   | Ticket microprint only                |

`type-*` classes in `packages/ui` implement this table. Do not produce one-off font sizes.

### 6.3 Typesetting rules

- Body copy measures 60–72 characters; use `max-width: 68ch`. Intro copy caps at 52ch.
- Headings measure 12–20 characters at display sizes. A title that needs three lines at 96px belongs at `display-2`.
- Sentence case for all interface copy: headings, buttons, tabs, labels, status. Event and venue names keep their official capitalization.
- No all-caps labels. The only uppercase in the product is ticket microprint, where it belongs to printed ticket stock.
- Never use letter-spacing to make small text look designed. Tracking is for display type and microprint.
- All numerals that can appear in a column — prices, totals, timers, seat numbers, dates in lists — use `font-variant-numeric: tabular-nums lining-nums` (`.tabular`). Proportional figures elsewhere.
- Prices read `$64`, not `$64.00`, except order totals and line items. The currency symbol attaches with no space.
- Links are Brand Ink with a 1px underline at 3px offset; hover thickens to 2px. No color shift, no visited state, never red.
- Never truncate a date or a price. Event titles clamp at two lines; venue names at one.
- No justified text, centered paragraphs, drop caps, text shadows, or gradient text.

### 6.4 Date and time

| Context                | Format                                                                       |
| ---------------------- | ---------------------------------------------------------------------------- |
| Rows, cards, summaries | `Sat, Mar 13`; include the year for past events and dates over 12 months out |
| Date stamp             | `Sat` over `Mar 13`, stacked, 12px                                           |
| Event detail, ticket   | `Saturday, March 13, 2027, 8:00 PM ET`                                       |
| Doors                  | `Doors 7:00 PM` on its own line                                              |
| Admin                  | `2027-03-13 20:00 ET`                                                        |

Use the venue's timezone abbreviation. Do not join metadata with middots; use commas, line breaks, or separate cells.

---

## 7. Grid and spacing

### 7.1 Spacing scale

Base unit: 4px. These steps only.

| Step | px  | Use                                |
| ---- | --- | ---------------------------------- |
| 0.5  | 2   | Rule offsets, icon nudges          |
| 1    | 4   | Label to value, icon to text       |
| 2    | 8   | Inline groups, label gap           |
| 3    | 12  | Input inner gap, chip padding      |
| 4    | 16  | Default component padding          |
| 6    | 24  | Component to component             |
| 8    | 32  | Group separation, page top padding |
| 12   | 48  | Subsection, mobile section gap     |
| 16   | 64  | Section gap on compact and medium  |
| 24   | 96  | Section gap on wide                |
| 32   | 128 | Hero breathing room, page bottom   |

No 20px, 28px, or 36px spacing. Component dimensions — button heights, row heights, seat squares — are specified separately and do not extend the scale.

### 7.2 Breakpoints and responsive grid

Three breakpoints, matching Tailwind defaults. No custom breakpoints.

| Name    | Range    | Columns | Outer margin | Gutter | Content width |
| ------- | -------- | ------- | ------------ | ------ | ------------- |
| Compact | 0–767    | 4       | 16           | 16     | Fluid         |
| Medium  | 768–1023 | 8       | 32           | 24     | Fluid to 960  |
| Wide    | ≥1024    | 12      | 32           | 24     | Max 1344      |

The container is `max-width: 1408px` with 32px inline padding, so the content box tops out at 1344px and margins reach 48px on a 1440px viewport. Classes: `.page-container` and `.grid-12`.

Column spans:

| Layout                   | Wide       | Medium     | Compact                        |
| ------------------------ | ---------- | ---------- | ------------------------------ |
| Home hero copy / media   | 5 / 7      | 4 / 4      | Stacked                        |
| Browse filters / results | 3 / 9      | 3 / 5      | Filters in sheet, results full |
| Event media / details    | 7 / 5      | 4 / 4      | Stacked                        |
| Seat map / summary       | 8 / 4      | 5 / 3      | Map full, summary sheet        |
| Checkout form / summary  | 7 / 5      | 5 / 3      | Stacked                        |
| Ticket stub / details    | 6 / 6      | 4 / 4      | Stacked                        |
| Just announced cards     | 3 × 4 cols | 2 × 4 cols | 1 × 4 cols                     |
| Footer groups            | 4 × 3 cols | 2 × 4 cols | Stacked                        |

### 7.3 Layout

```
Wide page, 12 columns, 24px gutters:

| 1  2  3  4  5  6  7  8  9 10 11 12 |
|← copy 5 →|        media 7         |
|← rail 3 →|←———— results 9 ——————→|
|←—— map 8 ——→|←— summary 4 —→|
|←—— form 7 ——→|←— summary 5 —→|
```

- Content is flush left on one baseline. Nothing floats outside the grid except full-width bands whose content still respects the container.
- Images stay inside the grid. Asymmetry comes from span ratios, not bleed.
- Sticky: header at 56px compact and 64px wide; order summary at `top: 80px` on wide; bottom action bar 64px plus safe-area inset on compact.
- Sections separate with space and, for lists, one 1px top rule. Never draw a rule above and below the same block.
- Maximum two levels of bordered containment. A bordered panel inside a bordered card is a bug.
- Rows are 88px on wide and 80px on compact. Admin tables are the only dense surface.

### 7.4 Vertical rhythm

| Relationship           | Compact | Wide    |
| ---------------------- | ------- | ------- |
| Header to page title   | 32      | 48      |
| Page title to content  | 24      | 32      |
| Section to section     | 64      | 96      |
| Heading to body        | 12      | 16      |
| Paragraph to paragraph | 24      | 24      |
| List row height        | 80      | 88      |
| Footer top / bottom    | 48 / 48 | 64 / 48 |

### 7.5 Alignment

- Left aligned, ragged right, everywhere. Right-align prices, totals, numeric columns, and order numbers.
- Only the waiting room centers. Dialogs center in the viewport but keep their content left-aligned.
- Labels sit above values. Never right-align form labels.
- Buttons align to the text block they belong to, never floated against an unrelated edge.

---

## 8. Surfaces

**Radius: 0.** Every rectangle: buttons, inputs, images, dialogs, seat squares, QR frames. There are no exceptions and no "friendly" 2px. The one dashed line in the product is the ticket perforation; that is a line style, not a radius.

**Borders: 1px.** `--ash` for structural hairlines, `--line-strong` for controls, `--brand-ink` for the selected or active emphasis, 2px for focus. Never 3px, never doubled.

**Shadows: none.** Every `--shadow-*` token is `none` and no shadow utilities are used. No `drop-shadow` filters. Elevation is expressed by:

- an ink overlay at 48% opacity with no blur, or
- a paper panel with a 1px ink border, or
- a sheet anchored to the viewport edge.

| Layer                   | z   |
| ----------------------- | --- |
| Sticky summary          | 10  |
| Header                  | 20  |
| Dropdown / autocomplete | 30  |
| Sheet / dialog          | 40  |
| Toast                   | 50  |

Popovers and autocomplete: white, 1px ink border, no offset shadow. Dialogs: full-screen sheet below 768, centered panel with 1px ink border at 768 and above, max 560px, 24px padding, ink backdrop at 48% with no blur. The search dialog follows the same rule.

The sticky header has a 1px bottom rule and an opaque paper surface. No blur, transparency, or shadow on scroll.

---

## 9. Imagery and icons

### 9.1 Photography

Images are content. They show the artist, the room, or the work — never lifestyle staging.

| Slot           | Ratio                           | Treatment                  |
| -------------- | ------------------------------- | -------------------------- |
| Home hero      | 4:3 compact, 16:9 from `md`     | `object-cover`, no overlay |
| Event detail   | 3:2                             | `object-cover`             |
| Editorial card | 3:2                             | `object-cover`             |
| Row thumbnail  | 1:1, 120px wide / 100px compact | `object-cover`             |

- No text over images. Captions and dates sit below on paper.
- No gradients, duotones, washes, rounded corners, borders, or shadows on images.
- No hover zoom, parallax, or Ken Burns.
- Sold-out shows keep their image; the status text does the work. Never desaturate, which misrepresents the event.
- Faces stay in the upper third of a 3:2 crop. Focal point is set per image.
- Hero image priority-loads. Everything else lazy-loads with a reserved ratio.
- Missing image: Concrete field with the date stamp in Brand Ink, bottom-left. No icon, no illustration.
- Alt text names the subject: "Mira Sol performing under blue stage light." A thumbnail beside the event title uses `alt=""`.
- Use licensed images only.

### 9.2 Icons

- 1.5px stroke, geometric, square terminals, 20px default, 16px inline, 24px in navigation.
- Functional only: search, calendar, map pin, clock, chevron, close, plus, minus, wheelchair, ticket, menu, back, check, alert.
- No decorative icons, no icon per heading, no emoji, no flags.
- Icon-only controls need a 44px target on compact and an `aria-label`.
- No arrow glyph appended to link text. A back link may use a left arrow icon.

---

## 10. Motion

Motion confirms an action or explains a change. It never performs.

| Interaction          | Duration             | Easing                       | Notes                            |
| -------------------- | -------------------- | ---------------------------- | -------------------------------- |
| Button hover / press | 120ms                | `cubic-bezier(0.2, 0, 0, 1)` | Background and underline only    |
| Seat state change    | 120ms                | same                         | Fill and border only             |
| Menu, sheet, dialog  | 240ms                | same                         | Opacity and translate, no spring |
| Toast                | 200ms in / 160ms out | same                         | No bounce                        |
| Hold timer rule      | 1s linear            | —                            | Width only                       |
| Page transitions     | none                 | —                            | —                                |

- No entrance animations, section reveals, scroll effects, skeleton shimmer, or auto-rotating carousels.
- Live seat updates change only the affected seat. Never flash or rebuild the map.
- Hover changes background, underline, or border color. No transforms, no scale, no image movement.
- `prefers-reduced-motion: reduce`: every duration becomes 0ms, no progress animation, no smooth scrolling. Timer text and live announcements still update.
- Default `scroll-behavior: auto`.

---

## 11. Components

### 11.1 Buttons

| Size   | Height | Padding x | Type     | Use                                      |
| ------ | ------ | --------- | -------- | ---------------------------------------- |
| Large  | 48     | 24        | 16 / 500 | Primary page actions, mobile sticky bars |
| Medium | 40     | 16        | 14 / 500 | Default                                  |
| Small  | 32     | 12        | 12 / 500 | Summary and table actions only           |

All buttons: radius 0, 1px border (transparent when unfilled), sentence case, no gradient, no arrow.

| Variant     | Default                               | Hover         | Active                | Disabled                              |
| ----------- | ------------------------------------- | ------------- | --------------------- | ------------------------------------- |
| Primary     | Ink fill, paper text                  | `#244059`     | `#052138`             | Concrete fill, Slate text, Ash border |
| Secondary   | Paper fill, 1px ink border, ink text  | Concrete fill | Ash fill              | Same as primary                       |
| Tertiary    | Text, 1px underline offset 3px        | 2px underline | Ink pressed           | Slate, no underline                   |
| Destructive | Paper, 1px Signal border, Signal text | Red Wash fill | Red Wash + ink border | Concrete, Slate                       |

- Primary is always ink. Red is never a button fill.
- Compact checkout and hold actions are full-width. The event CTA pairs the from-price on the left with the button on the right.
- Loading: replace the label with a present participle ("Holding seats…"), keep the width, set `aria-busy="true"`, no spinner.
- Focus: 2px ink outline at 2px offset. On ink, 2px paper outline. Never remove it.
- Icons inside buttons only when they carry meaning (Map, Add to calendar).

### 11.2 Links and text actions

Ink text, 1px underline at 3px offset, hover 2px. No color change. Inline actions ("Remove", "Clear filters") use the same treatment at 12–14px. Back links use a 16px left arrow and `small` type, on the breadcrumb baseline.

### 11.3 Form controls

| Element      | Specification                                                         |
| ------------ | --------------------------------------------------------------------- |
| Input height | 48px (44 minimum on compact)                                          |
| Border       | 1px `--line-strong` at rest                                           |
| Focus        | 2px ink outline, `outline-offset: -2px`, border unchanged             |
| Error        | 1px Signal border, Red Wash fill, 12px Signal message, `aria-invalid` |
| Disabled     | Concrete fill, Slate text, Ash border                                 |
| Label        | 12/500 ink above the field, 8px gap, always visible                   |
| Helper       | 12 Slate below, 4px gap                                               |
| Placeholder  | Example format only; never the label                                  |

- No floating labels, no placeholder-only fields, no rounded corners.
- Textarea minimum height 96px.
- Select: native, 16px chevron, 1px `--line-strong`. No custom listbox for simple choices.
- Checkbox: 16px square, 1px `--line-strong`; checked is an ink fill with a paper check. The whole row is a 44px target.
- Validation runs on blur. On submit, render an error summary above the form with links to each field and move focus to it.
- The demo notice sits above the form: 12px Slate in a 1px dashed Ash frame, "Demo checkout. No real payment is taken."

### 11.4 Search

- The header has no search field. One search control sits before the account menu: a 44px icon-only button below `lg`, and an icon with the label "Search" at `lg` and above. Both open the same dialog. The label appears by breakpoint, not as an animated expansion.
- The search dialog follows the standard dialog sizing: a full-screen sheet below 768, and a centered panel with a 1px ink border, max 560px and 24px padding at 768 and above. Content stays left-aligned: `Search events` title, a 12px Slate description, the visible 12px label "Search events, artists, venues" above one 48px input, then a primary Search button and a Cancel text action. A close icon sits top-right. Ink backdrop at 48%, no blur, no shadow, radius 0.
- The input is focused when the dialog opens. Escape and Cancel close it and return focus to the trigger.
- Submitting navigates to `/events?search=<encoded terms>`. An empty query goes to `/events`, not to an error. This is a fresh search, so it drops stale category, city, and date filters; the `/events` field refines the current results instead.
- Browse owns the only persistent field: one 48px field and a separate 48px primary Search button, 8px apart, prefilled from `?search=`. No attached input group.
- No typeahead or inline suggestions in v1. Searching is one explicit submit; the applied query is reported by the results title and its removable chip.

### 11.5 Tabs and filters

**Category tabs** are links, not a carousel: 14/500, 12px bottom padding, 1px Ash baseline across the row; the active tab carries a 2px ink underline at -1px. Counts in Slate, tabular, in parentheses: `Concerts (128)`. No pills, no filled backgrounds. Below `md` the row scrolls horizontally without a visible scrollbar; every tab remains keyboard reachable and no control hides behind a second tap.

**Filter rail** on wide: 3 columns, sticky at 80px. Groups are City, Date, Price, Venue, Accessibility. Label 12/500 ink, 8px gap, control 40px. "Clear all" is a text action at the top right.

**Filters on compact:** a 48px outlined "Filters (2)" button opens a bottom sheet with 48px controls and a sticky primary "Apply filters". The count reflects applied filters.

**Active filters:** 32px high, paper, 1px Ash border, 12/500, text plus a 16px close icon in a 24px target. Chips exist only for filters that are applied.

**Sort:** native select, 40px, label "Sort" above. Date, price low to high, price high to low.

### 11.6 Price and availability

```
From $64
incl. fees
```

- Price 16/600 on rows, 28–40/600 in the event hero, tabular. "From" and "incl. fees" are 12/500 Slate.
- All prices are all-in. A $64 seat costs $64. Fees are itemized at checkout for disclosure but never raise the total.
- Show "From" only when more than one price exists; the home catalog exposes a starting price, so its rows and cards show "From" whenever one is published.
- Never animate a price. No struck-through prices, no was/now, no resale markup language.

**Availability** is text first, 12/500, no pill:

| State           | Style       | Copy                                 |
| --------------- | ----------- | ------------------------------------ |
| Available       | Slate       | `Available` (often omitted in lists) |
| Low             | Signal text | `Low availability`                   |
| Sold out        | Slate       | `Sold out`                           |
| Not yet on sale | Ink         | `On sale Mar 1`                      |
| Held by you     | Ink         | `Held`                               |
| Held by others  | Slate       | `On hold`                            |

Low availability requires an inventory threshold from the API (≤10% of section capacity). Never hard-code urgency.

### 11.7 Event row (signature component)

```
┌──────────────────────────────────────────────────────────────────────┐
│ [100]           Mira Sol: Night Bloom Tour              $64          │
│                 Meridian Theatre, Washington, DC        incl. fees   │
│                 Sat, Mar 13                                          │
│                 Low availability                                     │
└──────────────────────────────────────────────────────────────────────┘
```

- One 1px Ash top rule per row, with a 16px vertical gap between rows; the list container supplies the bottom rule. No card borders.
- Thumbnail 100px square, 16px gap; 120px square from `md`. Date stamp is a one-line 12/500 Slate tabular label ("Sat, Mar 13") under the venue line.
- Title 20/600, two lines maximum. Venue and city 14 Slate, one line.
- Availability sits below the venue at every breakpoint so the price column stays clean.
- Price column right-aligned, 120px, 16/600 with a 12px "incl. fees" note.
- The whole row is one link. Hover: Concrete background and title underline. Focus: inset 2px ink outline. No chevron, no transform.
- Compact: 100px thumbnail, date stamp under venue, price right-aligned; minimum row height 100px compact / 120px wide (the row grows to fit a two-line title).

The date stamp repeats in booking history and order summaries. The ticket itself uses the full date. This is the most repeated object in the product; treat changes to it as system changes.

### 11.8 Event card (editorial only)

Used for "Just announced" and venue pages. Never for browse results.

- No outer border, shadow, radius, or tint.
- Image 3:2, 16px gap, date 12/500 Slate, title 20/600 two lines, venue 14 Slate. Price 16/600 when published; omit the block when no price exists.
- Hover underlines the title only. No image zoom.
- Grid: 3-up wide, 2-up medium, 1-up compact.

### 11.9 Seat map

The seat map is the product. It gets the page.

**Frame.** Map in 8 columns, order summary in 4. Stage bar 32px, ink fill, paper "Stage" 12/600, full map width at the top. Sections are rectangles or simple trapezoids around a rectangular stage; no curved theater illustrations. Aisles are 16px paper gaps. Section labels 12/600 ink.

**Seats.** 20px squares at 100% zoom, 4px gap, 24px hit area via 2px transparent padding. Hit areas never overlap; list view provides 44px rows. States are never color alone:

| State                | Fill                        | Border                   | Mark            | Accessible name                            |
| -------------------- | --------------------------- | ------------------------ | --------------- | ------------------------------------------ |
| Available            | White                       | 1px Ash                  | None            | "Balcony C, row C, seat 4, $64, available" |
| Selected             | Ink                         | 1px Ink                  | 8px paper check | "… selected"                               |
| Held by others       | Red Wash, 45° 1px red hatch | 1px Ash                  | None            | "… on hold"                                |
| Sold                 | Concrete                    | 1px Ash                  | None            | "… sold"                                   |
| Accessible available | White                       | 1px Ink                  | 12px wheelchair | "… accessible, available"                  |
| Not for sale         | Concrete                    | 1px Ash, 45° Slate hatch | None            | "… not for sale"                           |

- Legend below the map: 16px swatch plus 12/500 label, wrapping, never scrolling sideways.
- Seat numbers appear at zoom ≥150% or in the summary. Nothing essential lives only in a tooltip.
- Selected seats are always listed in the summary with section, row, and seat.
- Zoom: 40px square buttons on wide, 44px on compact, ink 1px borders, a tabular "100%" readout, and reset. 100–250% by buttons, wheel, and pinch. No rotation.
- Compact: map full width and pannable; the cart is a bottom sheet. No timer is shown during selection. On checkout, the hold timer stays in the header.
- Map background white, 1px Ash frame, no radius, no shadow. The summary is the only ink-bordered panel on the page.

**Interaction**

1. Selecting seats is local cart state until "Continue to payment" is pressed. No server-side hold and no countdown run during selection.
2. "Continue to payment" creates the hold atomically on the server. Only after the hold is confirmed does the flow move to checkout and the 10-minute checkout timer start.
3. If any seat is lost at reserve time, the whole hold fails, the lost seats are named inline, and the cart stays open with the lost seats removed. Never silently substitute seats.
4. Removing a cart seat is local and immediate with a toast. After a hold exists on checkout, seats can only change by returning to seat selection while the hold is live.
5. Maximum 8 seats per order; at 8, further selection is disabled and the reason is stated.

**Live updates.** SSE changes seat states in place over 120ms, no flashing. If a cart seat is taken, mark it unavailable, remove it from the cart, announce "Balcony C, row C, seat 4 was just taken. We removed it from your cart.", and keep the rest.

**Keyboard and list view.** A "List view" toggle reveals a table: Section, Row, Seat, Price, Availability, Select. Rows 44px with real buttons. The map supports arrow-key movement, Enter or Space to select, plus and minus to zoom, Escape to exit zoom. Provide a "Skip seat map" link. Seats are buttons with `aria-pressed`; the list view is the guaranteed accessible path.

**Checkout hold timer.** The timer appears only after reserve/checkout creates a hold. "Seats held for 9:42", 14/600 tabular, appears in the checkout summary and in the checkout header on compact. A 2px ink rule sits under the label and shortens with time. Under 2:00, rule and text switch to Signal. No pulsing. Announce at 5:00, 2:00, 1:00, and 0:30 through a polite live region; the visual count updates every second without announcements. At zero: "Your hold expired. The seats went back on sale." with "Select seats again".

### 11.10 Order summary and cart panel

- One bordered panel, 1px ink on white, 24px padding, sticky at 80px on wide. The ink border marks the active order; supporting panels use Ash.
- Order: event title (`title-2`), date and venue (`small`), 1px rule, seat list with "Remove" actions, 1px rule, line items, total (`price`, tabular), trust line "Fees are included in the price you saw." (`caption` Slate), primary action.
- Selection cart shows "2 × $64" and "Fees included", no timer, and the primary action "Continue to payment" (disabled when empty or when a cart seat is unavailable).
- Checkout itemizes face value, service fee, and facility fee without changing the total, shows the hold timer, and uses the exact "Pay $128.00" action.
- Compact: collapsed bottom sheet at 88px with total and primary action visible; expanding reveals seats and lines. Dismissible during selection; not dismissible on checkout while seats are held.
- No shadow, no radius.

### 11.11 Alerts, toasts, and status

**Inline alert:** Red Wash for errors, paper for information; 1px border in Signal or Ink, a 2px left rule in the same color, 16px padding, title 14/600, body 14, optional action. No icon required.

**Toast:** white, 1px ink border, 16px padding, bottom-left on wide, above the bottom bar on compact. Success dismisses at 6s; errors persist. `role="status"` for success, `role="alert"` for errors. Pause on hover and focus. No shadow, no slide-in bounce.

Status is always text first. No dot-only indicators.

### 11.12 Ticket stub

```
┌──────────────────────────────────────────────┐
│ 2px brand red rule                           │
│ Mira Sol: Night Bloom Tour         LT-7F3K9Q │
│ Saturday, March 13, 2027, 8:00 PM ET         │
│ Meridian Theatre, Washington, DC             │
│ ──────────────────────────────────────────── │
│ SECTION        ROW          SEAT             │
│ Balcony C      C            4 and 5          │
│ ──────────────────────────────────────────── │
│ [ QR 160px ]   Scan at entry                 │
│ MOBILE TICKET. ONE SCAN PER ENTRY.           │
└──────────────────────────────────────────────┘
```

- White surface, 1px ink border, no radius, no shadow. The 2px Brand Red top rule is the only color.
- Title 24/700, date and venue 14, order number 12 tabular right-aligned.
- Perforation: 1px dashed Ash horizontal rule. No punched circles.
- Seat labels `micro` uppercase; values 24/700 tabular, separated by 1px vertical Ash rules.
- QR 160px, never below 128px, black on white, 8px quiet zone, 1px Ash frame. Alt: "QR code for order LT-7F3K9Q". Adjacent text is the accessible equivalent.
- Microprint: 10px uppercase, 0.09em tracking, Slate.
- Print: black on white, red rule prints black.

### 11.13 Loading, empty, and error

- **Loading:** no shimmer. Reserve space. The home catalog uses one static section-shaped Suspense block mirroring the hero media and caption, tabs, on-sale list, and announced cards. Other lists show a 12px Slate "Loading events…" line and an indeterminate 2px ink rule. Content replaces the placeholder without shifting layout.
- **Empty:** `display-3` sentence, one explanatory line capped at 52ch, one primary action. Flush left. No illustration.
- **Error:** the same layout with a 12px Signal "Something went wrong" label, a plain description, and "Try again". Never blame the user. Full-page failures use the ledger-notice layout without a marketing hero.

---

## 12. Page blueprints

### 12.1 Home

Job: show what is on sale now and establish that this is the official box office.

```
┌────────────────────────────────────────────────────────────────────────┐
│ LiveTickets        Events  Venues  My tickets       [ Search ]  Sign in │
├────────────────────────────────────────────────────────────────────────┤
│                                                                        │
│  The seat                                     ┌──────────────────────┐ │
│  is yours.                                    │    featured image    │ │
│                                               │        16:9          │ │
│  Concerts, comedy, theater, and the           │                      │ │
│  games that matter, sold straight             └──────────────────────┘ │
│  from the box office.                         Sat, Mar 13, 8:00 PM ET  │
│                                                   Mira Sol: Night      │
│  [ Browse events ]   See what’s on this week      Bloom Tour           │
│                                                   Meridian Theatre, DC │
│                                                                        │
├────────────────────────────────────────────────────────────────────────┤
│ Concerts (128)  Comedy (46)  Theater (31)  Sports (52)  Festivals (18) │
├────────────────────────────────────────────────────────────────────────┤
│ On sale now                                            275 events      │
│ ────────────────────────────────────────────────────────────────────── │
│ [img]  Sat      Mira Sol: Night Bloom Tour      Meridian Theatre  $64  │
│        Mar 13   Washington, DC                  Low availability       │
│ ────────────────────────────────────────────────────────────────────── │
│ [img]  Fri      Indigo Hours                    Pier 14 Ballroom  $38  │
│        Mar 19   Baltimore, MD                                          │
│ ────────────────────────────────────────────────────────────────────── │
├────────────────────────────────────────────────────────────────────────┤
│ Just announced                                                         │
│  [ 3:2 image ]        [ 3:2 image ]        [ 3:2 image ]               │
│  Sat, Apr 3           Thu, Apr 8           Sat, Apr 17                 │
│  Sable Arcade         Northbound Comedy    Meridian Symphony           │
├────────────────────────────────────────────────────────────────────────┤
│ Official box office    Fees in the price    Mobile entry               │
├────────────────────────────────────────────────────────────────────────┤
│ Footer                                                                 │
└────────────────────────────────────────────────────────────────────────┘
```

**Content order:** header, hero (5/7), category tabs, on-sale rows with a count and "All events", just-announced cards, trust strip, footer.

**Hero copy:** H1 "The seat is yours." Supporting: "Concerts, comedy, theater, and the games that matter, sold straight from the box office." Primary "Browse events"; secondary text action "See what's on this week". The featured caption sits below the image — date, title, venue. Never overlay it.

**Hero fallback:** featured event, then the first on-sale event, then the first announcement. If all are absent, keep the copy and render an empty Concrete media slot with no caption.

**Trust strip:** "Official box office. Every ticket comes from the venue or promoter, never a reseller." / "Fees are included in the price. The first price you see is the total for that seat." / "Mobile entry. Tickets live in your account, ready to scan at the door."

**Compact:** hero copy, image 4:3, caption, stacked full-width primary; tabs scroll horizontally; rows at 80px; trust strip stacked with top rules; cards 1-up.

**Footer:** ink surface, paper text, four groups (Events, Venues, Support, LiveTickets), newsletter field "Presale codes and on-sale dates" with "Sign up", legal line 12px Mist. The surface change replaces a top rule.

### 12.2 Browse and search

- Title is the category name or `Results for “mira sol”` at `display-2`. No hero image, no intro paragraph.
- Count: "42 events in Washington, DC", 14 Slate.
- Active filter chips above the results header, 8px gap.
- The header search control is a launcher, not a field. This page's 48px field is the only visible input; submitting it keeps the other active filters.
- Results default to event rows (the ledger) with a 16px vertical gap between rows, and a toggle to switch to editorial cards. 20 per page, "Show 20 more" secondary. Keep scroll position; the total count stays visible.
- "Clear all" at the top of the rail and in the empty state.
- Compact: full-width search, a "Filters (2)" and sort row, chips scroll horizontally, filter sheet with sticky Apply.
- Sold-out events stay listed and labeled. Hiding them shrinks the catalog and misleads.
- Empty: "No events match those filters. Try a different city or date." Primary "Clear filters", secondary "Browse all events".
- Error: "We couldn't load events. Try again."

### 12.3 Event detail

```
┌──────────────────────────────────────────────────────────────────────┐
│ Home / Concerts / Mira Sol: Night Bloom Tour                         │
│                                                                      │
│ ┌───────────────────────────────┐   Mira Sol: Night Bloom Tour       │
│ │                               │   Saturday, March 13, 2027,        │
│ │        image 3:2              │   8:00 PM ET                       │
│ │                               │   Meridian Theatre                 │
│ └───────────────────────────────┘   Washington, DC                   │
│                                     Doors 7:00 PM. All ages.         │
│                                     [ Find seats ]  From $64         │
│                                                     incl. fees       │
│                                                                      │
│ Sections and prices                    Price      Availability       │
│ ──────────────────────────────────────────────────────────────────── │
│ Floor A                                $128       12 left            │
│ Mezzanine B                            $96        Available          │
│ Balcony C                              $64        Low availability   │
└──────────────────────────────────────────────────────────────────────┘
```

- Breadcrumb 12px Slate with slash separators, no chevrons.
- Title `display-2`; date and venue `body-lg`; doors and age `small` Slate on separate lines.
- Primary "Find seats" pairs with the from-price and "incl. fees". Secondary "View venue".
- Facts use a definition list in two columns, not icon rows.
- Sections table: Section, Price, Availability, action. Rows 56px, 1px Ash rules, prices tabular right-aligned. More than eight sections gets "View all sections".
- Fee explainer: "Face value, service fee, and facility fee are itemized in checkout. The price shown here is the total."
- Compact: fixed bottom CTA bar, from-price left, "Find seats" right, 64px, 1px top rule, paper.
- Sold out: CTA becomes "Join waitlist", availability Slate, no red alert. On sale soon: date and time with "Set reminder" and no prices. Postponed or cancelled: 2px left-rule Signal alert with refund information and no CTA.

### 12.4 Seat selection

- Header shows the event title, venue, date/time, and the two-step indicator "1 Seats / 2 Payment" — a real sequence, so numbering is earned here. The global site header already provides the wordmark. No countdown is shown during selection.
- Map 8 columns, cart panel 4, cart panel sticky at 80px. The panel has Sections and Cart tabs; cart items show section, row, seat, price, and a Remove action.
- Primary action is "Continue to payment". It is disabled when the cart is empty or contains a seat that is no longer available.
- "Continue to payment" creates the server-side hold atomically, then moves to checkout. Guests are sent to sign-in with the pending selection preserved; after sign-in the hold is created and checkout continues. No hold and no timer exist before this step.
- Compact: 56px header with step indicator only, full-width pannable map, 44px zoom controls, and an 88px collapsed bottom sheet showing total, ticket count, "Fees included", and "Continue to payment". Expanding the sheet reveals Sections/Cart tabs and removable seat lines; no timer is shown. "List view" remains prominent.
- Errors appear inline below the event summary, never as browser alerts.

### 12.5 Checkout

- One page, three field groups: Contact, Payment, Terms. Not a wizard; the two-step indicator refers only to Seats and Payment.
- Checkout is reached after "Continue to payment" creates the server-side hold. The 10-minute hold timer starts at that reserve action.
- Order summary repeats event, date, venue, seats, itemization, total, trust line, and hold timer.
- Demo notice at the top of the form: 12px Slate, 1px dashed Ash frame.
- "Pay $128.00" is exact and tabular. Loading label "Processing payment…".
- The hold timer is visible but not alarming until 2:00. At expiry, payment is blocked, form state is preserved, and the alert says the seats were released with "Select seats again".
- Decline: "Your card was declined. Nothing was charged. Try another card." Fields keep their values except CVC; focus moves to the alert.
- Compact: single column, summary collapses to a 64px total bar, hold timer in the header, sticky pay button with safe-area padding.

### 12.6 Confirmation and My tickets

- H1 "You're in." at `display-2`. No exclamation mark, confetti, or success illustration.
- Delivery line names the email address and notes the one-time sign-in link. No password is set.
- The stub follows 11.12. Actions: "View my tickets" primary, "Add to calendar" and "Email tickets" secondary.
- My tickets uses the ledger grammar: date stamp, event, venue, seats, order number, status, "View ticket". Status: Upcoming (Ink), Past (Slate), Cancelled (Signal text), Refunded (Slate). Never strike through the title.
- Empty Upcoming: "No tickets yet. When you book, they'll appear here and in your email." Primary "Browse events".

---

## 13. Responsive behavior

| Element         | Compact <768                                      | Medium 768–1023                    | Wide ≥1024                          |
| --------------- | ------------------------------------------------- | ---------------------------------- | ----------------------------------- |
| Header          | 56px, wordmark 20px, Menu sheet, 44px search icon | 64px, inline nav, 44px search icon | 64px, icon + Search button, account |
| Home hero       | Stacked, title 40, image 4:3                      | 4/4 split, title 64                | 5/7 split, title 96                 |
| Category tabs   | Horizontal scroll, no scrollbar                   | All visible                        | All visible                         |
| Filters         | Bottom sheet, sticky Apply                        | 3-column rail                      | 3-column rail, sticky               |
| Event row       | 80px, thumb 48, price right                       | 88px, thumb 56                     | 88px, thumb 56                      |
| Editorial cards | 1-up                                              | 2-up                               | 3-up                                |
| Event detail    | Stacked, fixed CTA bar                            | Media 4 / info 4                   | Media 7 / info 5                    |
| Seat map        | Full width, pannable, list view prominent         | Map 5 / summary 3                  | Map 8 / summary 4                   |
| Order summary   | Bottom sheet, 88px collapsed                      | Sidebar 3 cols                     | Sticky 4 cols                       |
| Checkout        | Single column, sticky pay                         | Form 5 / summary 3                 | Form 7 / summary 5                  |
| Confirmation    | Stub full width, QR 160                           | Stub / copy                        | Stub 6 / copy 6                     |
| Footer          | Stacked groups                                    | 2 columns                          | 4 groups × 3 cols                   |

Also verify at 320px width with no horizontal page scroll, at 200% zoom, and in landscape mobile with the on-screen keyboard open during checkout.

---

## 14. Content and voice

- **Tone:** precise, urban, culturally aware. A well-run box office, not a hype machine.
- **Headlines:** short, declarative, sentence case. "The seat is yours." "On sale now." "Just announced."
- **Supporting copy:** factual and specific. Name the venue, date, category, and price. Cut adjectives that add no information.
- **Buttons** say exactly what happens: "Find seats", "Continue to payment", "Pay $128.00", "View my tickets". The same verb carries through the flow.
- **Errors** state what happened and what to do, in the interface's voice. They never apologize and never blame the user: "Your card was declined. Nothing was charged. Try another card."
- **Empty states** are invitations, not moods: one sentence and one action.
- No exclamation marks, no "Don't miss out", no fake testimonials, no invented urgency, no emoji.
- Categories are exactly: Concerts, Comedy, Theater, Sports, Festivals. Keep the set identical across navigation, filters, and data.
- Prices are integer minor units in data and whole dollars in display. Dates use the venue's timezone.
- Event names, performers, venues, and cities are real-sounding and specific. Never lorem ipsum.

---

## 15. Accessibility

- Semantic landmarks: `header`, `nav`, `main`, `section`, `footer`. One `h1` per page.
- A "Skip to events" link is the first focusable element and appears on focus.
- Visible labels for every input. No placeholder-only fields.
- Category tabs are links or buttons in a labeled group; filters expose `aria-pressed` where they toggle.
- Result counts and cart totals update through short `aria-live="polite"` regions.
- Focus is always visible: 2px ink ring, 2px offset, square. On ink surfaces, 2px paper ring. Never `outline: none` without a replacement.
- Touch targets are at least 44 × 44 CSS px on compact. Seat squares use a 24px visual with a larger hit area; list view provides 44px rows.
- Color is never the only signal: selected seats carry a check and an accessible name; low availability is a word; errors carry text.
- The seat map has a keyboard path, a list-view equivalent, and a skip link. No drag-only or pinch-only interaction.
- Images describe the subject, not the file. Decorative thumbnails use `alt=""`.
- Dialogs trap focus correctly, restore it on close, and close on Escape.
- Motion respects `prefers-reduced-motion`; timing information is also available as text.
- Body text meets 4.5:1; large text and non-text UI meet 3:1. See 5.2.

---

## 16. Implementation notes

- Palette, type scale, radius, and shadow tokens live in `packages/ui/src/styles/globals.css`. `apps/web` imports them through `apps/web/src/app/globals.css` and must not redeclare palette values locally.
- Semantic shadcn tokens map to the brand: `--primary` is Brand Ink, `--ring` is Brand Ink, `--border` is Ash, `--input` is Line Strong, `--destructive` is Signal. Red is not `--primary`.
- Type utilities are `.type-display-1` through `.type-micro`; numbers use `.tabular`. Do not add ad-hoc sizes.
- Layout utilities are `.page-container` and `.grid-12` (4 / 8 / 12 columns).
- Archivo loads through `next/font` in `apps/web/src/app/layout.tsx`.
- Product components live in `apps/web/src/features/*`; generic primitives live in `packages/ui/src/components/*`.
- Use `next/image` with explicit `sizes` and reserved ratios (`MediaFrame`).
- No new animation, state, or date library is required.
- Light mode only. Removing the `.dark` token block is part of the cleanup, not a future option.

---

## 17. QA checklist

- [ ] The page reads as Swiss: grid, grotesque type, hard edges, restrained color.
- [ ] Red appears only on the wordmark, signals, errors, and the ticket rule — never as a primary fill or body text.
- [ ] No cream, serif, gradient, glass, pill, rounded card, or shadow appears.
- [ ] Headings are flush left and align to the grid.
- [ ] The date stamp and all-in price appear on every event surface.
- [ ] Every price shown is the total; "incl. fees" accompanies starting prices.
- [ ] Sold-out events remain listed and are labeled in Slate.
- [ ] Photography sits in hard-edged rectangles; no text over images.
- [ ] Keyboard reaches every control in a logical order; focus is always visible.
- [ ] The seat flow works without a mouse and offers list view.
- [ ] Mobile, tablet, and desktop have no horizontal page overflow.
- [ ] Motion is limited to state feedback and is disabled under reduced motion.
- [ ] Empty, loading, and error states exist for every data surface.
- [ ] No nested cards, nested anchors, or bordered panels inside bordered panels.

---

## 18. Open decisions

- **Admin interface** is specified in `apps/web/DESIGN.md` §11.12 and inherits these tokens. It is not a consumer surface and is out of scope for this document's page blueprints.
- **General admission** tickets are a requirement but have no blueprint yet. They should reuse the ledger grammar: a GA listing shows price and availability, and selection replaces the seat map with a quantity stepper.
- **Resale** is explicitly out of scope for the product; nothing in the visual language should imply a secondary market.
