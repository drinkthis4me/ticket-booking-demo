# LiveTickets Design Language

Version 1.0 · November 2026 · Consumer web and admin

LiveTickets is a primary box office, not a resale marketplace. People come to find a night out, choose a seat with confidence, and pay without discovering a different total at the end. The visual language is Swiss International Typographic Style applied to box-office material: the season program, the ticket stub, the seating chart, the ledger. It is not a dashboard with a hero image.

This document is the source of truth for color, type, grid, components, page layouts, and copy. Update it before changing a pattern.

**Contents**

1. Direction
2. Principles
3. Logo and wordmark
4. Color
5. Typography
6. Grid and spacing
7. Surfaces: radius, borders, shadows
8. Imagery and icons
9. Motion
10. Components
11. Page blueprints
12. Responsive behavior
13. Content and voice
14. Accessibility
15. Implementation notes
16. QA checklist
17. Assumptions and open decisions

---

## 1. Direction

Three decisions define every screen.

**Paper, ink, one signal.** Cool paper (`#FAFBFC`), logo navy (`#0D2D48`), and logo red (`#EE5648`) used as a signal for live inventory, scarcity, expiry, and error. Red is never decoration and never a primary button fill.

**Type is the interface.** Archivo, set tight, on an asymmetric 12-column grid. Hierarchy comes from size, weight, and space. Hairlines do the work that borders and boxes do in other products.

**Ledger, not cards.** Browse results are ruled rows. Photography is content, not wallpaper. Radius is zero, borders are 1px, shadows are none. The date stamp and the all-in price are the recognizable signatures.

The audience is 22–45, buying on a phone in the evening, often for a show that is days away. The secondary audience is box-office staff managing inventory on desktop. Mobile is the primary canvas; admin is desktop-only.

**What success looks like:** a listing is scannable without its photo, the seat map is usable at 360px, and the price on the confirmation equals the first price shown.

### What this is not

No cream-and-serif editorial styling. No near-black canvas with an acid accent. No rounded card grids, soft shadows, glass panels, gradient washes, pill-shaped tags, or floating action buttons. No confetti, autoplay video, scroll reveals, image zoom on hover, or marketing carousels. No invented urgency: scarcity labels must be driven by inventory data.

The design is deliberately closer to a printed program than to a SaaS product.

---

## 2. Principles

1. **The grid carries the page.** Every element sits on a 4px unit and a column. Asymmetry is intentional (7/5, 8/4); centering is reserved for the waiting room.
2. **Hierarchy comes from scale, weight, and space.** Not from color, badges, icons, or boxes. If a heading needs a colored bar to be noticed, it is the wrong size.
3. **One accent, spent carefully.** Red occupies no more than 5% of any screen and has a fixed list of jobs.
4. **Price is a promise.** The first price shown for a seat is the total for that seat. Nothing is added to the quoted total at checkout.
5. **The seat is the decision.** The seat map and order summary receive more care than the homepage. Everything else supports them.
6. **Calm at commitment.** Keep seat selection calm and reversible. Once a hold is created at checkout, remove choices, motion, and noise. In a healthy checkout, the only red is the hold timer when it warns.
7. **Show real inventory.** Live availability, sold-out shows, and lost seats are stated plainly. Empty shelves are never faked.

---

## 3. Logo and wordmark

There is no separate symbol in v1. The wordmark is the mark.

| Property     | Specification                                                          |
| ------------ | ---------------------------------------------------------------------- |
| Construction | “LiveTickets” in Archivo 700, tracking `-0.035em`                      |
| Color        | “Live” in Brand Ink, “Tickets” in Brand Red                            |
| Minimum size | 20px type size, about 96px wide. Below that, use the ink-only version. |
| Clear space  | Cap height of “L” on all sides, minimum 12px                           |
| Header size  | 20px compact, 24px wide                                                |
| Placement    | Top-left of the header, aligned to column 1                            |
| On ink       | All-paper wordmark. Never two-tone on navy.                            |
| Ink-only use | Print, favicon, co-branding, and any red background                    |

- The logo is exempt from text contrast rules, but the 20px minimum keeps the red legible (3.34:1 against paper).
- Do not add a tagline, outline, shadow, gradient, or extra spacing between “Live” and “Tickets”.
- The wordmark is not underlined on hover. The whole lockup links home.
- Do not reuse the red “Tickets” color for running text. Body-sized red uses Signal Ink (`#BE241D`).

**Favicon and app icon.** 32px: ink square, paper “LT”, Archivo 700. At 16px the “L” alone. Apple touch icon: 180px ink field with paper “LT”. No new glyph, ticket symbol, or monogram beyond the letters.

---

## 4. Color

### 4.1 Palette

Values are authored in OKLCH. Hex values are for tooling and fallback.

| Token           | OKLCH                         | Hex       | Role                                               |
| --------------- | ----------------------------- | --------- | -------------------------------------------------- |
| `--paper`       | `oklch(0.987 0.002 247)`      | `#FAFBFC` | Page background                                    |
| `--white`       | `oklch(1 0 0)`                | `#FFFFFF` | Panels, input fields, ticket surface               |
| `--concrete`    | `oklch(0.945 0.004 247)`      | `#EBEDEF` | Section bands, hover, disabled fill                |
| `--ash`         | `oklch(0.86 0.008 247)`       | `#CDD2D6` | Decorative hairlines and dividers                  |
| `--line-strong` | `oklch(0.64 0.01 247)`        | `#858D95` | Borders of interactive controls                    |
| `--slate`       | `oklch(0.48 0.02 247)`        | `#555F69` | Secondary text                                     |
| `--brand-ink`   | `oklch(0.2889 0.0619 247.56)` | `#0D2D48` | Primary text, primary actions, inverse surfaces    |
| `--ink-hover`   | `oklch(0.36 0.055 247.56)`    | `#244059` | Primary action hover                               |
| `--ink-active`  | `oklch(0.24 0.055 247.56)`    | `#052138` | Primary action active                              |
| `--mist`        | `oklch(0.78 0.02 247)`        | `#AEB9C4` | Secondary text on ink surfaces                     |
| `--brand-red`   | `oklch(0.6546 0.1899 28.58)`  | `#EE5648` | Signal red: graphics, rules, held-seat hatch       |
| `--signal`      | `oklch(0.52 0.19 28.58)`      | `#BE241D` | Signal Ink: red text, errors, destructive controls |
| `--red-wash`    | `oklch(0.94 0.03 28.58)`      | `#FFE4E0` | Error field fill and error summary background      |

Surfaces are 85% paper and white, 10% concrete and ash, and 5% red at most.

### 4.2 Contrast

| Pair                   | Ratio   | Use                                                    |
| ---------------------- | ------- | ------------------------------------------------------ |
| Brand Ink on Paper     | 13.61:1 | Body text, headings                                    |
| Brand Ink on White     | 14.13:1 | Panels, tickets                                        |
| Slate on Paper         | 6.28:1  | Secondary text, metadata                               |
| Signal Ink on Paper    | 5.85:1  | Red text, errors                                       |
| Signal Ink on Red Wash | 5.04:1  | Error text, inline error messages                      |
| Paper on Brand Ink     | 13.61:1 | Primary buttons, footer                                |
| Mist on Brand Ink      | 7.08:1  | Footer links, secondary inverse text                   |
| Brand Red on Paper     | 3.34:1  | Graphics and large type only (≥24px, or ≥18.66px bold) |
| Brand Ink on Brand Red | 4.08:1  | Large type only, not used in v1                        |
| Ash on Paper           | 1.47:1  | Decorative dividers only                               |
| Line Strong on Paper   | 3.23:1  | Form and control borders                               |
| Line Strong on White   | 3.36:1  | Form and control borders on panels                     |

Rules:

- Text below 24px never uses Brand Red on a light surface. Use Signal Ink.
- Paper text is never placed on Brand Red below 24px bold.
- Input borders, checkboxes, and toggles use `--line-strong`, not `--ash`, because controls need 3:1 against their surroundings.
- Sold out is Slate, not red. Red means “act now” or “something failed”, not “gone”.
- Text selection: Red Wash background, Brand Ink text.

### 4.3 What red is allowed to do

| Allowed                                                                              | Not allowed                                         |
| ------------------------------------------------------------------------------------ | --------------------------------------------------- |
| The “Tickets” half of the wordmark                                                   | Primary button fills                                |
| A 2px rule on an expiring hold or the ticket stub header                             | Section backgrounds                                 |
| 45° hatch on seats held by other people                                              | Large decorative shapes                             |
| Error text, error borders, error field fill, error summary background, error actions | Sold-out labels                                     |
| “Low availability” text                                                              | Prices, except the price of a lost seat in an error |
| Large numerals at 24px or above                                                      | Icons used as decoration                            |

Focus rings are always ink. Links never use red underlines.

### 4.4 Dark mode

v1 ships light only. Remove the existing `.dark` token block rather than maintaining a second palette that is never designed.

Ink surfaces are local components: the footer, the seat-map stage bar, and primary buttons. They are not a theme. Ticket photography, dense availability grids, and admin tables need one stable contrast environment, and dark mode would double the QA surface for no user benefit in this release.

---

## 5. Typography

### 5.1 Family

**Archivo** (Google Fonts, variable, OFL). One family. Weights 400, 500, 600, 700 only. No italics in product UI. No condensed or expanded widths in v1.

```
--font-sans: var(--font-archivo), "Helvetica Neue", Helvetica, Arial, sans-serif;
```

Do not fall back to `system-ui`; Segoe UI and the default Android face break the grotesque geometry the layout depends on.

Load with `next/font/google`, subset Latin, `display: swap`, weights 400–700 as one variable file, self-hosted by Next. Set `font-kerning: normal`, standard ligatures on.

### 5.2 Scale

The UI uses a compact 1.125–1.2 text scale. Display sizes jump deliberately for poster contrast. Sizes are px at a 16px root; convert to rem in code.

| Token       | Compact <768 | Medium 768–1023 | Wide ≥1024 | Weight | Line height | Tracking | Use                                   |
| ----------- | ------------ | --------------- | ---------- | ------ | ----------- | -------- | ------------------------------------- |
| `display-1` | 40           | 64              | 96         | 700    | 0.92        | -0.04em  | Home hero only                        |
| `display-2` | 32           | 44              | 64         | 700    | 0.95        | -0.035em | Event title, page title, confirmation |
| `display-3` | 24           | 32              | 40         | 700    | 1.05        | -0.03em  | Section headings                      |
| `title-1`   | 20           | 22              | 24         | 600    | 1.2         | -0.015em | Event row title, card title           |
| `title-2`   | 18           | 18              | 20         | 600    | 1.25        | -0.01em  | Summary headers, subsections          |
| `body-lg`   | 18           | 18              | 18         | 400    | 1.5         | 0        | Intro copy, date line on event page   |
| `body`      | 16           | 16              | 16         | 400    | 1.55        | 0        | Default                               |
| `small`     | 14           | 14              | 14         | 400    | 1.45        | 0        | Metadata, navigation, table cells     |
| `caption`   | 12           | 12              | 12         | 500    | 1.35        | 0.005em  | Field labels, notes, status           |
| `price`     | 28           | 32              | 40         | 600    | 1.0         | -0.02em  | Hero price, totals                    |
| `micro`     | 10           | 10              | 10         | 600    | 1.2         | 0.09em   | Ticket microprint only, uppercase     |

Rules:

- Body copy measures 60–72 characters per line. Use `max-width: 68ch`; intro copy `52ch`.
- Headings measure 12–20 characters at display sizes. If a title needs three lines at 96px, it belongs at `display-2`.
- Sentence case for interface copy: headings, buttons, tabs, labels, status. Editorial titles (event and venue names) keep their official capitalization. No all-caps labels. The only uppercase in the product is ticket microprint and QR entry copy, where it is part of the printed-ticket vernacular.
- Never use letter-spacing to make small text “look designed”. Tracking is for display type and microprint only.
- Numerals: `font-variant-numeric: tabular-nums lining-nums` on all prices, totals, timers, seat labels, dates in lists, and table columns. Proportional figures elsewhere.
- Prices: `$64`, not `$64.00` except order totals and line items. Currency symbol attached, no space. `USD` appears only in admin.
- No justified text. No centered paragraphs. No drop caps.
- Links: Brand Ink, 1px underline with 3px offset, hover 2px underline. Visited state is identical. Never red links.
- Truncate event titles at two lines, venues at one. Never truncate a date or a price. Full title is always available on the event page.
- Do not use text shadows, outlines, or gradient text.

### 5.3 Date and time

