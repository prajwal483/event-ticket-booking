# After hours Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox syntax for tracking.

**Goal:** Apply the approved After hours visual direction to every existing frontend flow.

**Architecture:** Keep React/Tailwind and existing application behavior. Introduce cohesive CSS tokens and named component styles, plus reusable brand and decorative category-poster components. Preserve labels, routes, network requests, validation, time handling and permissions.

**Tech Stack:** React, TypeScript, Tailwind, Vite, Vitest/Testing Library; no new production dependencies.

**Spec:** `docs/superpowers/specs/2026-12-12-after-hours-design.md` (approved by user).

## Global Constraints

- Charcoal #161915 background, warm off-white #eceee1 text, acid yellow #d0e74c actions.
- No backend, database, auth, routing or business-rule changes.
- No remote images/fonts, image uploads, invented claims or added checkout.
- Existing accessible labels remain stable. Text and statuses must stay legible.
- Desktop and mobile layouts, reduced-motion support, scrollable dialogs.

## Review Focus

- Long event names and venues must wrap without overlapping prices/actions; visually inspect an extreme fixture.
- Forms, filters and dialogs must fit 375px widths; inspect screenshots and horizontal scroll measurements.
- Sold-out/started actions and cancelled bookings must retain readable labels and restrictions; existing behavioral tests plus visual inspection.
- Auth, booking and destructive error states must remain visible on dark surfaces; existing tests and browser interaction checks.
- New category artwork must remain decorative, deterministic, and work for newly created events; inspect each category and fallback.

## Tasks

### 1. Shared design system and app shell

**Files:** `frontend/src/index.css`, `components/ui.tsx`, `components/Layout.tsx`, new `components/Brand.tsx`, `pages/AuthLayout.tsx`, `components/Modal.tsx`, `components/Toast.tsx`.

- [x] Run existing frontend tests as baseline.
- [x] Add tokens, typography, accessible focus, button/field/status styles and responsive shell/auth layouts. Build branded SVG mark without a new library.
- [x] Keep all existing form/route behavior and meaningful accessible names. Retain Escape/backdrop behavior and constrain dialogs to viewport.
- [x] Run tests/build and inspect login/register at desktop/mobile. No tests of cosmetic class strings.

### 2. Discovery and category posters

**Files:** new `components/EventPoster.tsx`, `components/EventCard.tsx`, `components/SearchBar.tsx`, `pages/DashboardPage.tsx`.

**Interface:** `EventPoster({event: Pick<Event,'name'|'category'|'startsAt'>, compact?: boolean})` renders decorative art using real event fields; existing `EventCard` interface remains unchanged.

- [x] Implement hero, real event count, full labelled filter form, deterministic category artwork, responsive event grid and card actions.
- [x] Preserve all filters, loading/empty/error states, booking behavior and sold-out/started restrictions.
- [x] Run existing event/dashboard/search/booking tests and build; inspect long data on mobile.

### 3. Tickets, dialogs and admin

**Files:** `pages/MyBookingsPage.tsx`, `components/BookingDialog.tsx`, `components/ConfirmDialog.tsx`, `components/EventFormModal.tsx`, `components/AddSeatsModal.tsx`, `pages/AdminPage.tsx`, `pages/LoginPage.tsx`, `pages/RegisterPage.tsx`.

- [x] Apply ticket rows, date blocks, readable status treatments, dark dialogs and admin table/forms. Keep semantic labels and logic.
- [x] Run all frontend tests/build/lint. If a behavioral change becomes necessary, add and verify a failing regression before implementation.
- [x] Inspect actual login, dashboard, booking modal, bookings and admin screens, with mobile and errors represented.

### 4. Verification and delivery

**Files:** screenshot assets in `docs/screenshots/`, README/test report as needed.

- [x] Capture updated real application screenshots, not mockups; verify desktop and mobile without overflow.
- [x] Independent whole-diff review, resolve concrete issues, and rerun affected checks.
- [x] Commit with accurate AI attribution and push; observe GitHub checks. Keep original prompts unchanged and exclude private environment files.
- [x] Verify observed public deployment if its URL is available. Report any unverified hosting state plainly.

## Completion evidence

Implementation d6f1081 passed 34 frontend tests, build and lint (six pre-existing warnings), independent review, and GitHub CI. Responsive checks and real screenshots are recorded in docs/test-report.md. Both Vercel deployments succeeded, and the public frontend phone layout and API were verified. Original transcripts and private environment files were not changed or uploaded.
