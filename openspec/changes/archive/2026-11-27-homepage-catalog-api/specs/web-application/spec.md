# Spec Delta

## MODIFIED Requirements

### Requirement: Home page lists events on sale as ruled rows
The home page SHALL list events from the catalog using the event-row layout, showing a date stamp, event title, venue and city, availability when present, and an all-in “From” price with an “incl. fees” note when a starting price is published, plus a total event count and a link to all events. It SHALL NOT render a price block when the starting price is absent.

#### Scenario: Event row shows the signature fields
- **WHEN** an event appears in the “On sale now” list
- **THEN** its row shows the weekday and date stamp, title, venue and city, and right-aligned price when a starting price is published

#### Scenario: Availability is stated from data
- **WHEN** an event's ticket availability is `low`
- **THEN** the row shows “Low availability” in Signal text below the venue
- **WHEN** no availability value is present
- **THEN** the row shows no availability label

#### Scenario: Sold-out events remain listed
- **WHEN** an event's ticket availability is `sold_out`
- **THEN** the row remains in the list and shows “Sold out” in Slate rather than red

#### Scenario: Not-on-sale events state the on-sale date when known
- **WHEN** an event's ticket availability is `not_available` and an on-sale date is provided
- **THEN** the availability label shows that on-sale date
- **WHEN** no on-sale date is provided
- **THEN** the availability label shows “Tickets unavailable”

#### Scenario: The whole row is one link
- **WHEN** a visitor activates anywhere in an event row
- **THEN** navigation goes to that event, and keyboard focus draws an inset ink outline on the row

### Requirement: Home content is typed catalog data
The home page SHALL render its events, categories, and announcements from the public `GET /catalog` response, validated against the shared catalog schema and consumed as DTOs. It SHALL NOT display scarcity, prices, or dates that the source does not provide, and SHALL NOT use a production fixture.

#### Scenario: Catalog API is the source of truth
- **WHEN** the home page renders
- **THEN** its rows, cards, and categories reflect the `GET /catalog` response and no hard-coded production fixture

#### Scenario: Catalog data is validated and requested publicly
- **WHEN** the catalog response is received
- **THEN** it is validated against the shared catalog schema before rendering
- **WHEN** the catalog request is made
- **THEN** it does not forward browser cookies or request-specific headers to the public endpoint

#### Scenario: Counts derive from category DTOs
- **WHEN** the page displays the total event count or a category count
- **THEN** those numbers come from `categories[].eventCount` in the catalog response

#### Scenario: Missing imagery uses the date-stamp fallback
- **WHEN** a catalog item has no image
- **THEN** its image slot renders a Concrete field with the date stamp in Brand Ink, without an icon or illustration

#### Scenario: Counts agree with listed content
- **WHEN** the page displays totals or category counts
- **THEN** those numbers come from the same validated catalog response as the rows and cards

#### Scenario: Category tabs stay text-first
- **WHEN** the category tabs render
- **THEN** they use the 14/500 text treatment, a 1px Ash baseline, a 2px ink active underline, and Slate counts in parentheses
- **AND** they have no pill, filled background, icon, or decorative tag, and scroll horizontally on compact viewports

#### Scenario: Missing prices are omitted entirely
- **WHEN** a catalog item has no `ticketing.startingPriceMinor`
- **THEN** no price block is rendered for that item

#### Scenario: Curated catalog data is cached
- **WHEN** the home page is rendered more than once within the curated catalog cache lifetime
- **THEN** catalog data is served from cache without a new catalog request

### Requirement: Home page promotes just-announced events as editorial cards
The home page SHALL present just-announced events as borderless editorial cards with a 3:2 image and 16px image gap, a 12/500 Slate date, a `title-1` title clamped to two lines, and 14 Slate venue, arranged three-up on wide, two-up on medium, and one-up on compact. Cards SHALL have no border, radius, shadow, or background tint, and SHALL omit the price block when no starting price is published.

#### Scenario: Cards show a published price or the on-sale date
- **WHEN** an announced event has `ticketing.startingPriceMinor`
- **THEN** its card shows the all-in price

#### Scenario: Cards use the editorial surface treatment
- **WHEN** an announcement card renders
- **THEN** it has no border, radius, shadow, or background tint, and its image uses a 3:2 ratio with a 16px gap to the text

#### Scenario: Cards omit the price block when no price is published
- **WHEN** an announced event has no `ticketing.startingPriceMinor`
- **THEN** its card renders no price block and no on-sale-date fallback in that block

#### Scenario: Card hover does not move the image
- **WHEN** a visitor hovers an editorial card
- **THEN** only the title underline changes

## ADDED Requirements

### Requirement: Home page has a deterministic hero fallback
The home page SHALL use the featured event when present, then the first listed event, then the first announced event, and SHALL render an empty Concrete media slot with no caption when all three are absent.