| Context                      | Format                                                                              |
| ---------------------------- | ----------------------------------------------------------------------------------- |
| Rows, cards, order summaries | `Sat, Mar 13` (add the year for past events and for dates more than 12 months away) |
| Date stamp in a row          | `Sat` / `Mar 13` stacked, 12px                                                      |
| Event detail, ticket stub    | `Saturday, March 13, 2027, 8:00 PM ET`                                              |
| Doors                        | `Doors 7:00 PM` on a separate line                                                  |
| Admin                        | `2027-03-13 20:00 ET`                                                               |

Use the venue’s timezone abbreviation. Do not join metadata with middots; use commas, line breaks, or separate cells.

---

## 6. Grid and spacing

### 6.1 Spacing scale

Base unit: 4px. Use only these steps.

| Token | px  | Use                                 |
| ----- | --- | ----------------------------------- |
| `0.5` | 2   | Rule offsets, icon nudges           |
| `1`   | 4   | Label to value, icon to text        |
| `2`   | 8   | Inline groups, field label gap      |
| `3`   | 12  | Input inner gap, chip padding       |
| `4`   | 16  | Default component padding, row gaps |
| `6`   | 24  | Component to component              |
| `8`   | 32  | Group separation, page top padding  |
| `12`  | 48  | Subsection, mobile section gap      |
| `16`  | 64  | Section gap on mobile/tablet        |
| `24`  | 96  | Section gap on desktop              |
| `32`  | 128 | Hero breathing room, page bottom    |

No 20px, 28px, 36px, or other off-scale spacing values. Component dimensions (button heights, seat squares, row heights) are specified separately and do not change the spacing scale. Tailwind classes map directly: `p-1` = 4, `p-2` = 8, `p-3` = 12, `p-4` = 16, `p-6` = 24, `p-8` = 32, `p-12` = 48, `p-16` = 64, `p-24` = 96, `p-32` = 128.

### 6.2 Breakpoints and grid

| Name    | Range    | Columns | Outer margin | Gutter | Content      |
| ------- | -------- | ------- | ------------ | ------ | ------------ |
| Compact | 0–767    | 4       | 16           | 16     | Fluid        |
| Medium  | 768–1023 | 8       | 32           | 24     | Fluid to 960 |
| Wide    | ≥1024    | 12      | 32           | 24     | Max 1344     |

Implementation: container `max-width: 1408px` with 32px inline padding, so the content box tops out at 1344px and outer margins reach 48px on a 1440px viewport. Breakpoints: `md: 768px`, `lg: 1024px`. No additional custom breakpoints.

Column spans:

| Layout                   | Wide span  | Medium span | Compact                        |
| ------------------------ | ---------- | ----------- | ------------------------------ |
| Home hero copy / image   | 5 / 7      | 4 / 4       | Stacked                        |
| Browse filters / results | 3 / 9      | 3 / 5       | Filters in sheet, results full |
| Event media / details    | 7 / 5      | 4 / 4       | Stacked                        |
| Seat map / summary       | 8 / 4      | 5 / 3       | Map full, summary sheet        |
| Checkout review / commit | 7 / 5      | 5 / 3       | Stacked, sticky action bar     |
| Ticket stub / details    | 6 / 6      | 4 / 4       | Stacked                        |
| Venue media / facts      | 7 / 5      | 4 / 4       | Stacked                        |
| Sign-in form / support   | 5 / 7      | 4 / 4       | Stacked                        |
| Just announced cards     | 3 × 4 cols | 2 × 4 cols  | 1 × 4 cols                     |
| Footer groups            | 4 × 3 cols | 2 × 4 cols  | Stacked                        |

### 6.3 Layout concept

```
Wide page, 12 columns, rails at 32px:

| 1  2  3  4  5  6  7  8  9 10 11 12 |
|← copy 5 →|        image 7         |
|← rail 3 →|←———— results 9 ——————→|
|←—— map 8 ——→|←— summary 4 —→|
|←—— form 7 ——→|←— summary 5 —→|
```

- Content is flush left. Columns 1–12 share one baseline; no element floats outside the grid except full-width bands whose content still respects the container.
- Images stay inside the grid. No right-edge bleed in v1; asymmetry comes from span ratios, not cropping into the viewport.
- Sticky regions: header (64px desktop, 56px compact), order summary at `top: 80px` on wide, bottom action bar at 64px plus safe-area inset on compact.
- Sections are separated by whitespace and, when they are lists, a single 1px top rule. Do not draw a rule above and below the same block.
- Maximum two levels of bordered containment on any screen. A bordered panel inside a bordered card is a bug. Prefer a rule or spacing.
- Dense is not the goal. Rows are 88px tall on desktop and 80px on mobile. Admin tables are the only dense surface.

### 6.4 Vertical rhythm

| Relationship                | Compact | Wide    |
| --------------------------- | ------- | ------- |
| Header to page title        | 32      | 48      |
| Page title to content       | 24      | 32      |
| Section to section          | 64      | 96      |
| Heading to body             | 12      | 16      |
| Body paragraph to paragraph | 24      | 24      |
| List row height             | 80      | 88      |
| Footer top / bottom         | 48 / 48 | 64 / 48 |

### 6.5 Alignment

- Left aligned, ragged right, everywhere. Right-align prices, totals, numeric table columns, and ticket order numbers.
- Only the waiting room centers its content. Dialogs may center in the viewport, but their content stays left-aligned. Everything else is flush left, including the ticket and QR block.
- Labels sit above their values. Do not right-align form labels.
- Buttons align to the text block they belong to, never floated against an unrelated container edge.

---

## 7. Surfaces: radius, borders, shadows

**Radius: 0.** Every rectangle. Buttons, inputs, images, modals, avatars (there are none), seat squares, QR frame. Circular QR finder patterns are part of the code, not UI styling.

**Borders: 1px.** `--ash` for structural hairlines, `--line-strong` for controls, `--brand-ink` for the selected/active emphasis, 2px for focus. Never 3px, never double borders.

**Shadows: none.** Set every `--shadow-*` token to `none` and remove shadow utilities. Do not substitute `drop-shadow` filters. Elevation is communicated by:

- an ink overlay at 48% opacity, with no blur,
- a paper panel with a 1px ink border,
- sheets anchored to the viewport edge.

Popovers, dropdowns, and autocomplete panels: white, 1px ink border, no offset shadow, no rounded corners. Modals: full-screen sheet under 768px; centered panel with a 1px ink border at 768px and above, max-width 560px, with 24px padding. The search dialog follows the same rule. The backdrop is an ink overlay at 48% opacity; no backdrop blur.

**Z-index**

| Layer                   | z   |
| ----------------------- | --- |
| Sticky summary          | 10  |
| Header                  | 20  |
| Dropdown / autocomplete | 30  |
| Sheet / dialog          | 40  |
| Toast                   | 50  |

**Sticky header** has a 1px bottom rule and an opaque paper background. No blur, no transparency, no shadow on scroll.

**Print** (confirmation and ticket): white background, black text, hairline rules, QR at 160px, no navigation or footer, 16mm page margin. Red prints as black.

---

## 8. Imagery and icons

### 8.1 Photography

Images are content. They show the artist, the room, or the work, not lifestyle staging.

| Slot            | Ratio                           | Treatment                       |
| --------------- | ------------------------------- | ------------------------------- |
| Home hero       | 16:9 wide, 4:3 compact          | `object-fit: cover`, no overlay |
| Event detail    | 3:2                             | `object-fit: cover`             |
| Editorial cards | 3:2                             | `object-fit: cover`             |
| Row thumbnail   | 1:1, 120px wide / 100px compact | `object-fit: cover`             |
| Venue page      | 3:2                             | `object-fit: cover`             |

- No text on images. Captions and dates sit below on paper, never over the photo.
- No gradients, duotones, color washes, rounded corners, borders, or shadows on images.
- No hover zoom, parallax, or Ken Burns.
- Sold-out shows keep their image; the status text does the work. Do not desaturate, which misrepresents the event.
- Focal point is set per image. Faces stay in the upper third of a 3:2 crop.
- Hero image priority-loads. Everything else lazy-loads with reserved aspect ratio to prevent layout shift.
- Missing image fallback: Concrete field with the date stamp in Brand Ink, aligned bottom-left. No icon, no illustration.
- Alt text describes the subject, not the file: “Mira Sol performing under blue stage light.” Decorative thumbnails sitting next to the event title use `alt=""` to avoid repetition.
- Use licensed images only.

### 8.2 Icons

- 1.5px stroke, geometric, 20px default, 16px inline, 24px in navigation. Square terminals where the set allows.
- Functional only: search, calendar, map pin, clock, chevron, close, plus, minus, wheelchair, ticket, menu, back, check, alert.
- No decorative icons, no icon in every heading, no emoji, no flags.
- Icon-only controls need a 44px target on compact and an `aria-label`. The close action inside a 32px filter chip is the one inline exception: 24px target, with the chip itself providing the surrounding hit area.
- Arrow glyphs are not appended to link text. A back link may use a left arrow icon.

---

## 9. Motion

Motion confirms an action or explains a change. It never performs.

| Interaction          | Duration             | Easing                       | Notes                                 |
| -------------------- | -------------------- | ---------------------------- | ------------------------------------- |
| Button hover / press | 120ms                | `cubic-bezier(0.2, 0, 0, 1)` | Background and underline only         |
| Seat state change    | 120ms                | same                         | Fill and border only                  |
| Menu, sheet, dialog  | 240ms                | same                         | Opacity and translate, no spring      |
| Toast                | 200ms in / 160ms out | same                         | No bounce                             |
| Hold timer rule      | 1s linear            | —                            | Width only; text updates every second |
| Page transitions     | none                 | —                            | —                                     |

- No entrance animations, section reveals, scroll-triggered effects, or skeleton shimmer.
- No auto-rotating carousels, no announcement bars that slide, no pulsing dots for “live”.
- Live seat updates change only the affected seat. Never flash or rebuild the whole map.
- Hover transitions are limited to background, underline, and border color. No transforms, no scale, no image movement.
- `prefers-reduced-motion: reduce`: all durations 0ms, no progress animation, no smooth scrolling. Timer text and live announcements still update.
- Default `scroll-behavior: auto`. Remove the existing smooth scroll rule.

---

## 10. Components

### 10.1 Buttons

| Size   | Height | Padding x | Type     | Use                                      |
| ------ | ------ | --------- | -------- | ---------------------------------------- |
| Large  | 48     | 24        | 16 / 500 | Primary page actions, mobile sticky bars |
| Medium | 40     | 16        | 14 / 500 | Default                                  |
| Small  | 32     | 12        | 12 / 500 | Table and summary actions only           |

All buttons: radius 0, 1px border (transparent when unfilled), sentence-case label, no uppercase, no gradient, no arrow.

| Variant     | Default                               | Hover         | Active                | Disabled                              |
| ----------- | ------------------------------------- | ------------- | --------------------- | ------------------------------------- |
| Primary     | Ink fill, paper text                  | `#244059`     | `#052138`             | Concrete fill, Slate text, Ash border |
| Secondary   | Paper fill, 1px ink border, ink text  | Concrete fill | Ash fill              | Same as primary disabled              |
| Tertiary    | Text, 1px underline offset 3px        | 2px underline | Ink pressed           | Slate text, no underline              |
| Destructive | Paper, 1px Signal border, Signal text | Red Wash fill | Red Wash + ink border | Concrete, Slate                       |

- Primary is ink. Red is never a button fill.
- Full-width primary on compact for checkout and hold actions; the event CTA bar pairs the from-price with a button on the right. Inline on wider screens.
- Loading: replace the label with a present-participle (“Holding seats…”, “Recording booking…”, “Releasing seats…”), disable the control, keep its width, set `aria-busy="true"`. No spinner; the label carries the state and works with reduced motion.
- Focus: 2px ink outline, 2px offset. On ink surfaces, 2px paper outline, 2px offset. Never remove the outline.
- Do not put an icon in a button unless it carries meaning (Map, Add to calendar). No chevrons.

### 10.2 Links and text actions

- Ink text, 1px underline with 3px offset, hover 2px. No color shift.
- Inline text actions (“Remove”, “Clear filters”) use the same pattern at 12–14px.
- “Back” at the top of detail pages uses a 16px left-arrow icon and `small` text, vertically aligned to the breadcrumb baseline.

### 10.3 Form controls

