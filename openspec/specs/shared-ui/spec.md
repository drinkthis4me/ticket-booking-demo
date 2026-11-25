# shared-ui Specification

## Purpose

Provide a shared Tailwind CSS v4 and shadcn/ui package that owns design tokens, styling entry points, and reusable React primitives for workspace applications.

## Requirements

### Requirement: Shared UI package exists at the designated path
The system SHALL include a private workspace package located at `packages/ui` with package name `@ticket-booking/ui`.

#### Scenario: Shared UI package is initialized
- **WHEN** workspace dependencies are installed for the monorepo
- **THEN** `packages/ui` is discovered as a workspace member and `apps/web` can resolve `@ticket-booking/ui`

### Requirement: Shared UI package exposes stable public entry points
The `packages/ui` package SHALL expose documented package exports for UI components, shared utilities, and the global stylesheet so consumers do not rely on internal source paths.

#### Scenario: Consumer imports a shared component
- **WHEN** `apps/web` imports a UI component from `@ticket-booking/ui`
- **THEN** the import resolves through a declared package export and TypeScript can type-check the component props

#### Scenario: Consumer imports the shared stylesheet
- **WHEN** `apps/web` imports the shared theme stylesheet from `@ticket-booking/ui`
- **THEN** the stylesheet is included in the app build and provides the shadcn/ui theme tokens and base styles, while the app supplies the Tailwind layers

### Requirement: Shared UI package provides a Tailwind CSS v4 and shadcn/ui foundation
The `packages/ui` package SHALL include shared LiveTickets theme tokens and base styles for Tailwind CSS v4, a class-name utility, and shadcn configuration that targets the package as the component destination. The consuming app SHALL own the Tailwind entry point and scan the package source.

#### Scenario: Styling foundation is available
- **WHEN** a shared component uses Tailwind utility classes and theme tokens
- **THEN** the consuming app generates those classes by scanning `packages/ui` and renders them with the package's design tokens

#### Scenario: shadcn CLI targets the shared package
- **WHEN** a developer runs the shadcn CLI from `apps/web` to add a UI component
- **THEN** the component is installed under `packages/ui` and imports are rewritten to the package's public exports

### Requirement: Shared UI package is consumed as source
The `packages/ui` package SHALL be consumable as TypeScript/TSX source without requiring a separate build artifact before an app builds or type-checks.

#### Scenario: App builds without a UI build step
- **WHEN** `apps/web` is built or type-checked without running a build script for `packages/ui`
- **THEN** the app resolves and compiles the package's source components successfully

### Requirement: Shared UI package ships baseline primitives
The `packages/ui` package SHALL export at least one reusable React primitive that workspace apps can render without copying component source into the app.

#### Scenario: Web app renders a shared primitive
- **WHEN** `apps/web` renders the shared button primitive
- **THEN** the rendered element includes the component's expected markup, classes, and accessible attributes

### Requirement: Shared theme implements the LiveTickets color palette
The shared theme SHALL define every palette token in `apps/web/DESIGN.md` §4.1, map each role into Tailwind theme colors, and keep the semantic shadcn names so existing primitives continue to resolve.

#### Scenario: Brand and neutral tokens resolve
- **WHEN** a consumer applies `bg-paper`, `text-brand-ink`, `border-ash`, `text-slate`, or `bg-concrete`
- **THEN** each utility resolves to its documented LiveTickets color

#### Scenario: Semantic tokens map to brand roles
- **WHEN** a primitive uses the semantic tokens `background`, `foreground`, `primary`, `secondary`, `muted`, `border`, `input`, or `ring`
- **THEN** the resolved color matches the corresponding LiveTickets role instead of a generic neutral

#### Scenario: Signal red is available without becoming the primary action color
- **WHEN** a consumer applies `text-signal`, `border-signal`, or `bg-red-wash`
- **THEN** the signal color renders while `primary` remains brand ink

### Requirement: Shared theme is light mode only
The shared theme SHALL provide exactly one light palette and SHALL NOT define a dark theme block, a dark color-scheme, or dark-variant overrides.

#### Scenario: Dark class has no effect
- **WHEN** any element renders inside an ancestor with `class="dark"`
- **THEN** page and component colors remain the LiveTickets light palette

### Requirement: Shared theme enforces square surfaces and no elevation
The shared theme SHALL set every radius token to zero and every shadow token to none, and SHALL NOT expose radius or shadow variants through shared primitives.

#### Scenario: Radius utilities produce square corners
- **WHEN** a consumer or shared primitive applies a Tailwind radius utility
- **THEN** the computed border radius is `0`

#### Scenario: Shadow utilities produce no elevation
- **WHEN** a consumer or shared primitive applies a Tailwind shadow utility
- **THEN** the computed box shadow is `none`

### Requirement: Shared theme defines the LiveTickets type system
The shared theme SHALL expose the Archivo-first sans-serif family, the documented display, body, small, caption, price, and micro type tokens, and a tabular numerals utility.

#### Scenario: Sans-serif resolves to Archivo
- **WHEN** a page applies the shared `font-sans` token
- **THEN** the rendered family is the loaded Archivo variable font with Helvetica-family fallbacks and no `system-ui` fallback

#### Scenario: Display tokens carry size, weight, line height, and tracking
- **WHEN** a consumer applies a display, title, body, caption, price, or micro type token
- **THEN** the rendered size, weight, line height, and tracking match the values documented for that token at the active breakpoint

#### Scenario: Tabular numerals utility applies to prices and dates
- **WHEN** a consumer applies the shared tabular utility
- **THEN** rendered numerals use tabular lining figures

### Requirement: Shared theme provides the 4px spacing scale and page grid
The shared theme SHALL keep a 4px base spacing unit and SHALL provide a page container and a responsive 4/8/12-column grid with the documented max width, gutters, and outer padding.

