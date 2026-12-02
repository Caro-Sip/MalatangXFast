# ADR-0002: Backend-First Multi-Bowl Rollout with Frontend TODOs

- **Status:** Accepted (Frontend multi-bowl builder implemented on `frontend-setup`)
- **Date:** 2026-12-02
- **Related:** [ADR-0001: Support Multiple Bowls per Pickup Order](0001-multi-bowl-orders.md)

> **Update:** The frontend multi-bowl builder (`types.ts`, `orderDraftStore.ts`, `BowlSummary.vue`, `BuildSummary.vue`, `BuildBowlPage.vue`) has now been implemented on `frontend-setup` to match the `bowls[]` contract in ADR-0001, while keeping the frontend decoupled from the backend HTTP API (local `menuApi.ts` / `auth.ts` remain in place).

## Context

Refactoring orders to support multiple bowls touches both the backend (database schema, migrations, validation, serialization, tests) and the frontend (Pinia draft store, bowl builder UX, order review page, and staff kitchen queue).

At the time of this decision:
- The frontend currently implements a single-bowl builder (`BuildBowlPage.vue`, `orderDraftStore.ts`, `BuildSummary.vue`, `BowlSummary.vue`) and has not yet wired `POST /api/orders` submission or the `/review` page.
- Multi-bowl UX details (such as whether users switch between bowls via tabs, a cart list, or an "Add another bowl" drawer) have not yet been finalized in the wireframes.

## Decision

1. **Refactor and verify the backend first:** Complete the Prisma schema change, SQL migration, service logic, API contract, seed data, and automated integration tests as a self-contained backend change.
2. **Defer frontend implementation with structured `TODO(multi-bowl)` markers:** Leave frontend runtime behavior untouched for now, and add explicit `TODO(multi-bowl)` comments in every affected frontend file (`types.ts`, `orderDraftStore.ts`, `BuildBowlPage.vue`, `BuildSummary.vue`, `BowlSummary.vue`) referencing ADR-0001 and `docs/api-contract.md`.
3. **Do not add temporary legacy single-bowl payload adapters on the backend:** Because no live frontend order submission depends on the old single-bowl `POST /api/orders` payload yet, the API moves cleanly to the canonical `bowls[]` contract immediately.

## Alternatives Considered

### 1. Refactor backend and frontend together in one pass
- **Rejected:** Implementing multi-bowl frontend UX before finalizing the interaction design risks rework and mixes backend data-modeling changes with speculative UI decisions.

### 2. Keep a backward-compatible single-bowl shim in `POST /api/orders`
- **Rejected:** Adds validation/serialization branching and test surface for a legacy payload shape that has no active consumer in the frontend.

## Consequences

### Positive
- The backend schema and API contract are immediately stable, migrated, and covered by integration tests.
- Frontend contributors have an explicit, searchable checklist (`grep -r "TODO(multi-bowl)" frontend/`) mapping each UI/store file to the exact backend contract changes.
- Existing frontend tests and UI continue working without regressions while multi-bowl UX is designed.

### Negative / Trade-offs
- The frontend currently remains single-bowl until the `TODO(multi-bowl)` items are implemented.
- Once frontend order submission is implemented, it must target the new `bowls[]` payload defined in `docs/api-contract.md`.