| Element      | Spec                                                                                         |
| ------------ | -------------------------------------------------------------------------------------------- |
| Input height | 48px (44px minimum on compact)                                                               |
| Border       | 1px `--line-strong`, rest state                                                              |
| Focus        | 2px ink outline, `outline-offset: -2px` so the ring sits inside the border; border unchanged |
| Error        | 1px Signal border, Red Wash fill, 12px Signal message below, `aria-invalid`                  |
| Disabled     | Concrete fill, Slate text, Ash border                                                        |
| Label        | 12/500 ink above the field, 8px gap, always visible                                          |
| Helper       | 12 Slate below, 4px gap                                                                      |
| Placeholder  | Example format only; never the label                                                         |

- No floating labels, no placeholder-only fields, no rounded corners.
- Textarea min-height 96px.
- Select: native select with a 16px chevron, 1px `--line-strong`; no custom listbox for simple choices.
- Checkbox: 16px square, 1px `--line-strong`, checked = ink fill with paper check; 16px gap to a 14px label; whole row is a 44px target.
- Radio: 16px square, 1px `--line-strong`; selected = 8px ink square inset. The whole row is a 44px target. Semantics stay `role="radio"` with group labeling; the square is a visual style, not a checkbox.
- Checkout has no form fields. Do not render card number, expiry, CVC, billing address, or payment-method inputs anywhere in the consumer flow.
- Validation runs on blur, not on every keystroke. On submit, render an error summary at the top of the form with links to each invalid field, and move focus to it.
- The demo notice sits above the checkout actions: 12px Slate inside a 1px dashed Ash frame, labeled “Demo checkout. No payment is taken. Pay records the booking and opens your ticket.” It is the only demo notice on the page; no payment fields are framed separately.

### 10.4 Search

- The header has no search field. One control sits before the account menu: a 44px icon-only button below `lg`; from `lg`, the same control shows a 20px search icon and the label “Search” in a 40px secondary button. Both open the same dialog. The label changes with the breakpoint; it does not animate open.
- The dialog uses the standard modal sizing: a full-screen sheet under 768px; from 768px, a centered panel with a 1px ink border, max-width 560px and 24px padding. Content stays left-aligned: title “Search events”, a 12px Slate description, the visible 12px label “Search events, artists, venues” above one 48px input, then a primary “Search” button and a “Cancel” text action. A close icon sits top-right. Backdrop is ink at 48%, no blur, no shadow.
- The input is focused on open. Escape and Cancel close the dialog and return focus to the trigger.
- Submitting navigates to `/events?search=…` with the trimmed, encoded terms. An empty query submits to the full browse index; it does not error. This is a fresh search, so it drops stale category, city, and date filters.
- Browse page search: one 48px field and a separate 48px “Search” primary button, 8px apart. No attached input group. The field is prefilled from `?search=` and preserves the other active filters when submitted.
- No typeahead panel in v1. The applied query is reported by the results title and its removable chip, not by suggestions inside the dialog.

### 10.5 Tabs and filters

**Category tabs** (functional links): 14/500, 12px bottom padding, 1px Ash baseline across the full row; active tab has a 2px ink underline at -1px. Counts in Slate, tabular, in parentheses: `Concerts (128)`. No pills, no filled backgrounds.

**Filter rail (wide):** 3 columns, sticky at 80px. Groups are City, Date, Price, Venue, Accessibility. Label 12/500 ink, 8px gap, control 40px. “Clear all” as a text action at the top right of the rail.

**Filters (compact):** a 48px outlined button labeled “Filters (2)” opens a bottom sheet with 48px controls and a sticky “Apply filters” primary button. The count reflects applied filters.

**Active filters:** 32px high, paper, 1px Ash border, 12/500, text plus a 16px close icon in a 24px target. Chips are only for filters that are currently applied. No decorative tags.

**Sort:** native select, 40px, label “Sort” above. Options: Date, Price low to high, Price high to low.

### 10.6 Price and availability

```
From $64
incl. fees
```

- Price: 16/600 on rows, 28–40/600 for the event hero, tabular numerals. “From” and “incl. fees” are 12/500 Slate.
- All prices are all-in. If a seat is $64, the customer pays $64 for that seat. Nothing is added at checkout.
- Show “From” only when more than one price exists in surfaces that have price counts. The homepage catalog DTO exposes only a starting price, so its rows and cards show “From” whenever a starting price is published.
- Never animate a price.
- No struck-through prices, no “was/now”, no resale markup language.

**Availability labels:** text only, 12/500, no pill.

| State           | Style       | Copy                                 |
| --------------- | ----------- | ------------------------------------ |
| Available       | Slate       | `Available` (often omitted in lists) |
| Low             | Signal text | `Low availability`                   |
| Sold out        | Slate       | `Sold out`                           |
| Not yet on sale | Ink         | `On sale Mar 1, 10:00 AM`            |
| Held by you     | Ink         | `Held`                               |
| Held by others  | Slate       | `On hold`                            |

Low availability requires an inventory threshold from the API (≤10% of section capacity). Do not hard-code urgency.

### 10.7 Event row (signature component)

```
┌──────────────────────────────────────────────────────────────────────┐
│ [100]           Mira Sol: Night Bloom Tour              $64          │
│                 Meridian Theatre, Washington, DC        incl. fees   │
│                 Sat, Mar 13                                          │
│                 Low availability                                     │
└──────────────────────────────────────────────────────────────────────┘
```

- One 1px Ash top rule per row, with a 16px vertical gap between rows; the list container adds the bottom rule. No individual card borders.
- Thumbnail 100px square, 16px gap; 120px square from `md`.
- Title 20/600, two lines max.
- Venue and city 14 Slate, one line.
- Date stamp: one line, 12/500 Slate, tabular ("Sat, Mar 13"), below the venue on every breakpoint.
- Availability 12 Signal or Slate, below the date, so the price column stays clean.
- Price column right-aligned, 120px, 16/600 with a 12px “incl. fees” note.
- Entire row is one link. Hover: Concrete background and the title underlines. Focus: inset 2px ink outline. No chevron, no transform.
- Compact: thumbnail 100px, title 20/600 (`title-1`), date stamp under venue, price right-aligned; minimum row height 100px compact / 120px wide (the row grows to fit a two-line title).

This is the most repeated object in the product. Treat changes to it as system changes.

### 10.8 Event card (editorial only)

Used for “Just announced”, venue pages, and — via the Rows/Cards view toggle — browse results.

- No outer border, no shadow, no radius, no background tint.
- Image 16:9, 16px gap, date 12/500 Slate, title 20/600 two lines, venue 14 Slate. Price 16/600 when published; omit the entire price block when no starting price is published. Cards are an editorial view available on browse results via the Rows/Cards view toggle; rows remain the default ledger.
- Hover: title underline only. No image zoom.
- Grid: 3-up wide, 2-up medium, 1-up compact.

### 10.9 Seat map

The seat map is the product. It gets the page.

**Frame.** Map in an 8-column area; order summary in 4 columns. Stage bar 32px, ink fill, paper “Stage” 12/600, full map width at the top. Sections are rectangles or simple trapezoids around a rectangular stage; no curved “theater” illustrations. Aisles are 16px paper gaps. Section labels 12/600 ink.

**Seats.** 20px squares at 100% zoom, 4px gap, 24px hit area via 2px transparent padding. Hit areas never overlap; the list view provides 44px rows. Distinct states, never color alone:

| State                | Fill                            | Border                   | Mark                 | Accessible name                            |
| -------------------- | ------------------------------- | ------------------------ | -------------------- | ------------------------------------------ |
| Available            | White                           | 1px Ash                  | None                 | “Balcony C, row C, seat 4, $64, available” |
| Selected             | Ink                             | 1px Ink                  | 8px paper check      | “… selected”                               |
| Held by others       | Red Wash with 45° 1px red hatch | 1px Ash                  | None                 | “… on hold”                                |
| Sold                 | Concrete                        | 1px Ash                  | None                 | “… sold”                                   |
| Accessible available | White                           | 1px Ink                  | 12px wheelchair icon | “… accessible, available”                  |
| Not for sale         | Concrete                        | 1px Ash, 45° Slate hatch | None                 | “… not for sale”                           |

- During selection, chosen seats use the ink/check treatment and the cart is the source of truth; the accessible name is “… selected”. After reserve, the checkout summary and timer are the source of truth for the held seats.
- The 12px wheelchair glyph inside a 20px seat square is a seat-state mark, the one exception to the 16px minimum icon size.
- Legend below the map: 16px swatch plus 12/500 label for each state. It wraps, never scrolls horizontally.
- Seat numbers appear only at zoom ≥150% or in the summary. Nothing essential lives in a hover tooltip.
- Selected seats are always listed in the summary with section, row, and seat.
- Zoom controls: 40px square buttons on wide and 44px on compact, with ink 1px borders, a “100%” tabular readout, and a reset. Zoom 100–250% via buttons, wheel, and pinch. No rotation.
- On compact, the map is full-width and pannable; the cart is a bottom sheet. No timer is shown during selection. On checkout, the hold timer remains in the header.
- Map background white, 1px Ash frame, no radius, no shadow. The summary is the only ink-bordered panel on the page; the map frame stays in Ash.

**Interaction**

1. Selecting seats is local cart state until “Continue to payment” is pressed. No server-side hold and no countdown run during selection.
2. “Continue to payment” creates the hold atomically on the server. Only after the hold is confirmed does the flow move to checkout and the 10-minute checkout timer start.
3. If any seat is lost at reserve time, the whole hold fails, the lost seats are named in an inline alert, and the cart remains open with the lost seats removed. Never silently substitute seats.
4. Removing a cart seat is local and immediate. Show “Seat removed.” in a toast; no undo in v1. After a hold exists on checkout, seats can only change by returning to seat selection while the hold is live, which releases the hold before re-selection.
5. Maximum 8 seats per order. Disable further selection at 8 and state why.

**Live updates.** SSE updates seat states in place, 120ms fill change, no flashing. If a seat in the current cart is taken, mark it unavailable, remove it from the cart, announce “Balcony C, row C, seat 4 was just taken. We removed it from your cart.”, and keep the rest of the cart. A cart item that is no longer available blocks “Continue to payment” until it is removed.

**Keyboard and list view.** A “List view” toggle reveals a table: Section, Row, Seat, Price, Availability, Select. Rows are 44px with real buttons. The map itself supports arrow-key movement, Enter/Space to select, +/- to zoom, and Escape to close zoom. Provide a “Skip seat map” link. Mark seats as buttons with `aria-pressed`; the list view is the guaranteed accessible path.

**Checkout hold timer.** The timer appears only after a hold is created at reserve/checkout. “Seats held for 9:42”, 14/600 tabular, appears in the checkout summary and in the checkout header on compact. A 2px ink rule sits under the label and shortens with time. Under 2:00, both rule and text switch to Signal (red). No pulsing. Announce at 5:00, 2:00, 1:00, and 0:30 through a polite live region; the visual count updates every second without announcements. At zero: “Your hold expired. The seats went back on sale.” with “Select seats again”.

**Conflict and expiry copy**

- `Balcony C, row C, seat 4 was just taken. We removed it from your cart.`
- `Balcony C, row C, seat 4 is no longer available. Remove it to continue.`
- `Balcony C, row C, seat 4 was taken before your hold started. Nothing was held.`
- `Your hold expired. The seats went back on sale.`
- `Only 8 seats per order. Remove a seat to add another.`

### 10.10 Order summary and cart panel

- One bordered panel, 1px Ink on white, 24px padding, sticky at 80px on wide. The ink border marks the active order; supporting panels on the same page use Ash.
- Contents, in order: event title (`title-2`), date and venue (`small`), 1px rule, seat list with section/row/seat and “Remove” text actions, 1px rule, seat count and all-in price (`2 × $64`), total (`price`, tabular), trust line “Fees are included in the price you saw.” (`caption` Slate), primary action.
- No itemized charges. Show one all-in line at selection and checkout: “2 × $64” with the trust line above.
- Selection cart: no timer and no hold state. The primary action is “Continue to payment”. The action is disabled when the cart is empty or contains a seat that is no longer available.
- Checkout hold summary: shows the hold timer (“Seats held for 9:42”), the exact “Pay $128.00” action, and a “Cancel checkout” text action. Seats are read-only here; changing seats means cancelling checkout and returning to seat selection while the hold is live.
- Total always right-aligned and tabular.
- Compact: collapsed bottom sheet, 88px: total and primary button visible; drag handle is a 32px paper tab with a 1px top rule; expanding reveals seats and lines. During selection the sheet is dismissible/expandable as normal; on checkout it is not dismissible while seats are held.
- No shadow. No rounded corners.

### 10.11 Alerts, toasts, and status