#### Scenario: Page container respects the design width
- **WHEN** the page container renders on a viewport at or above the wide breakpoint
- **THEN** its content box is capped at 1344px and it is horizontally centered with 32px inline padding

#### Scenario: Grid columns change with breakpoints
- **WHEN** the page grid renders below 768px, from 768px to 1023px, and at or above 1024px
- **THEN** it exposes 4, 8, and 12 equal columns respectively with 16px then 24px gaps

### Requirement: Shared UI package exports the LiveTickets base primitive set
The `packages/ui` package SHALL export Button, Input, Select, Checkbox, Dialog, Sheet, Tabs, Table, StatusLabel, Toast, and Separator from public component entry points.

#### Scenario: Consumer imports every base primitive
- **WHEN** `apps/web` imports each listed primitive from `@ticket-booking/ui/components/*`
- **THEN** every import resolves and type-checks without reaching into package internals

### Requirement: Button primitive implements the LiveTickets variants and sizes
The shared Button SHALL provide primary, secondary, tertiary, and destructive variants and small, medium, and large sizes with square corners, sentence-case labels, ink-focused rings, and no red primary fill.

#### Scenario: Variant styles are distinct
- **WHEN** the Button renders in primary, secondary, tertiary, and destructive variants
- **THEN** each variant matches its documented fill, border, text, hover, active, and focus treatment

#### Scenario: Destructive uses signal styling
- **WHEN** the Button renders in the destructive variant
- **THEN** it uses a paper fill, a 1px signal border, and signal text rather than a red fill

#### Scenario: Disabled and loading states stay readable
- **WHEN** the Button is disabled or `aria-busy="true"`
- **THEN** it is not activatable, keeps its width, and renders the documented disabled colors without a spinner

### Requirement: Form primitives implement the documented field states
The shared Input, Select, and Checkbox SHALL render visible labels above the control, 1px strong borders, square corners, ink focus rings, and explicit error and disabled states using signal tokens and accessible attributes.

#### Scenario: Error state is announced and styled
- **WHEN** an Input renders with `aria-invalid="true"` and an error message
- **THEN** the control uses a signal border and red-wash fill and the message is associated for assistive technology

#### Scenario: Focus ring sits inside the control
- **WHEN** a form control receives keyboard focus
- **THEN** a 2px ink ring renders inside the control boundary with the border unchanged

#### Scenario: Select and Checkbox stay native
- **WHEN** a Select or Checkbox renders
- **THEN** the Select uses a native element and the Checkbox uses a 16px square with an ink checked state

### Requirement: Overlay primitives use ink borders and square corners
The shared Dialog and Sheet SHALL render on a paper or white surface with a 1px ink border, no radius, no shadow, and an ink backdrop overlay, trapping focus and closing on Escape.

#### Scenario: Dialog opens and closes accessibly
- **WHEN** a Dialog opens and the user presses Escape
- **THEN** the dialog closes, focus returns to its trigger, and no shadow or rounded corner is rendered

#### Scenario: Sheet is full-width on compact viewports
- **WHEN** a Sheet opens below 768px
- **THEN** it anchors to the viewport edge at full width with a 1px ink border and no shadow

### Requirement: Tabs, Table, and Separator implement the ledger visual grammar
The shared Tabs SHALL use a 2px ink active underline over a 1px ash baseline, the Table SHALL use 1px row rules with tabular numerals, and the Separator SHALL render a 1px ash hairline.

#### Scenario: Active tab is underlined, not filled
- **WHEN** a Tabs trigger is active
- **THEN** it renders with a 2px ink bottom rule and no filled background or pill shape

#### Scenario: Table rows are ruled
- **WHEN** a Table renders rows
- **THEN** rows are separated by 1px ash rules without cell borders or card wrappers

### Requirement: Status and toast primitives are text first
The shared StatusLabel SHALL render status as 12/500 caption text with no pill, dot-only indicator, border, background fill, radius, shadow, or decorative glyph, SHALL expose variants matching the shared lifecycle and ticket availability DTO values, and the shared Toast SHALL render with a 1px ink border, no shadow, and the correct live-region role for success and error messages.

#### Scenario: Status label does not rely on color
- **WHEN** a StatusLabel renders `upcoming`, `ongoing`, `ended`, `cancelled`, `not_available`, `available`, `low`, `sold_out`, or `temporarily_unavailable`
- **THEN** the label text states the status and color is secondary

#### Scenario: Status label uses caption text without decoration
- **WHEN** a StatusLabel renders any DTO variant
- **THEN** it uses the 12/500 caption token with text only, with no border, background fill, radius, shadow, dot, icon, or decorative glyph

#### Scenario: Status label exposes exact DTO variants
- **WHEN** a consumer passes any lifecycle or ticket availability DTO value as the label variant
- **THEN** the rendered variant metadata exposes that exact value and no ad-hoc alias is required

#### Scenario: Status label variants are DTO-typed
- **WHEN** a consumer supplies a variant that is neither a lifecycle nor a ticket availability DTO value
- **THEN** TypeScript rejects the value at compile time

#### Scenario: Status label styling follows the LiveTickets roles
- **WHEN** a StatusLabel renders `low`
- **THEN** it uses Signal text
- **WHEN** it renders `upcoming`, `ongoing`, or `not_available`
- **THEN** it uses Brand Ink text
- **WHEN** it renders `available`, `sold_out`, `ended`, `cancelled`, or `temporarily_unavailable`
- **THEN** it uses Slate text

#### Scenario: Toast exposes the right live-region role
- **WHEN** a Toast renders a success or error message
- **THEN** success uses `role="status"`, error uses `role="alert"`, and both use a white surface with a 1px ink border and no shadow
