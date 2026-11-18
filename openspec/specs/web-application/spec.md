# web-application Specification

## Purpose

Provide a Next.js frontend application in the monorepo as the user-facing web entrypoint.

## Requirements

### Requirement: Next.js app exists at the designated path
The system SHALL include a Next.js application located at `apps/web` within the monorepo workspace.

#### Scenario: Frontend application path is initialized
- **WHEN** the monorepo scaffold is created
- **THEN** `apps/web` contains a Next.js application with its own package manifest and framework configuration

### Requirement: Web app participates in workspace workflows
The `apps/web` application SHALL be runnable and verifiable through workspace-managed scripts/tasks defined for the monorepo.

#### Scenario: Developer starts the web app from the workspace
- **WHEN** a developer runs the documented workspace or app-level development task for `apps/web`
- **THEN** the Next.js development server starts using the app's configured scripts

### Requirement: Web app can consume shared type contracts
The `apps/web` application SHALL be able to import TypeScript types from `packages/types` as part of the workspace setup.

#### Scenario: Frontend imports a shared type
- **WHEN** `apps/web` source imports a type exported by `packages/types`
- **THEN** TypeScript can resolve and type-check the import within the workspace configuration

### Requirement: Web app consumes the shared UI package
The `apps/web` application SHALL declare a workspace dependency on `@ticket-booking/ui` and import shared primitives through the package's public exports instead of copying their source.

#### Scenario: Web page renders a shared primitive
- **WHEN** a developer opens the home page in `apps/web`
- **THEN** the page renders a primitive imported from `@ticket-booking/ui` with the package's styles applied

#### Scenario: Shared UI imports type-check in the app
- **WHEN** `apps/web` type-checks its source
- **THEN** imports from `@ticket-booking/ui` resolve with their TypeScript types

### Requirement: Web app loads shared UI styles through its build
The `apps/web` application SHALL own its Tailwind CSS v4 entry point, import the shared theme stylesheet from `@ticket-booking/ui`, and scan both its own source and `packages/ui` source.

#### Scenario: Production build emits shared styles
- **WHEN** `apps/web` is built for production
- **THEN** the output CSS includes Tailwind utilities used by both web app source and shared UI source

#### Scenario: Shared styles are applied globally
- **WHEN** the root layout imports the app's global stylesheet and renders any page
- **THEN** the shadcn/ui theme tokens and base styles from the shared stylesheet apply across the app

### Requirement: Web app supports source-transpiled workspace packages
The `apps/web` application SHALL support consuming workspace packages that ship TypeScript/TSX source without prebuilt output.

#### Scenario: Build succeeds with no UI build artifact
- **WHEN** `apps/web` is built while `packages/ui` has no `dist` output
- **THEN** Next.js transpiles the package source and the build completes successfully

### Requirement: Web app validates shared contract data at runtime
The `apps/web` application SHALL validate booking summary data with the schema exported by `@ticket-booking/types` before rendering it, so only contract-compliant values are displayed.

#### Scenario: Valid booking data is rendered
- **WHEN** the web app receives a booking summary that satisfies the shared contract
- **THEN** the validated booking summary is rendered on the page

#### Scenario: Invalid booking data is not rendered
- **WHEN** the web app receives a booking summary that violates the shared contract
- **THEN** validation fails and the invalid value is not rendered as a successful booking summary

#### Scenario: Schema import resolves in the web build
- **WHEN** the web app builds or type-checks source that imports a booking schema from `@ticket-booking/types`
- **THEN** the schema import resolves and the app compiles successfully

### Requirement: Web app provides the LiveTickets typeface to the shared theme
The `apps/web` application SHALL load the Archivo variable font in the root layout and expose it through the CSS variable consumed by the shared `font-sans` token, with no second font family.

#### Scenario: Rendered pages use Archivo
- **WHEN** any page in `apps/web` renders
- **THEN** the shared `font-sans` token resolves to the app-loaded Archivo font with Helvetica-family fallbacks

#### Scenario: Font loading does not shift or block rendering
- **WHEN** the first page load occurs
- **THEN** the font is loaded with swap behavior and no second font family is requested by the layout

### Requirement: Web app defers motion and theme defaults to the design system
The `apps/web` global stylesheet SHALL NOT override the design system with smooth scrolling, a dark theme, or off-system radius and shadow rules.

#### Scenario: Page scrolling is immediate
- **WHEN** a user navigates to an in-page anchor or changes route
- **THEN** scrolling is not animated and no smooth-scroll rule applies

#### Scenario: No dark theme is shipped
- **WHEN** the app renders on a device with a dark color-scheme preference
- **THEN** the page still renders the LiveTickets light palette

### Requirement: Home page opens with the box-office hero
The home page SHALL open with a hero containing the H1 “The seat is yours.”, the supporting line “Concerts, comedy, theater, and the games that matter, sold straight from the box office.”, a primary “Browse events” action, and a secondary “See what’s on this week” text action.

#### Scenario: Hero renders with its required copy
- **WHEN** a visitor opens the home page
- **THEN** the page shows the hero H1, supporting line, primary browse action, and secondary text action