**Inline alert:** Red Wash background for errors, paper for information; 1px border (Signal for error, Ink for information), 2px left rule in the same color, 16px padding, title 14/600, body 14, optional action. No icon required; if used, 20px functional icon.

**Toast:** white, 1px Ink border, 16px padding, bottom-left on wide; above the bottom bar on compact. Success auto-dismisses at 6s; errors persist. `role="status"` for success, `role="alert"` for errors. Pause on hover/focus. No shadow, no slide-in bounce.

**Status text** is always text first. Color is secondary. No dot-only indicators.

### 10.12 Ticket stub and QR

The ticket borrows from printed box-office stock without imitating a coupon. One stub represents one ticket (one seat, one QR). A booking with multiple tickets renders one stub per ticket.

```
┌──────────────────────────────────────────────┐
│ 2px brand red rule                           │
│ Mira Sol: Night Bloom Tour         LT-7F3K9Q │
│ Saturday, March 13, 2027, 8:00 PM ET         │
│ Meridian Theatre, Washington, DC             │
│ ──────────────────────────────────────────── │
│ SECTION        ROW          SEAT             │
│ Balcony C      C            4                │
│ ──────────────────────────────────────────── │
│ [ QR 160px ]   Scan at entry                 │
│                Ticket T-0041                 │
│ MOBILE TICKET. ONE SCAN PER ENTRY.           │
└──────────────────────────────────────────────┘
```

- White surface, 1px Ink border, no radius, no shadow. A 2px Brand Red rule across the top is the only color.
- Event title 24/700; date/venue 14; order reference 12 tabular, right-aligned.
- Perforation: 1px dashed Ash horizontal rule. No punched circles.
- Seat labels are `micro` uppercase; values 24/700 tabular, separated by 1px vertical Ash rules. One seat per stub.
- QR: 160px, never smaller than 128px; black on white, 8px quiet zone, 1px Ash frame. The QR encodes the ticket's signed token. Alt: “QR code for ticket T-0041, Balcony C row C seat 4”. The text details beside it are the accessible equivalent.
- The ticket reference (`Ticket T-0041`) sits below the scan instruction in 12px Slate tabular. It is the human-readable fallback when the QR cannot be scanned.
- Microprint: 10px uppercase, 0.09em tracking, Slate: order reference, entry rule, support URL.
- Stacked tickets: 24px gap between stubs. Each stub keeps its own red rule, border, and QR. Do not merge multiple tickets into one QR.
- Print: black on white, QR 160px, red rule prints black. Each ticket prints as its own block; page breaks avoid splitting a stub.
- No animated QR, no rotating code in v1. A static code is replaced only on reissue.

### 10.13 Booking row

- Same ledger grammar as the event row: date stamp, event, venue, ticket count and order reference, status, “View tickets”.
- 88px desktop / 80px compact. 1px Ash top rule.
- Date stamp uses the event date (`Sat` / `Mar 13`), not the purchase date. The person is looking for a night out, not a receipt.
- Title 20/600, two lines max. Venue and city 14 Slate, one line. Ticket count and order reference 12 Slate tabular on one line: `2 tickets, LT-7F3K9Q`.
- Status: `Confirmed` in Ink for upcoming bookings, `Past` in Slate for past confirmed bookings, `Cancelled` in Signal text. Status is text only. Never strike through the event title.
- Entire row is one link to `/bookings/:id`. Hover: Concrete background and the title underlines. Focus: inset 2px ink outline.
- Compact: date stamp under venue, ticket count and order reference below the date, status right-aligned on the same line as the title or below the meta on narrow widths; minimum row height 80px.
- Tabs: Upcoming / Past, same underline treatment as category tabs.

### 10.14 Waiting room

The one intentionally centered screen.

- Entry: when an event is in queue mode, event detail and seat selection redirect here. The waiting room carries no prices, seat map, or hold timer.
- Admission returns the user to the event page with a short-lived token; refreshing after admission does not re-queue while the token is valid.
- One centered column, max-width 480px.
- Eyebrow-free. H1 “You’re in line.” at `display-3`.
- Queue position at `display-1` tabular (e.g., “1,248”), label “people ahead of you” at `small`.
- Estimated wait, 1px ink progress rule (indeterminate, no animation under reduced motion).
- Copy: “Keep this page open. We’ll move you forward automatically. Refreshing sends you to the back of the line.”
- Updates every 10 seconds; announce position changes at most once per minute via polite live region.
- No spinner, no red, no countdown theater.

### 10.15 Admin baseline

Admin inherits the tokens and drops the marketing layer.

- 56px header and a 2-column shell: 2 of 12 columns for navigation (Events, Venues, Layouts, Orders), 10 for content.
- Table rows 40px, 12px text, tabular numerals, sticky header, 1px rules. Horizontal scroll inside the table only; the page never scrolls sideways.
- Forms 40px high, 12px labels, inline validation, save bar at the bottom with “Save changes” and “Discard”.
- Status labels: text plus 1px border, no pills.
- Display type stops at 24px. No event photography except a small preview thumbnail.
- Destructive actions (“Cancel event”) are outlined Signal buttons that open a dialog requiring the event name to be typed. Red is not used for ordinary status.
- Seat layout editor uses the same seat states and hatch patterns as the consumer map.

### 10.16 Loading, empty, and error

- **Loading:** no shimmer. Reserve space. The homepage catalog uses one static section-shaped Suspense placeholder that mirrors the hero media/caption, category tabs, on-sale list, and announced cards, with a 2px ink rule under section headings where present and no retry control. Other lists show a 12px Slate “Loading events…” line and an indeterminate 2px ink rule under the section heading. Content replaces the loading treatment when ready. Do not shift layout.
- **Empty:** `display-3` sentence, one explanatory line (max 52ch), one primary action. Flush left. No illustration.
- **Error:** same layout with a 12px Signal “Something went wrong” label, plain description, and “Try again”. For the homepage catalog, keep four region slots with compact copy and one shared ink-primary “Try again”; use no red fill, pill, dot-only indicator, or per-region action. Never blame the user.
- Every data surface needs all three states designed before it ships.
- Full-page failures use the ledger-notice layout in 11.14 and 11.15. They inherit no marketing hero and no illustration.

---

## 11. Page blueprints

### 11.1 Home

**Job:** show what is on sale now and establish that this is the official box office.

