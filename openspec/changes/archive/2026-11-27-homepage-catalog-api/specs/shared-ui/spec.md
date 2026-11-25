# Spec Delta

## MODIFIED Requirements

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