#### Scenario: Featured event caption sits below the image
- **WHEN** the hero displays a featured event image
- **THEN** the event date, title, and venue appear below the image on paper, never overlaid on the photograph

### Requirement: Home page groups events with category tabs
The home page SHALL provide a row of category tabs with counts, using the labels Concerts, Comedy, Theater, Sports, and Festivals, and SHALL mark the current category as active with an ink underline.

#### Scenario: Category tabs show counts
- **WHEN** the home page renders
- **THEN** each category tab displays its name and event count in parentheses

#### Scenario: Compact tabs stay reachable
- **WHEN** the viewport is narrower than 768px
- **THEN** the category row scrolls horizontally without a visible scrollbar and every tab remains keyboard reachable

### Requirement: Home page lists events on sale as ruled rows
The home page SHALL list events on sale using the event-row layout, showing a date stamp, event title, venue and city, availability when present, and an all-in “From” price with an “incl. fees” note, plus a total event count and a link to all events.

#### Scenario: Event row shows the signature fields
- **WHEN** an event appears in the “On sale now” list
- **THEN** its row shows the weekday and date stamp, title, venue and city, and right-aligned price

#### Scenario: Availability is stated from data
- **WHEN** an event has low availability
- **THEN** the row shows the text “Low availability” below the venue, and the label is not shown for events without that data

#### Scenario: Sold-out events remain listed
- **WHEN** an event is sold out
- **THEN** the row remains in the list and shows “Sold out” in Slate rather than red

#### Scenario: The whole row is one link
- **WHEN** a visitor activates anywhere in an event row
- **THEN** navigation goes to that event, and keyboard focus draws an inset ink outline on the row

### Requirement: Home page promotes just-announced events as editorial cards
The home page SHALL present just-announced events as borderless editorial cards with a 3:2 image, date, title, and venue, arranged three-up on wide, two-up on medium, and one-up on compact.

#### Scenario: Cards show a published price or the on-sale date
- **WHEN** an announced event has published pricing
- **THEN** its card shows the price; otherwise the card shows the on-sale date

#### Scenario: Card hover does not move the image
- **WHEN** a visitor hovers an editorial card
- **THEN** only the title underline changes

### Requirement: Home page states the box-office trust strip
The home page SHALL show a three-item trust strip covering official box office, fees included in the price, and mobile entry, using the exact copy from the design brief.

#### Scenario: Trust items appear before the footer
- **WHEN** a visitor reaches the end of the page content
- **THEN** the three trust statements appear above the footer

### Requirement: Site header and footer are present on the home page
The home page SHALL render a site header with the LiveTickets wordmark, Events, Venues, and My tickets navigation, search, and sign in, and an ink footer with four link groups, a newsletter field labeled “Presale codes and on-sale dates”, a “Sign up” action, and a legal line.

#### Scenario: Header navigation is complete
- **WHEN** the home page renders on a wide viewport
- **THEN** the header shows the wordmark, the three navigation links, a search field labeled “Search events, artists, venues”, and sign in

#### Scenario: Compact header reduces to essentials
- **WHEN** the viewport is narrower than 768px
- **THEN** the header shows the wordmark, a menu control, and a search control, with no inline navigation

#### Scenario: Footer groups collapse on compact
- **WHEN** the viewport is narrower than 768px
- **THEN** the footer link groups stack and the newsletter sign-up remains operable

### Requirement: Home content is typed catalog data
The home page SHALL render its events, categories, and announcements from a single typed catalog source, and SHALL NOT display scarcity, prices, or dates that the source does not provide.

#### Scenario: Missing imagery uses the date-stamp fallback
- **WHEN** a catalog item has no image
- **THEN** its image slot renders a Concrete field with the date stamp in Brand Ink, without an icon or illustration

#### Scenario: Counts agree with listed content
- **WHEN** the page displays totals or category counts
- **THEN** those numbers come from the same catalog source as the rows and cards

### Requirement: Home page follows the responsive and accessibility contract
The home page SHALL use the 5/7 hero split on wide, 4/4 on medium, and a stacked layout on compact, SHALL expose one H1 with ordered headings and navigational landmarks, and SHALL avoid horizontal page scrolling at 320px.

#### Scenario: Layouts match the breakpoint contract
- **WHEN** the home page is viewed at 1440px, 768px, and 360px
- **THEN** the hero splits 5/7, splits 4/4, and stacks respectively, and cards show three, two, and one per row

#### Scenario: Page fits a narrow viewport
- **WHEN** the home page renders at 320px width
- **THEN** the page has no horizontal scroll

#### Scenario: Hero image does not shift layout
- **WHEN** the hero photograph loads
- **THEN** its aspect ratio is reserved before load and only that image is priority-loaded

### Requirement: Home page uses the LiveTickets surface rules
The home page SHALL use zero-radius surfaces, 1px hairlines, no shadows, and shall keep Brand Red to the permitted signal roles.

#### Scenario: No rounded or elevated surfaces
- **WHEN** the home page is inspected
- **THEN** no element renders a border radius, box shadow, drop shadow, or backdrop blur

#### Scenario: Red is not used for decoration
- **WHEN** the home page is inspected
- **THEN** red appears only in permitted roles such as the wordmark’s “Tickets” half and signal text, and no primary button uses a red fill