**Wide layout**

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
│ …                                                                      │
├────────────────────────────────────────────────────────────────────────┤
│ Just announced                                                         │
│  [ 3:2 image ]        [ 3:2 image ]        [ 3:2 image ]               │
│  Sat, Apr 3           Thu, Apr 8           Sat, Apr 17                 │
│  Sable Arcade         Northbound Comedy    Meridian Symphony           │
├────────────────────────────────────────────────────────────────────────┤
│ Official box office    Fees are in the price    Mobile entry           │
├────────────────────────────────────────────────────────────────────────┤
│ Footer                                                                 │
└────────────────────────────────────────────────────────────────────────┘
```

**Content order:** header, hero (5/7 split), category tabs, “On sale now” rows (8) with “All 275 events”, “Just announced” cards, trust strip (3 columns with 1px top rules), footer.

**Hero copy**

- H1: “The seat is yours.”
- Supporting: “Concerts, comedy, theater, and the games that matter, sold straight from the box office.”
- Primary: “Browse events”. Secondary text action: “See what’s on this week”.
- Featured caption sits below the image: date, event title, venue. Never overlaid.
- Hero item fallback: `featuredEvent ?? events[0] ?? announcements[0]`. When all three are absent, keep the static copy and render an empty Concrete media slot with no caption.

**Trust strip**

- “Official box office. Every ticket comes from the venue or promoter, never a reseller.”
- “Fees are included in the price. The first price you see is the total for that seat.”
- “Mobile entry. Tickets live in your account, ready to scan at the door.”

**Compact:** hero copy, image 4:3, caption, actions stacked with full-width primary; category tabs horizontally scroll as text (functional, not a content carousel); rows at 80px; trust strip stacked with top rules; cards 1-up.

**Footer:** ink surface, paper text, four groups (Events, Venues, Support, LiveTickets), newsletter field labeled “Presale codes and on-sale dates” with “Sign up”. Legal line 12px Mist. The surface change replaces a top rule.

### 11.2 Browse and search results

**Job:** filter and scan quickly.

```
┌───────────────────────────────────────────────────────────────┐
│ header                                                        │
├───────────────────────────────────────────────────────────────┤
│ Concerts                                          All events  │
│ 42 events in Washington, DC                                   │
│                                                               │
│ ┌────────────┐  ┌──────────────────────────────────────────┐  │
│ │ City       │  │ Sort: Date                          42   │  │
│ │ [DC     ▾] │  │ ──────────────────────────────────────── │  │
│ │ Date       │  │ [img] Sat   Mira Sol…      Meridian $64  │  │
│ │ [Any    ▾] │  │       Mar 13  Washington, DC             │  │
│ │ Price      │  │ ──────────────────────────────────────── │  │
│ │ [Any    ▾] │  │ [img] Sun   The Lantern  Meridian $52    │  │
│ │ [Any    ▾] │  │       Mar 21  Washington, DC             │  │
│ │ [Any    ▾] │  │ ──────────────────────────────────────── │  │
│ │            │  │                                          │  │
│ │ Clear all  │  │ [ Show 20 more ]                         │  │
│ └────────────┘  └──────────────────────────────────────────┘  │
└───────────────────────────────────────────────────────────────┘
```

- Title: category name, or `Results for “mira sol”`. `display-2`. The results list starts immediately below; no hero image, no intro paragraph.
- Result count: “42 events in Washington, DC”, 14 Slate.
- Active filter chips above the results header, 8px gap.
- The header search control is a launcher, not a field. The 48px field below the summary is the only visible input on this page; submitting it keeps the other active filters.
- Results: event rows by default, with a 16px vertical gap between rows and a toggle to switch to editorial cards. 20 per page, “Show 20 more” secondary. Keep scroll position. Total count remains visible.
- “Clear all” at the top of the rail and in the empty state.
- Sort label above the control. No icon-only sort.
- Compact: full-width search, “Filters (2)” + sort row, chips scroll horizontally, rows full width, filter sheet with sticky Apply.
- Loading: scoped `EventListSkeleton` reserves the active row or card geometry; no whole-page “Loading events…” copy.
- Empty: “No events match those filters. Try a different city or date.” Primary “Clear filters”, secondary “Browse all events”.
- Error: “We couldn’t load events. Try again.” with retry.
- Sold-out events stay in results and are labeled. Hiding them makes the catalog look smaller and the status misleading.

### 11.3 Event detail

**Job:** give enough certainty to choose seats.

```
┌──────────────────────────────────────────────────────────────────────┐
│ header                                                               │
├──────────────────────────────────────────────────────────────────────┤
│ Home / Concerts / Mira Sol: Night Bloom Tour                         │
│                                                                      │
│ ┌───────────────────────────────┐   Mira Sol: Night Bloom Tour       │
│ │                               │   Saturday, March 13, 2027,        │
│ │        image 3:2              │   8:00 PM ET                       │
│ │                               │   Meridian Theatre                 │
│ │                               │   Washington, DC                   │
│ └───────────────────────────────┘   Doors 7:00 PM. All ages.         │
│                                     [ Find seats ]  From $64         │
│                                                     incl. fees       │
│                                                                      │
│ About this show                                                      │
│ Two or three sentences, 60–68 characters per line.                   │
│                                                                      │
│ Sections and prices                    Price      Availability       │
│ ──────────────────────────────────────────────────────────────────── │
│ Floor A                                $128       12 left            │
│ Mezzanine B                            $96        Available          │
│ Balcony C                              $64        Low availability   │
│                                                         [ View map ] │
│                                                                      │
│ Venue  Accessibility                                                 │
└──────────────────────────────────────────────────────────────────────┘
```

- Breadcrumb 12px Slate, slash separators, no chevrons. The last crumb is the full event title.
- Route: `/events/{:slug}-{:id}`. The page fetches `GET /events/:id` and uses `slug` only to build and canonicalize the URL.
- Title `display-2`; date line `body-lg` ink; venue line `body-lg`; doors/age `small` Slate, not joined by middots (use commas or separate lines).
- Primary CTA “Find seats” with the from-price and “incl. fees”. Secondary text action “View venue” opens the venue page (11.10).
- Facts use a definition list in two columns, not icon rows.
- About copy max 68ch, two paragraphs.
- Sections table: Section, Price, Availability, action. Rows 56px, 1px Ash rules, price tabular right-aligned. “View all sections” if more than 8. Selecting a section opens the map scoped to it.
- All-in price: the price shown here is the total; nothing is added at checkout.
- Venue block: address, map link, transit note, accessibility contact. No embedded autoplay map.
- Sticky compact CTA bar: from-price left, “Find seats” right, 64px, 1px top rule, paper.
- States:
  - Sold out: CTA becomes “Join waitlist”, availability line Slate, no red alert.
  - On sale soon: date/time, “Set reminder”, hide prices if not published.
  - Postponed/cancelled: 2px left-rule alert with Signal border, explain refunds, remove the CTA.
  - Low availability: support the label with real counts; do not invent.
- Image credit under the hero, 12px Slate, right-aligned.

### 11.4 Seat selection

**Job:** choose seats and add them to a cart, then create a hold when continuing to checkout.

```
┌──────────────────────────────────────────────────────────────────────┐
│ Mira Sol: Night Bloom Tour             1 Seats / 2 Payment          │
│ Meridian Theatre / Sat, Mar 13, 8:00 PM ET                           │
├──────────────────────────────────────────────────┬───────────────────┤
│ [−] [100%] [+]                          ┌──────┐ │ [Sections] [Cart] │
│                                         │ Stage│ │   ────────────    │
│      ┌──────────────────────────────────┴──────┐ │ Balcony C, C4     │
│      │            FLOOR A                     │  │ $64      [Remove] │
│      │  ■ ■ ■ ■ ■ ■ ■ ■ ■ ■ ■ ■               │  │                   │
│      │  ■ ■ □ □ □ □ □ ■ ■ ■ ■ ■              │   │ Balcony C, C5     │
│      │                                        │  │ $64      [Remove] │
│      │            BALCONY C                   │  │                   │
│      │  ■ ■ ■ ● ● ■ ■ ■ ■ ■ ■ ■               │  │ Subtotal     $128 │
│      └────────────────────────────────────────┘  │ Fees included     │
│  Available  Selected  On hold  Sold  Accessible  │ 2 tickets         │
│  List view                                       │[Continue to payment]│
└──────────────────────────────────────────────────┴───────────────────┘
```

- Header: event title, venue, date/time, and step indicator “1 Seats / 2 Payment” (a genuine sequence). Step 1 is active with a 2px ink underline; step 2 is disabled until a hold exists. No countdown is shown during selection. The global site header already provides the LiveTickets wordmark.
- Map 8 cols, cart panel 4 cols. The cart panel is sticky at 80px.
- Map sub-header: event summary (title, venue, date/time).
- Legend below the map with text labels; “List view” toggle at the right of the legend.
- Cart panel: two tabs, “Sections” and “Cart”. “Sections” shows section name, price, and seats left; selecting a section zooms the map to it and is disabled when no seats are left. “Cart” shows selected seats with section, row, seat, price, and a “Remove” text action.
- Primary action below the tabs and tab panel. Label reads “Continue to payment”. It is disabled when the cart is empty or when any cart seat is no longer available.
- On “Continue to payment”, redirect to sign-in if the user is a guest, preserving the pending seat selection. After successful sign-in, create the hold and redirect to checkout. If already signed in, create the hold and redirect to checkout.
- Hold creation is atomic on the server. No hold and no timer exist before this step. If any seat cannot be held, nothing is held; name the lost seats in an inline alert and keep the remaining cart intact.
- Errors appear inline under the header, not as browser alerts.
- The map never auto-scrolls or zooms on load beyond fitting the stage and sections.

**Compact (≤767px)**

```
┌──────────────────────────────────────────┐
│ Mira Sol: Night Bloom Tour               │
│ Meridian Theatre / Sat, Mar 13, 8:00 PM  │
│                        1 Seats / 2 Payment│
├──────────────────────────────────────────┤
│ [−] [100%] [+]                  ┌──────┐ │
│                                 │ Stage│ │
│  ┌──────────────────────────────┴──────┐ │
│  │ BALCONY C                           │ │
│  │ ■ ■ ■ ● ● ■ ■ ■ ■ ■ ■ ■             │ │
│  └─────────────────────────────────────┘ │
│ Available Selected On hold Sold Access.  │
│ List view                                │
├──────────────────────────────────────────┤
│ Total $128.00        [Continue to payment]│
│ 2 tickets · Fees included                │
└──────────────────────────────────────────┘
```

- The map is full-width and pannable. Zoom controls are 44px targets.
- The cart is a bottom sheet collapsed to 88px: total, ticket count, “Fees included”, and the “Continue to payment” button stay visible. A 32px paper drag handle with a 1px top rule expands the sheet.
- The expanded sheet shows the Sections/Cart tabs, seat list with “Remove” actions, subtotal, and the same primary action. No timer is shown.
- The bottom sheet is dismissible during selection. It does not cover the sticky header.
- Inline conflict alerts appear below the event summary and push the map down; they are not hidden behind the sheet.

### 11.5 Checkout

**Job:** confirm the held seats and commit the demo booking with no surprises and no payment data.

```
┌──────────────────────────────────────────────────────────────────────┐
│ LiveTickets            1 Seats   2 Confirm                           │
├──────────────────────────────────────────────────────────────────────┤
│ Demo checkout. No payment is taken. Pay records the booking.         │
│                                                                      │
│ Mira Sol: Night Bloom Tour            │ Total                        │
│ Sat, Mar 13, 8:00 PM ET               │ $128.00                      │
│ Meridian Theatre                      │ ──────────────────────────── │
│ ────────────────────────────────────  │ Seats held for 8:51          │
│ Balcony C  Row C  Seats 4, 5          │ ━━━━━━━━━━━━━━━              │
│ ────────────────────────────────────  │                              │
│ 2 × $64                      $128.00  │ [ Pay $128.00 ]              │
│ Fees are included in the price you    │ Cancel checkout              │
│ saw.                                  │ Releases your seats.         │
│                                      │ By selecting Pay you agree    │
│                                      │ to the ticket terms.          │
└──────────────────────────────────────────────────────────────────────┘
```

- This is a review and commit screen, not a form. There are no card, expiry, CVC, billing, or payment-method fields. No payment data is collected, transmitted, or stored, so the consumer flow stays outside PCI card-data scope.
- Reached only after “Continue to payment” creates a server-side hold. The 10-minute hold timer starts at that reserve action, not during seat selection.
- Step 2 “Confirm” is active with a 2px ink underline. Step 1 links back to seat selection only while the hold is live; using it cancels checkout and releases the hold, exactly like “Cancel checkout”. After expiry it is disabled and replaced by “Select seats again”.
- Demo notice sits directly under the header: 12px Slate inside a 1px dashed Ash frame, no yellow warning banner.
- Left ledger: event title, date, venue, 1px rule, section/row/seat lines, 1px rule, all-in line (`2 × $64`), trust line. Right commit panel: “Total” caption, total at `price` tabular, hold timer with its 2px rule, Pay, Cancel, and a plain terms line. No checkbox.
- “Pay $128.00” is exact and tabular. Clicking it records the demo booking, disables the button to prevent a duplicate, swaps the label to “Recording booking…”, and redirects to 11.6 Confirmation. No payment processor, no decline state, and no card validation.
- “Cancel checkout” is a text action below Pay with helper copy “Releases your seats and returns to seat selection.” While active, it releases the hold, shows the toast “Hold released. Your seats are back on sale.”, and returns to the event seat map. Its loading label is “Releasing seats…”, disabled with `aria-busy="true"`.
- The hold timer follows 10.9: quiet until 2:00, then Signal red. At zero, Pay is disabled, the alert says “Your hold expired. The seats went back on sale.”, and the only action is “Select seats again”. No release call is needed for an expired hold.
- Booking failure: keep the review intact, disable Pay, show the alert “We couldn’t record the demo booking. Try again.” with a retry action. Cancel failure: “We couldn’t release your seats. Try again.” Keep the hold and the page until release succeeds.
- Compact: single column; event and seat ledger first, then a sticky bottom bar with total, Pay, and “Cancel checkout” as a text action. The hold timer stays in the header. No inputs means no on-screen-keyboard handling.
- Never add charges on this screen that were not in the quoted total. If a charge cannot be quoted earlier, the flow must quote it before seat selection, not after.

### 11.6 Confirmation

**Job:** prove the purchase and hand over the ticket.

```
┌──────────────────────────────────────────────────────────────────────┐
│ header                                                               │
├──────────────────────────────────────────────────────────────────────┤
│ You’re in.                                                           │
│ Tickets are in your account and on the way to james@example.com.     │
│                                                                      │
│ ┌────────────────────────────────────┐   Order LT-7F3K9Q             │
│ │ 2px red rule                       │   Meridian Theatre            │
│ │ Mira Sol: Night Bloom Tour         │   1201 K St NW                │
│ │ Saturday, March 13, 2027, 8:00 PM ET│   Washington, DC             │
│ │ ─────────────────────────────────  │   [ My tickets ]              │
│ │ SECTION   ROW    SEAT              │   [ Add to calendar ]         │
│ │ Balcony C  C     4                │   [ Email tickets ]           │
│ │ ─────────────────────────────────  │                               │
│ │ [ QR 160px ]  Scan at entry        │   Need help? Contact support. │
│ └────────────────────────────────────┘                               │
└──────────────────────────────────────────────────────────────────────┘
```

- H1 “You’re in.” `display-2`. No exclamation mark, no confetti, no success illustration.
- A 12px Slate line under the H1 reads “Demo booking recorded. No payment was taken.”
- Delivery line names the email address on the signed-in account and notes that a real booking emails a one-time sign-in link. No password is set.
- Ticket stubs as specified in 10.12, one per ticket, stacked with 24px gap. Actions: primary “View my tickets”, secondary “Add to calendar”, tertiary “Email tickets”.
- A 1px rule, then a compact order recap: order number, total, and the trust line “Fees are included in the price you saw.” No payment method is shown.
- Compact: detail copy first, then stubs full width, then actions.
- Email uses the same text hierarchy and ticket data; no image-only ticket.

### 11.7 My tickets

**Job:** find an upcoming ticket fast, or confirm a past order.

**Route:** `/bookings` (requires a signed-in, verified account).

```
┌────────────────────────────────────────────────────────────────────────┐
│ header                                                                 │
├────────────────────────────────────────────────────────────────────────┤
│ My tickets                                                             │
│                                                                        │
│ Upcoming (2)   Past (5)                                                │
│ ─────────────────────────────────────────────────────────────────────  │
│ ┌────┐  Mira Sol: Night Bloom Tour                        Confirmed    │
│ │Sat │  Meridian Theatre, Washington, DC                  View tickets │
│ │Mar │  2 tickets, LT-7F3K9Q                                           │
│ │13  │                                                                 │
│ └────┘                                                                 │
│ ─────────────────────────────────────────────────────────────────────  │
│ ┌────┐  The Lantern Room: Winter Program                  Confirmed    │
│ │Sun │  Meridian Theatre, Washington, DC                  View tickets │
│ │Mar │  1 ticket, LT-2C8M4R                                            │
│ │21  │                                                                 │
│ └────┘                                                                 │
│ ─────────────────────────────────────────────────────────────────────  │
│ [ Show 10 more ]                                                       │
└────────────────────────────────────────────────────────────────────────┘
```

- Title `display-2` “My tickets”. No subtitle, no marketing copy.
- Tabs: `Upcoming` / `Past`, same underline treatment as category tabs (10.5). Counts in Slate, tabular, in parentheses: `Upcoming (2)`. The count reflects the total for that tab, not the loaded page.
- List uses the booking row (10.13). 10 rows per page; “Show 10 more” secondary button loads the next page and keeps scroll position. When there are no more pages, no button.
- Default tab is Upcoming. Switching tabs resets to page 1 and updates the query state.
- Signed out or unverified access redirects to sign-in and returns here after verification.
- **Empty Upcoming:** `display-3` “No tickets yet.”, one line “When you book, they’ll appear here.” (max 52ch), primary “Browse events”. Flush left, no illustration.
- **Empty Past:** `display-3` “No past tickets.”, one line “Tickets from past shows will collect here.” (max 52ch). No primary action.
- **Loading:** reserve the tab row and five 88px row skeletons as Concrete blocks with 1px Ash rules. No spinner, no shimmer.
- **Error:** 12px Signal label “Something went wrong”, `display-3` “We couldn’t load your tickets.”, one line “Check your connection and try again.”, primary “Try again”. No blame.
- Compact: title 32px, tabs full width, rows stack as specified in 10.13, “Show 10 more” full width.

### 11.8 Booking details

**Job:** show the tickets for an order so they can be scanned at the door, and confirm the order facts.

**Route:** `/bookings/:bookingId` (requires the signed-in owner).

```
┌────────────────────────────────────────────────────────────────────────┐
│ header                                                                 │
├────────────────────────────────────────────────────────────────────────┤
│ ← My tickets                                                           │
│                                                                        │
│ Mira Sol: Night Bloom Tour                  Order LT-7F3K9Q            │
│ Saturday, March 13, 2027, 8:00 PM ET        Confirmed                 │
│ Meridian Theatre, Washington, DC            Booked Mar 2, 2027         │
│                                                                        │
│ ┌──────────────────────────────────────┐  Event                         │
│ │ 2px red rule                         │  Saturday, March 13, 2027,     │
│ │ Mira Sol: Night Bloom Tour  LT-7F3K9Q│  8:00 PM ET                    │
│ │ Saturday, March 13, 2027, 8:00 PM ET │  Doors 7:00 PM                 │
│ │ Meridian Theatre, Washington, DC     │  Meridian Theatre              │
│ │ ──────────────────────────────────── │  1201 K St NW                  │
│ │ SECTION      ROW      SEAT           │  Washington, DC                │
│ │ Balcony C    C        4              │  [ View event ]                │
│ │ ──────────────────────────────────── │                                │
│ │ [ QR 160px ] Scan at entry           │  Order                         │
│ │              Ticket T-0041           │  LT-7F3K9Q                     │
│ │ MOBILE TICKET. ONE SCAN PER ENTRY.   │  2 tickets                    │
│ └──────────────────────────────────────┘  $128.00 total                 │
│                                           Fees included in the price   │
│ ┌──────────────────────────────────────┐  you saw.                      │
│ │ 2px red rule                         │                                │
│ │ Mira Sol: Night Bloom Tour  LT-7F3K9Q│  [ Add to calendar ]           │
│ │ Saturday, March 13, 2027, 8:00 PM ET │  Email tickets                 │
│ │ Meridian Theatre, Washington, DC     │                                │
│ │ ──────────────────────────────────── │  Need help? Contact support.   │
│ │ SECTION      ROW      SEAT           │                                │
│ │ Balcony C    C        5              │                                │
│ │ ──────────────────────────────────── │                                │
│ │ [ QR 160px ] Scan at entry           │                                │
│ │              Ticket T-0042           │                                │
│ │ MOBILE TICKET. ONE SCAN PER ENTRY.   │                                │
│ └──────────────────────────────────────┘                                │
└────────────────────────────────────────────────────────────────────────┘
```

- Back link: “My tickets” with a 16px left arrow, `small`, above the title (10.2). It returns to `/bookings`.
- Title block (full width above the split): event title `display-2`, event date/time `body-lg`, venue and city `small` Slate. Order reference, status, and booked date sit in a right-aligned meta column on wide (`small`, tabular for the reference and date); on compact they stack below the venue line as left-aligned `small` lines.
- Tickets are the primary content. Left column, 7 cols wide (6 cols medium): one ticket stub per ticket (10.12), stacked with 24px gap, in seat order (section, row, seat). Each stub carries its own QR and ticket reference.
- Right column, 5 cols wide (4 cols medium), sticky at 80px: event facts, then a 1px Ash rule, then order facts, then actions. No bordered panel; the column uses spacing and one rule.
- Event facts: date/time, doors time when present, venue name, address, city. “View event” is a text link to the event page when an event route is available.
- Order facts: order reference, ticket count, total as `$128.00` (all-in), and the trust line “Fees included in the price you saw.” No payment method, no receipt download, no refund-instrument copy.
- Actions: secondary “Add to calendar” (downloads an .ics file), tertiary “Email tickets” (text action). “Need help? Contact support.” is a `small` Slate line with a text link.
- **Ticket status:** Active tickets show the QR and “Scan at entry”. Used tickets keep the QR but replace the scan line with “Scanned” and the checked-in time in `small` Slate (`Scanned Mar 13, 7:42 PM`). Void tickets replace the QR with a Concrete 160px block containing “Ticket void” in `small` Slate, and the stub border becomes 1px Ash; the seat details remain readable.
- **Cancelled booking:** the page keeps the event title and order facts. Status reads “Cancelled” in Signal text. A 1px Signal left-rule alert below the title block states “This booking was cancelled. The original total was $128.00.” with a “View cancellation policy” text link. Ticket stubs remain visible but every ticket renders the void state; no active QR is shown.
- **Not found / not owned:** render the 11.15 not-found page treatment inside the normal layout, but keep the copy specific: `display-2` “This booking isn’t here.” and “It may have been removed, or you may be signed in to a different account.” Primary “My tickets”, secondary text link “Browse events”.
- **Loading:** reserve the title block and two stub-sized Concrete placeholders (matching the stub frame height) plus a right-column fact skeleton. No shimmer.
- **Error:** 12px Signal label “Something went wrong”, `display-3` “We couldn’t load this booking.”, one line “Check your connection and try again.”, primary “Try again”, secondary text link “My tickets”.
- Compact: back link, title block, then ticket stubs full width (tickets first after context), then event facts, order facts, and actions. No sticky column. Stubs keep 160px QR.
- Print: hide header, footer, back link, and actions; print the title block and every ticket stub. Each stub avoids a page break inside it. QR remains 160px and scannable.

### 11.9 Waiting room

As specified in 10.14. One centered column, no marketing chrome, no images, no footer links beyond Support and Terms.

### 11.10 Venue page

**Job:** understand the room and see what is coming up there.

```
┌──────────────────────────────────────────────────────────────────────┐
│ header                                                               │
├──────────────────────────────────────────────────────────────────────┤
│ Home / Venues / Meridian Theatre                                     │
│                                                                      │
│ ┌───────────────────────────────┐   Meridian Theatre                 │
│ │                               │   1201 K St NW                     │
│ │        image 3:2              │   Washington, DC 20005             │
│ │                               │   Get directions                   │
│ └───────────────────────────────┘   Doors open 60 minutes before.    │
│                                     Capacity 1,420                   │
│                                                                      │
│ Accessibility                                                        │
│ Step-free entrance        Yes, 12th Street lobby                     │
│ Accessible seating        Sections A and C, seats 1–8                │
│ Assistive listening       Available at the box office                │
│ Contact                   access@meridiantheatre.example             │
│                                                                      │
│ Upcoming at Meridian Theatre                        All 12 events    │
│ ──────────────────────────────────────────────────────────────────── │
│ [img]  Sat      Mira Sol: Night Bloom Tour              $64          │
│        Mar 13   Washington, DC                          incl. fees   │
│ ──────────────────────────────────────────────────────────────────── │
│ [img]  Sun      The Lantern Room: Winter Program        $52          │
│        Mar 21   Washington, DC                          incl. fees   │
│                                                                      │
│ Seating                                                              │
│ [ static section diagram ]                                           │
│ Choose a show to see live availability.                              │
└──────────────────────────────────────────────────────────────────────┘
```

- Breadcrumb `Home / Venues / Meridian Theatre`, 12px Slate.
- Venue name `display-2`. Address and capacity `body-lg`; directions as an external link. No embedded map, no photo gallery, no marketing copy.
- Image 3:2, 7 columns wide. It is venue photography only; use the Concrete date-stamp fallback when none is licensed.
- Accessibility facts use a definition list, not icon rows. The contact is a real email address or phone number, never a form.
- Upcoming events use the standard event row and keep sold-out shows labeled. Eight rows, then “All 12 events”.
- Seating shows a static section diagram with section names and no availability. “Choose a show to see live availability.” links to the next event with a seat map.
- Compact: image 3:2, facts, accessibility list, rows full width, diagram full width with horizontal pan. No sticky CTA.
- Empty: “No upcoming events at this venue.” Primary “Browse all events”.
- Error: “We couldn’t load this venue. Try again.”

### 11.11 Sign in and account

**Job:** return to tickets without a password.

- Sign in is a left-aligned 5-column block, not a centered card. H1 “Sign in” at `display-2`, 48px email field and password field.
- The 7-column side is not a marketing panel: one short line at most (“Your tickets, order history, and entry codes in one place.”), no image, no testimonial.
- Expired or reused link: “That link has expired. Send a new one.” with “Send a new link”.
- No social sign-in, no account chooser in v1.
- Account: title “Account” at `display-3`; email as plain text, marketing preference checkbox (unchecked by default), “My tickets” link, and a secondary “Sign out”. No destructive red. An account settings page (change password, delete account, etc.) is planned and is out of scope here.

- Sign-up: a successful sign-up sets no session cookies and does not sign the visitor in. Show the verification-required message with the address, and a “Resend” button that requests a fresh link for that address. The send endpoint responds 204 whether or not a link was sent; on success show the confirmation dialog and start the 45s cooldown (“Resend in 45s”, tabular numerals). The confirmation dialog uses the same grammar as elsewhere: “Sent. Check spam if you don't see it within a minute.”

- Browsing and seat selection never require sign-in; booking/checkout requires a verified account. The email on that account is the delivery address shown on confirmation.

- Unverified accounts cannot sign in; sign-in reports the same error as invalid credentials. Verification starts from the sign-up confirmation or the emailed link, not from a session banner.

- Compact: full-width form, 48px controls, left aligned, no centered layout.

### 11.12 Account verifying

Route: `/verify-email?token=verification_token`.

**Job:** consume the single-use email verification token.

- Public route; token in query string; no session required.

- Calls `POST /api/v1/auth/email-verification/verify` with `{ token }`.

- States:

  - **Pending:** primary action disabled, label “Verifying…”, `aria-busy="true"`, no spinner; the page keeps its frame without layout shift.

  - **Success (204):** confirmation message and a link to sign in.

    - Confirmation copy: “Email verified. Sign in and start booking tickets.”
    - Primary action: “Sign in” → `/sign-in`.

  - **Expired (400):**

    - Copy: “Link expired. Enter your email and we’ll send a new verification link.”
    - Resend: 48px email field and primary button “Send a new link” that POSTs `{ email }` to `/api/v1/auth/email-verification/send`.
    - On success (204): show the confirmation dialog “Sent. Check spam if you don't see it within a minute.” and start the 45s cooldown (“Send a new link in 45s”, tabular numerals). The endpoint returns 204 for unknown and already-verified addresses too.

  - **Error:** inline alert with Signal title “Something went wrong” and plain description “We couldn’t verify your email. Enter your email and we’ll send a new verification link.”
    - The same email field and “Send a new link” action as the expired state.
    - A “Contact support” link to `/support`.

- The visitor has no session on this route, so resend is keyed by the address they enter, never by a session. Buying requires a verified account; browsing and seat selection do not (see 11.11).

### 11.13 Admin

- **Events list:** table of title, venue, date, status, on-sale date, sold/total. Filters by status and venue. Primary “New event”.
- **Event editor:** title, description, venue, date/time, doors, age, hero image, on-sale date, status. Two-column form on wide; collapse to one column when the editor pane is narrower than 720px (container query, not a new viewport breakpoint).
- **Venues and layouts:** venue details, address, accessibility notes, sections, rows, seats. SVG layout editor with the consumer seat states and a numeric inspector.
- **Pricing:** price tiers per section, publish state. Store money in minor units; display dollars with cents in admin and exact totals in consumer checkout.
- Validation is inline and blocks publish. Cancelling an event requires a typed confirmation.
- Empty states and audit metadata use the same tokens; no new colors.

### 11.14 Global error

**Job:** recover from a failure in the root layout or template, where the normal header and footer cannot be trusted.

```
┌──────────────────────────────────────────────────────────────────────┐
│ LiveTickets                                                          │
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  500              Something went wrong                              │
│  ────────────────────────────────────────────────                    │
│  We couldn’t load this page.                                         │
│  Try again. If you were buying tickets, check My tickets             │
│  before paying again.                                                │
│                                                                      │
│  [ Try again ]    My tickets                                         │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
```

- Rendered from `app/global-error.tsx`. It replaces the root layout, so it owns its `<html>`, `<body>`, Archivo font, and `globals.css` import. Its document title is “Something went wrong | LiveTickets”.
- Minimal 56px compact / 64px wide header: wordmark only, flush left, 1px Ash bottom rule. No search, navigation, account menu, or footer.
- Content starts 32px below the header on compact and 48px on wide. A 1px Ash top rule carries the tabular `500` code on the left and the 12px Signal label “Something went wrong” on the right. The H1 follows at `display-2`, 32px compact / 48px wide from the rule.
- Copy: “We couldn’t load this page.” and “Try again. If you were buying tickets, check My tickets before paying again.”
- Actions: ink-primary “Try again” calls `retry()`. “My tickets” is a text link, not a second button. No digest, stack trace, error message, or raw status text is shown to the customer.
- The page never centers, never blames the user, and never claims that money did or did not move.
- Log the error to the console from an effect. Production error messages from Server Components are generic; use the digest in server logs, never in this UI.

### 11.15 Not found

**Job:** explain that the URL has no page and offer a route back into the catalog.

```
┌──────────────────────────────────────────────────────────────────────┐
│ LiveTickets        Events  Venues  My tickets       [ Search ]  Sign in│
├──────────────────────────────────────────────────────────────────────┤
│                                                                      │
│  404                                                                 │
│  ────────────────────────────────────────────────                    │
│  This page isn’t here.                                               │
│  The link may be out of date. Browse current events to find          │
│  your next night out.                                                │
│                                                                      │
│  [ Browse events ]    Go home                                        │
│                                                                      │
└──────────────────────────────────────────────────────────────────────┘
```

- Rendered from `app/not-found.tsx` inside the root layout. Normal header, footer, session state, and typography remain available. Metadata title: “Page not found | LiveTickets”; Next injects `noindex`.
- The 7-column ledger-notice block is identical to 11.14 except that the rule carries only the tabular `404` code. No Signal label: an unmatched URL is not a service failure.
- Copy: “This page isn’t here.” and “The link may be out of date. Browse current events to find your next night out.”
- Actions: ink-primary “Browse events” and a “Go home” text link. Do not invent a search box, illustration, or suggested events on this page.
- Compact: full-width block, 32px top padding, 32px from the rule to the heading, actions inline when they fit and wrap with 16px separation. Wide: 48px top padding, 48px heading offset, actions inline with 24px separation.

---

## 12. Responsive behavior

| Element           | Compact <768                                                              | Medium 768–1023                           | Wide ≥1024                                           |
| ----------------- | ------------------------------------------------------------------------- | ----------------------------------------- | ---------------------------------------------------- |
| Header            | 56px; wordmark 20px; “Menu” text button; 44px search icon; no inline nav  | 64px; inline nav begins; 44px search icon | 64px; icon + “Search” button; account and My tickets |
| Home hero         | Stacked; title 40; image 4:3                                              | 4/4 split; title 64                       | 5/7 split; title 96                                  |
| Category tabs     | Horizontal scroll, no scrollbar                                           | All visible                               | All visible                                          |
| Filters           | Bottom sheet, sticky Apply                                                | 3-column rail                             | 3-column rail, sticky                                |
| Event row         | 80px; thumb 48; price right; availability under venue                     | 88px; thumb 56; availability under venue  | 88px; availability under venue                       |
| Editorial cards   | 1-up                                                                      | 2-up                                      | 3-up                                                 |
| Event detail      | Stacked; CTA bar fixed bottom                                             | Media 4 / info 4                          | Media 7 / info 5                                     |
| Seat map          | Full-width, pannable; list view prominent                                 | Map 5 / summary 3                         | Map 8 / summary 4                                    |
| Order summary     | Seat map: bottom sheet, 88px collapsed. Checkout: sticky 64px action bar. | Sidebar 3 cols                            | Sticky sidebar 4 cols                                |
| Checkout          | Single column; review then sticky actions                                 | Review 5 / commit 3                       | Review 7 / commit 5                                  |
| Confirmation      | Stubs full width, QR 160, stacked                                         | Stub / copy                               | Stub 6 / copy 6                                      |
| My tickets        | Title, tabs, rows full width; “Show 10 more” full width                   | Same layout, wider rows                   | Same layout, max 1344 content                        |
| Booking details   | Back link, title block, stubs full width, facts below                     | Stubs 4 / facts 4                         | Stubs 7 / facts 5                                    |
| Venue page        | Stacked; image 3:2                                                        | Media 4 / facts 4                         | Media 7 / facts 5                                    |
| Sign in / account | Full-width form                                                           | Form 4 / support 4                        | Form 5 / support 7                                   |
| Waiting room      | Centered 480; position 40                                                 | Centered 480; position 64                 | Centered 480; position 96                            |
| Footer            | Stacked groups                                                            | 2 columns                                 | 4 groups × 3 cols                                    |
| Admin             | Not supported                                                             | Not supported; desktop only               | Full                                                 |

Also verify at 320px width (no horizontal page scroll), 200% zoom, and landscape mobile at 667px height. Keep Pay and Cancel reachable in the sticky action bar at short viewport heights; checkout has no inputs to clear.

---

## 13. Content and voice

### 13.1 Voice

Plain, specific, calm. Write as the box office would speak to a customer at the window: helpful, informed, never performing.

- Use “you” and active voice.
- No exclamation marks, no “Oops”, no “Whoops”, no “Uh oh”.
- Errors state what happened, whether money moved, and what to do next. No apologies.
- Empty states invite the next action.
- Never invent scarcity or urgency. “Low availability” comes from data.
- Numbers as digits. Dates and times as specified in 5.3.
- Avoid “submit”, “utilize”, “reserve”, “inventory”, “transaction” in consumer copy. Admin may use operational language.

### 13.2 Action vocabulary

| Moment                        | Copy                                         | Result                      |
| ----------------------------- | -------------------------------------------- | --------------------------- |
| Browse CTA                    | `Browse events`                              | Browse page                 |
| Event CTA                     | `Find seats`                                 | Seat map                    |
| Section link                  | `View map`                                   | Seat map scoped to section  |
| Selection CTA                 | `Continue to payment`                        | Creates hold, then checkout |
| Demo commit                   | `Pay $128.00`                                | Confirmation                |
| Checkout cancel               | `Cancel checkout`                            | Seat map; hold released     |
| Confirmation                  | `You’re in.`                                 | Ticket stub                 |
| Ticket access                 | `View my tickets`                            | My tickets                  |
| Booking access                | `View tickets`                               | Booking details             |
| Sign in                       | `Email me a sign-in link`                    | One-time link sent          |
| Resend verification (sign-up) | `Resend` → `Resend in 45s`                   | New verification link sent  |
| Resend verification (verify)  | `Send a new link` → `Send a new link in 45s` | New verification link sent  |
| Remove                        | `Remove` → toast `Seat removed.`             | Seat released               |

One action keeps one name through the flow. “Hold” is the product term; “reserve” does not appear. “Seats” while choosing, “tickets” after payment.

### 13.3 Pricing language

- Browse: `From $64` with `incl. fees` beneath.
- Event: `From $64 incl. fees`.
- Selection: `2 × $64` and `Fees included`.
- Checkout: one all-in line (`2 × $64`); total equals the quote.
- Confirmation: total, no new charges, no payment method.
- Trust line: “Fees are included in the price you saw.” Use this exact phrasing on checkout and confirmation.
- Do not write “No fees” or “zero fees”. Fees exist; they are included.
- Cancellations: “Cancelled. Your seats are back on sale.” No refund-instrument copy.

### 13.4 States and errors

| Situation                           | Copy                                                                                                 | Action                                |
| ----------------------------------- | ---------------------------------------------------------------------------------------------------- | ------------------------------------- |
| No search results                   | `No events match “jazz in Baltimore”. Try a city or a different date.`                               | `Clear filters` / `Browse all events` |
| Seat taken during selection         | `Balcony C, row C, seat 4 was just taken. We removed it from your cart.`                             | Dismiss                               |
| Cart seat unavailable at reserve    | `Balcony C, row C, seat 4 is no longer available. Remove it to continue.`                            | `Remove seat`                         |
| Hold creation conflict              | `Balcony C, row C, seat 4 was taken before your hold started. Nothing was held.`                     | `Select seats again`                  |
| Hold expired                        | `Your hold expired. The seats went back on sale.`                                                    | `Select seats again`                  |
| Demo booking failed                 | `We couldn’t record the demo booking. Try again.`                                                    | `Try again`; Pay disabled             |
| Cancel failed                       | `We couldn’t release your seats. Try again.`                                                         | `Try again`; hold kept                |
| Network failure                     | `We couldn’t load the seat map. Check your connection and try again.`                                | `Try again`                           |
| Sold out                            | `This show is sold out. Join the waitlist to hear if seats are released.`                            | `Join waitlist`                       |
| Max seats                           | `Only 8 seats per order. Remove a seat to add another.`                                              | Dismiss                               |
| No tickets                          | `No tickets yet. When you book, they’ll appear here.`                                                | `Browse events`                       |
| No past tickets                     | `No past tickets. Tickets from past shows will collect here.`                                        | None                                  |
| Booking not found                   | `This booking isn’t here. It may have been removed, or you may be signed in to a different account.` | `My tickets` / `Browse events`        |
| Booking load failed                 | `We couldn’t load this booking. Check your connection and try again.`                                | `Try again` / `My tickets`            |
| Sign-in link sent                   | `Check your email. The link expires in 15 minutes.`                                                  | `Use a different email`               |
| Sign-in link expired                | `That link has expired. Send a new one.`                                                             | `Send a new link`                     |
| Verification required after sign-up | `We sent a verification link to {email}. Verify your email to buy tickets`                           | `Resend`                              |
| Verification link expired           | `Link expired. Enter your email and we’ll send a new verification link.`                             | `Send a new link`                     |
| Verification failed                 | `We couldn’t verify your email. Enter your email and we’ll send a new verification link.`            | `Send a new link` / `Contact support` |
| Empty venue/section                 | `No seats are currently for sale in this section.`                                                   | `View all sections`                   |

No destructive confirmation for removing an unheld seat. Cancelling a paid booking follows policy and uses a confirmation dialog with the refund amount stated.

### 13.5 Sample content

Use this content in mocks and seeds. Names are fictional; cities are real.

| Date              | Event                            | Venue                  | City           | From |
| ----------------- | -------------------------------- | ---------------------- | -------------- | ---- |
| Sat, Mar 13, 2027 | Mira Sol: Night Bloom Tour       | Meridian Theatre       | Washington, DC | $64  |
| Fri, Mar 19, 2027 | Indigo Hours                     | Pier 14 Ballroom       | Baltimore, MD  | $38  |
| Sun, Mar 21, 2027 | The Lantern Room: Winter Program | Meridian Theatre       | Washington, DC | $52  |
| Sat, Apr 3, 2027  | Sable Arcade                     | Harbor Lights Pavilion | Norfolk, VA    | $45  |
| Thu, Apr 8, 2027  | Northbound Comedy Night          | Atlas Room             | Washington, DC | $29  |
| Sat, Apr 17, 2027 | Meridian Symphony: Rachmaninoff  | Meridian Concert Hall  | Washington, DC | $35  |
| Sun, May 2, 2027  | Capital Derby                    | Foundry Arena          | Washington, DC | $58  |

Sample order: Balcony C, Row C, Seats 4 and 5, $64 each. Total $128.00. Order LT-7F3K9Q. Email `james@example.com`.

---

## 14. Accessibility

Target WCAG 2.2 AA across consumer and admin surfaces.

**Color and visibility**

- Body text meets 4.5:1; large text meets 3:1; control boundaries meet 3:1.
- Red text below 24px is Signal Ink, never Brand Red.
- Color is never the only indicator. Seat states use fill, border, hatch, icon, and accessible names.
- Focus is a 2px ink outline with 2px offset; 2px paper on ink surfaces. Form fields and full-row links use an inset ring (`outline-offset: -2px`) so the ring stays inside the control. Use `:focus-visible` so pointer clicks do not draw rings while keyboard focus always does.
- Do not hide focus outlines for aesthetic reasons.

**Targets and input**

- Primary controls 48px high. Minimum target 24×24px, with 8px separation where the layout allows. Seat targets touch by design; the list view provides 44px rows.
- Seats have 24px hit areas at 100% zoom, meeting the WCAG 2.2 minimum; the list view provides 44px rows.
- Sign-in and account inputs are 48px, labeled, and use `autocomplete`, `inputmode`, and `enterkeyhint` appropriately. Checkout has no inputs.
- Inverse fields on ink surfaces: transparent background, 1px Mist border, paper text and label; focus is a 2px paper outline.
- No placeholder-only labels. Error messages are linked with `aria-describedby`; an error summary receives focus on submit.

**Keyboard**

- Logical DOM order matches visual order, including the seat map summary.
- The seat map supports arrow keys, Enter/Space, +/−, Escape. A “Skip seat map” link precedes it.
- Filters, tabs, dialogs, and sheets use standard disclosure and focus-trap behavior. Escape closes; focus returns to the trigger.
- The category tab row scrolls into view on focus and never traps scroll.

**Time limits**

- No countdown runs during seat selection. A 10-minute hold starts when the user continues to payment and is essential to inventory; it cannot be extended.
- During checkout, announce remaining hold time at 5:00, 2:00, 1:00, and 0:30 via `aria-live="polite"`.
- The visual seconds counter is not a live region.
- On expiry, state clearly that seats were released and offer immediate re-selection.

**Live updates**

- Seat loss announcements are polite and specific.
- Availability changes that do not affect the current selection are not announced.
- Toasts use `role="status"` or `role="alert"` appropriately and remain long enough to read.

**Content**

- Page `<title>` names the event and date: “Mira Sol: Night Bloom Tour, Mar 13 | LiveTickets”.
- Headings are hierarchical; do not skip levels for visual size.
- Images have meaningful alt text or are marked decorative. QR has a text equivalent with order, seats, and event.
- Links describe their destination; “Learn more” requires context.
- The ticket is readable as plain text at 200% zoom and in email.

**Motion and zoom**

- Reduced motion removes transitions, progress animation, and smooth scroll.
- No content relies on hover.
- Reflow at 320px with no horizontal page scroll. The seat map pans within its frame; the list view remains available.
- Text spacing overrides do not clip labels or prices.

**Testing**

- Keyboard-only pass through browse, filters, seat map, checkout, and confirmation.
- NVDA on Windows and VoiceOver on iOS for the timer, seat states, and confirmation.
- Contrast checks on paper, white, and ink surfaces.
- 200% zoom and 320px width.
- Payment decline and hold expiry with a screen reader.

---

## 15. Implementation notes

### 15.1 Tokens

Replace the current theme values in `packages/ui/src/styles/globals.css`. Keep semantic shadcn names so primitives continue to work.

```css
:root {
  /* Brand */
  --brand-red: oklch(0.6546 0.1899 28.58); /* #EE5648 */
  --brand-ink: oklch(0.2889 0.0619 247.56); /* #0D2D48 */

  /* Neutrals */
  --paper: oklch(0.987 0.002 247); /* #FAFBFC */
  --white: oklch(1 0 0);
  --concrete: oklch(0.945 0.004 247); /* #EBEDEF */
  --ash: oklch(0.86 0.008 247); /* #CDD2D6 */
  --line-strong: oklch(0.64 0.01 247); /* #858D95 */
  --slate: oklch(0.48 0.02 247); /* #555F69 */
  --mist: oklch(0.78 0.02 247); /* #AEB9C4 */
  --ink-hover: oklch(0.36 0.055 247.56); /* #244059 */
  --ink-active: oklch(0.24 0.055 247.56); /* #052138 */

  /* Signal */
  --signal: oklch(0.52 0.19 28.58); /* #BE241D */
  --red-wash: oklch(0.94 0.03 28.58); /* #FFE4E0 */

  /* Semantic mapping */
  --background: var(--paper);
  --foreground: var(--brand-ink);
  --card: var(--white);
  --card-foreground: var(--brand-ink);
  --popover: var(--white);
  --popover-foreground: var(--brand-ink);
  --primary: var(--brand-ink);
  --primary-foreground: var(--paper);
  --secondary: var(--concrete);
  --secondary-foreground: var(--brand-ink);
  --muted: var(--concrete);
  --muted-foreground: var(--slate);
  --accent: var(--concrete);
  --accent-foreground: var(--brand-ink);
  --destructive: var(--signal);
  --destructive-foreground: var(--paper);
  --border: var(--ash);
  --input: var(--line-strong);
  --ring: var(--brand-ink);

  --radius: 0rem;
  --font-sans: var(--font-archivo), "Helvetica Neue", Helvetica, Arial, sans-serif;
  color-scheme: light;
}
```

- Delete the `.dark` block.
- Set every radius token explicitly to `0`; `calc(var(--radius) - 4px)` currently produces a negative value.
- Set every `--shadow-*` token to `none`.
- Keep `--spacing: 0.25rem` and use the 4px scale. Ban off-scale spacing utilities in review.
- Add the palette to `@theme inline` so utilities can reference every role: `--color-paper`, `--color-white`, `--color-concrete`, `--color-ash`, `--color-line-strong`, `--color-slate`, `--color-mist`, `--color-brand-ink`, `--color-ink-hover`, `--color-ink-active`, `--color-brand-red`, `--color-signal`, `--color-red-wash`.
- Remove `--chart-*` and sidebar tokens from the consumer theme; admin uses the same palette. If shadcn primitives require them, map them to ink, slate, and red only.

### 15.2 Grid and layout

```css
.container {
  width: 100%;
  max-width: 1408px;
  margin-inline: auto;
  padding-inline: 1rem;
}
@media (min-width: 768px) {
  .container {
    padding-inline: 2rem;
  }
}
.grid-12 {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 1rem;
}
@media (min-width: 768px) {
  .grid-12 {
    grid-template-columns: repeat(8, minmax(0, 1fr));
    gap: 1.5rem;
  }
}
@media (min-width: 1024px) {
  .grid-12 {
    grid-template-columns: repeat(12, minmax(0, 1fr));
    gap: 1.5rem;
  }
}
```

- Tailwind also ships a `container` utility. Do not define a second class with that name; either configure Tailwind’s container centrally or name this `.page-container` and use it everywhere.
- Use CSS grid for page-level layout; flexbox for row internals.
- Components do not set their own outer margins. Parents control page rhythm with the spacing scale.
- Avoid arbitrary values. When a grid span is needed, use `col-span-*` with named constants; do not nudge with pixels.

### 15.3 Type implementation

- Load Archivo through `next/font/google` in `apps/web/src/app/layout.tsx`, assign `--font-archivo`, and keep `font-sans` mapped to it.
- Do not load a second family.
- Add a `.tabular` utility: `font-variant-numeric: tabular-nums lining-nums;`.
- Set display tracking through tokens, not ad hoc classes.
- Keep `antialiased`; it suits the grotesque at these sizes.

### 15.4 Component ownership

- `packages/ui`: Button, Input, Select, Checkbox, Dialog, Sheet, Tabs, Table, StatusLabel, Toast, Separator.
- `apps/web`: EventRow, EventCard, DateStamp, Price, AvailabilityLabel, SeatMap, SeatLegend, OrderSummary, HoldTimer, TicketStub, QrBlock, FilterRail, SearchDialog, VenueFacts, SignInForm, WaitingRoom.
- Build EventRow and DateStamp first; every listing surface depends on them.
- Do not add radius or shadow props to shared primitives. If a consumer needs them, the design is wrong.

### 15.5 Seat map implementation

- Render the map as SVG with a viewBox and percentage sizing. Seat coordinates come from the venue layout, not hand-authored paths per event.
- Seat state is a data attribute (`data-state="available|selected|held|sold|accessible|unavailable"`); styles come from tokens and CSS patterns.
- Hit areas are larger than the visual squares via transparent rects.
- Use `aria-pressed` on seat buttons, with an accessible name containing section, row, seat, price, and state.
- The list view is a real table, not a visual alternative.
- Availability arrives via SSE; patch only changed seats. Keep a client map of seat IDs to nodes.
- No server-side hold is created during seat selection. The checkout hold timer derives from the server hold expiry returned by the reserve action, not a local 10:00 countdown, to survive clock drift and reconnects.
- Prevent layout shift by fixing the map frame height per breakpoint.

### 15.6 Checkout implementation

- Checkout is a read-only review of the hold. Render no card, billing, or payment-method fields and send no payment data.
- “Pay $128.00” calls the demo booking action once, disables itself, then routes to 11.6 Confirmation. Confirmation is the success state; there is no decline path.
- “Cancel checkout” calls the hold release endpoint while the hold is active, then routes back to the event seat map. Expired holds skip the release call.

### 15.7 Images and performance

- Use `next/image` with explicit `width`/`height` and `sizes`. Only the home hero uses `priority`.
- Reserve aspect ratios; never let an image load change layout.
- No blur placeholders; use Concrete.
- Avoid autoplay video, icon fonts, and large client components for static sections.
- Keep the event row a server component where possible; the seat map/cart and checkout hold timer are the client islands.
- Set `theme-color: #FAFBFC`.

