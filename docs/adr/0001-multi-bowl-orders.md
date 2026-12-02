# ADR-0001: Support Multiple Bowls per Pickup Order

- **Status:** Accepted
- **Date:** 2026-12-02
- **Scope:** Backend (Prisma schema, SQL migration, order service, API contract, seed data, tests)

## Context

In the initial MVP, `Order` represented a single malatang bowl:
- `orders.spice_level` lived directly on `orders`.
- `order_items` joined `orders` directly to `ingredients` with a unique constraint on `(order_id, ingredient_id)`.
- `POST /api/orders` enforced `409 order_already_pending`, allowing at most one pending order per customer at a time.

Early user feedback from friends highlighted a core real-world use case: customers frequently order malatang for a group (friends, family, or coworkers) under one pickup name, where each person wants their own broth, spice level, ingredients, and sauces. Because of the 1-bowl-per-order schema and the single-pending-order guard, a customer could not place a multi-bowl pickup order in a single trip.

## Decision

Introduce a normalized `OrderBowl` entity between `Order` and line items:

```text
User (1) ──< Order (1) ──< OrderBowl (1..10) ──< OrderBowlItem (N) >── Ingredient (1)
```

Key design choices:

1. **Normalized `order_bowls` and `order_bowl_items` tables**
   - `order_bowls` stores per-bowl fields: `order_id` (`ON DELETE CASCADE`), `bowl_number` (1-based, unique per order), optional `label` (max 60 chars, e.g. `"Sokha's spicy bowl"`), `spice_level`, and server-computed `subtotal_price`.
   - `order_bowl_items` replaces `order_items` and links `bowl_id` (`ON DELETE CASCADE`) to `ingredient_id` (`ON DELETE RESTRICT`) with `quantity`, `unit_price` snapshot, and `@@unique([bowlId, ingredientId])`.
2. **Per-bowl `spice_level`, order-level `cutlery`**
   - `spice_level` moves from `orders` to `order_bowls` because each eater chooses their own heat level.
   - `cutlery` stays on `orders` as a single pickup-bag preference rather than repeating the toggle on every bowl.
3. **Per-bowl validation & order bounds**
   - Every bowl must contain **exactly one broth (`quantity = 1`)** (`400 broth_required`, reporting the offending `bowlNumber`).
   - All referenced ingredients across all bowls are fetched in a single query inside the Prisma transaction; any sold-out ingredient fails the entire order atomically (`409 ingredient_unavailable`).
   - An order must contain between **1 and 10 bowls** (`min(1).max(10)`) to keep kitchen tickets manageable and guard against oversized payloads.
4. **Pricing & allergen aggregation**
   - The server computes `subtotalPrice` per bowl and `totalPrice` on the order from current `Ingredient.price` values inside the transaction, snapshotting `unitPrice` on each `OrderBowlItem`.
   - Serialized orders include both **per-bowl `allergens`** (for individual eater safety) and **order-level `allergens`** (union across all bowls) plus `bowlCount`.
5. **Data-preserving SQL migration**
   - Migration `20261202192500_multi_bowl_orders` creates `order_bowls` and `order_bowl_items`, backfills every existing `orders` row as Bowl #1 with its existing `spice_level` and `order_items`, and then drops `order_items` and `orders.spice_level`.

## Alternatives Considered

### 1. Add a `bowl_number` column directly to `order_items` (no `order_bowls` table)
- **Rejected:** Per-bowl attributes (`spice_level`, `label`, `subtotal_price`) have nowhere clean to live without duplicating them on every item row or creating a separate metadata table.

### 2. Store bowls as a JSONB column on `orders`
- **Rejected:** Loses relational foreign-key guarantees (`ON DELETE RESTRICT` on `ingredients`), weakens static typing and queryability for kitchen/reporting features, and diverges from the normalized PostgreSQL/Prisma design used across the rest of the backend.

### 3. Remove `order_already_pending` and allow multiple concurrent pending orders per customer
- **Rejected:** Splits a single group pickup into multiple separate kitchen tickets and pickup totals, increasing the risk that one friend's bowl is prepared and goes cold before the others, while also weakening duplicate-submission protection.

## Consequences

### Positive
- Supports both solo (1-bowl) and group (multi-bowl) pickup orders with a single unified data model.
- Preserves strict referential integrity, atomic transactions, and historical price snapshots.
- Gives kitchen staff structured per-bowl tickets (`bowlNumber`, optional `label`, `spiceLevel`, per-bowl `items` and `allergens`).

### Negative / Trade-offs
- **Breaking API change:** `POST /api/orders` now accepts `{ cutlery, bowls: [{ label?, spiceLevel, items }] }` instead of top-level `{ spiceLevel, cutlery, items }`, and order responses return `bowls[]` (with `bowlCount`) instead of top-level `items[]` and `spiceLevel`.
- Requires frontend store and UI updates to build, review, and display multiple bowls (tracked in [ADR-0002](0002-backend-first-rollout-with-frontend-todos.md)).
