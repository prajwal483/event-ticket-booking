# Ticketly: After hours

## Intent

Redesign the existing assessment app as a distinctive event platform. The user rejected the generic indigo, gradient, rounded-card appearance and selected **B / After hours** from the visual mockups. They have selected the direction; this document describes the proposed implementation scope for approval.

## Approaches considered

- A / City paper: warm paper, black ink, vermilion, editorial event guide. Balanced across event types.
- B / After hours: charcoal, acid yellow, oversized type and category posters. User's choice for stronger energy and visual impact.
- C / The box office: ivory, navy and copper with serif typography. Restrained theatre programme.

## Proposed design

- Palette: charcoal #161915 background, warm off-white #eceee1 text, acid yellow #d0e74c for primary actions and active navigation. Muted lavender and sand are reserved for event poster art, not interchangeable UI accents. Errors use legible warm red; confirmed/cancelled/started states also have text labels.
- Typography: large tightly spaced uppercase display headings; readable sans-serif body text; small monospace metadata for dates, categories, seat counts and event codes. No extra font dependencies or remote font requests required. Use responsive sizes rather than squeezing desktop headlines onto mobile.
- Branding/navigation: typographic Ticketly wordmark, simple graphic mark, thin rules and underlined active navigation. Keep existing navigation and auth routes, including admin visibility rules and logout.
- Discovery: bold headline and short supporting copy; compact, clearly labelled search/filter controls; poster-led event cards with prominent title, venue/date, price, remaining seats and Book. CSS/SVG artwork is derived deterministically from category and event data. No external photos, image-upload feature, or fake personalised recommendations.
- Login/register: desktop split layout with a large event-inspired graphic/typography panel and a focused form; a single-column form on mobile. Keep errors, labels, keyboard behavior and all existing fields. Avoid invented testimonials, booking counts or other unsupported claims.
- Booking dialog: dark ticket-style panel with fine/perforated rules, event details, existing quantity field, total and confirm action. Keep the existing server-confirmed booking workflow; no payment/checkout feature.
- My Bookings: structured ticket rows showing event, time, quantity, original total, booking time and explicit status. Preserve live eligibility checks and confirmation on cancellation. Yellow emphasis is reserved for actionable elements.
- Admin: practical table/form layouts in the same palette, with distinct destructive actions and visible disabled/loading states. Preserve every current CRUD/add-seats flow and conflict message.
- Empty, error, loading, toast and confirmation states use the same design system. Dialogs remain within the viewport with scrolling where needed. Motion is subtle and respects reduced-motion preference.

## Constraints and non-goals

Stay in the existing React, TypeScript and Tailwind app. No API, database, auth, routing, business-rule or deployment changes. Existing labels/accessible names stay stable where practical. Keep sold-out/started booking restrictions, price/seat visibility, form validation, and mobile usability. Original transcript files remain unchanged.

## Scope and builder choices

This is a frontend redesign across shared primitives and all current pages, rather than a new product. The builder may choose exact spacing, category poster geometry, responsive breakpoints and icon strokes within this direction. All illustrations must work for new admin-created events without changing the API schema.

## Verification

Run frontend tests, build and lint. Inspect login, dashboard, booking, My Bookings and admin at desktop and mobile widths; check contrast, overflow, focus, readable errors and dialog scrolling. Any changes to behavior require focused regression tests first. Update screenshots only after verifying actual app screens. Public deployment is checked after the user-approved implementation is pushed; never claim it has updated before observing it.