### 15.8 Print

- A dedicated print stylesheet for the confirmation stub: hide header, footer, navigation, and actions; set 16mm margins; QR 160px; remove backgrounds; keep 1px rules.
- Test in Chrome print preview and Safari; the QR must remain scannable.

### 15.8 What to remove from the current app

- The `.dark` theme block.
- `--radius` calculations that allow nonzero radii.
- All shadow tokens and utility usage.
- The smooth scroll rule in `apps/web/src/app/globals.css`.
- The serif and monospace font tokens from consumer UI; Archivo plus tabular numerals covers both roles.
- Any rounded card, pill, or gradient utility that arrives with a new component.

---

## 16. QA checklist

Before shipping any screen:

- [ ] No border-radius, box-shadow, drop-shadow, backdrop-blur, or gradient.
- [ ] Structural hairlines are 1px; control borders use `--line-strong`; focus is 2px ink; no 3px borders.
- [ ] Red appears only in the permitted roles and occupies ≤5% of the screen.
- [ ] No Brand Red text below 24px; red text uses Signal Ink.
- [ ] Layout verified at 360, 768, 1024, 1440, and 1920.
- [ ] No horizontal page scroll at 320px or 200% zoom.
- [ ] Prices are all-in from list to checkout; totals match to the cent.
- [ ] Checkout collects no payment data; no card, CVC, or billing fields appear.
- [ ] The primary button is ink; no red fills.
- [ ] Every interactive state has explicit hover, focus, active, disabled, loading, error, empty, and success designs.
- [ ] Keyboard-only path works for filters, seat map, checkout, and dialogs.
- [ ] The seat map has a working list view and 24px seat targets that do not overlap.
- [ ] No server-side hold or countdown is created during seat selection; cart changes are local until “Continue to payment”.
- [ ] Checkout hold timer announcements fire at 5:00, 2:00, 1:00, 0:30; expiry is announced.
- [ ] Reduced motion removes transitions and progress animation.
- [ ] Images have alt text or are marked decorative; QR has a text equivalent.
- [ ] Action names match across the flow (“Continue to payment” → checkout hold → “Pay $128.00” / “Cancel checkout”).
- [ ] No middot metadata strings, no all-caps labels outside ticket microprint and QR entry copy, no arrow glyphs appended to links.
- [ ] Empty, error, and loading states exist for every fetch.
- [ ] Print preview of the ticket is legible and the QR scans.
- [ ] Copy contains no exclamation marks, jokes, or invented urgency.
- [ ] Successful sign-up sets no session and shows the verification-required message with a “Resend” action.
- [ ] Resend cooldown and confirmation dialog behave as specified in 11.11.
- [ ] The verify page handles expired and error responses with an email field and a “Send a new link” action; success points to sign-in.
- [ ] Buying requires a verified account; browsing and seat selection do not.
- [ ] The global error owns its document, fonts, and styles, and its only primary action calls `retry()`.
- [ ] The not-found page keeps the normal header and footer, uses `display-2`, and has no illustration or giant status numeral.

