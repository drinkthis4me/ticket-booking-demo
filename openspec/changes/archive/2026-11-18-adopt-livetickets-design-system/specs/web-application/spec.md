# Spec Delta

## ADDED Requirements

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