#### Scenario: Hero follows the documented split and caption placement
- **WHEN** a hero item exists
- **THEN** the copy and media use the 5/7 wide, 4/4 medium, and stacked compact grid splits, with 16:9 wide and 4:3 compact media
- **AND** the caption sits below the image with the date, event title, and venue, and only the hero image is priority-loaded

#### Scenario: Featured event is missing
- **WHEN** the catalog has no featured event but has at least one listed event
- **THEN** the hero uses the first listed event

#### Scenario: Listed events are also missing
- **WHEN** the catalog has no featured event and no listed events but has an announced event
- **THEN** the hero uses the first announced event

#### Scenario: No hero item is available
- **WHEN** the catalog has no featured event, listed events, or announced events
- **THEN** the static hero copy remains and the media slot is empty Concrete with no caption

### Requirement: Home page keeps instant navigation validation active
During this change the home page SHALL be validated for instant navigation while all other routes remain opted out until a later change migrates them. The root layout SHALL NOT block the home page shell on session data.

#### Scenario: Home page shell is served
- **WHEN** a visitor opens or navigates to the home page
- **THEN** the hero copy is available in the static shell while catalog content resolves from cached data

#### Scenario: Session resolution does not block the home page
- **WHEN** the root layout resolves the current session for the home page
- **THEN** session resolution does not block the static shell

#### Scenario: Other routes remain deferred
- **WHEN** a visitor navigates to any route outside the home page during this change
- **THEN** that route keeps its current request-time behavior through an explicit opt-out

### Requirement: Catalog failures degrade gracefully in place
The home page SHALL keep its static shell and, when the catalog cannot be fetched or validated, SHALL replace only the catalog-driven regions with compact section fallbacks plus a single shared retry action, rather than failing the whole page. Fallbacks SHALL use the documented error treatment: a 12px Signal “Something went wrong” label, plain description text, flush-left layout, and no illustration, red fill, pill, or dot-only indicator.

#### Scenario: Catalog endpoint returns 5XX
- **WHEN** `GET /catalog` returns a 5XX response or the network request fails
- **THEN** the hero featured event, category tabs, on-sale event list, and just-announced cards each retain their region with compact fallback copy
- **AND** one “Try again” action for the catalog is visible
- **AND** the hero copy, header, footer, and trust strip remain visible

#### Scenario: Catalog response is invalid
- **WHEN** the catalog response does not satisfy the shared catalog schema
- **THEN** each catalog-driven region shows the same compact fallback and the same single retry action

#### Scenario: Fallback uses the documented error treatment
- **WHEN** a catalog fallback is visible
- **THEN** it shows a 12px Signal “Something went wrong” label with plain description text
- **AND** it has no illustration, red fill, pill, dot-only indicator, or per-region primary action; the single “Try again” uses the ink primary button treatment

#### Scenario: Loading is static and reserved
- **WHEN** the catalog Suspense fallback is visible
- **THEN** it reserves space for the hero media/caption, category tabs, on-sale list, and just-announced cards with a static section-shaped placeholder and a 2px ink rule under section headings where present
- **AND** it has no shimmer, animation, gradient, spinner, or retry control

#### Scenario: Retry succeeds
- **WHEN** a visitor activates the shared retry action and the catalog request then succeeds
- **THEN** all catalog-driven regions replace their fallbacks with catalog data and the rest of the page remains unchanged

#### Scenario: Failed refresh keeps the last successful catalog
- **WHEN** a cached refresh fails after a successful catalog has been served
- **THEN** the page keeps serving the last successful catalog and does not replace it with an error fallback

#### Scenario: Valid empty catalog is not an error
- **WHEN** the catalog API returns a schema-valid empty catalog
- **THEN** sections render their normal empty states with a `display-3` sentence, one explanatory line of at most 52ch, one primary action, and no illustration
- **AND** no error fallback is shown

### Requirement: Home route has a scoped safety net
The home page route SHALL live in the `(home)` route group at `app/(home)/page.tsx` while continuing to serve `/`. A route-level `app/(home)/error.tsx` Client Component SHALL catch unexpected errors that escape the catalog boundary within that segment and show a fallback with a retry action.

#### Scenario: Home URL is unchanged
- **WHEN** a visitor requests `/`
- **THEN** the route resolves from `app/(home)/page.tsx` and the URL remains `/`

#### Scenario: Unexpected home route error shows the safety net
- **WHEN** an error escapes the catalog `catchError` boundary within the `(home)` segment
- **THEN** `app/(home)/error.tsx` shows a plain fallback with a “Try again” action
- **AND** the root layout header and footer remain visible

#### Scenario: Catalog failure does not trigger the safety net
- **WHEN** `GET /catalog` fails or returns invalid data
- **THEN** the catalog fallback renders inside the `catchError` boundary and `app/(home)/error.tsx` is not used