---

## 17. Assumptions and open decisions

**Assumptions**

- English only, US venues, USD, one timezone per venue.
- Light mode only.
- Mobile web, no native app.
- Accounts are identified by email; sign-in uses a one-time link that expires after 15 minutes, and no password is stored.
- Primary inventory only; no resale, no seller identities, no ratings.
- Maximum 8 seats per order (working limit; confirm with product).
- No countdown runs during seat selection. A 10-minute hold starts when the server confirms the reserve action at checkout and is fixed, not extendable.
- Prices are known before seat selection and quoted all-in.
- Sales tax is out of scope for the demo. If it is added, it must be quoted before seat selection so the all-in promise holds.
- Seat map data comes from venue layouts; the list view ships with the map.
- General admission is out of scope for v1. If added, it needs a quantity stepper and a non-map selection state; do not reuse the assigned-seat map.
- Browse is list-based. There is no geographic map discovery, recommendation rail, or dynamic pricing in v1.
- The waiting room is below-the-line and uses the centered single-column layout.
- Unverified accounts cannot sign in; verification is resumed from the sign-up confirmation or the emailed link, not from a session banner.

**Open decisions**

- Confirm the 8-seat order limit with product.
- Confirm the pricing API can quote all-in per seat before selection.
- Choose the photography source and licensing for seed events.
- Legal review of “Fees are included in the price you saw.” in each launch jurisdiction.
- Decide whether accessible seating is bookable online or by phone; the UI reserves both an accessible seat state and a contact path.
- Verify the LiveTickets name and wordmark against trademark search before launch.
- Decide whether the waitlist is in scope for v1; the sold-out state assumes it exists.
