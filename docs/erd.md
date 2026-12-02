# MalatangXFast — Entity-Relationship Diagram (ERD)

> See [ADR-0001: Support Multiple Bowls per Pickup Order](adr/0001-multi-bowl-orders.md) for the rationale behind the `Order` → `OrderBowl` → `OrderBowlItem` design.

## Diagram

```mermaid
erDiagram
    User ||--o{ Order : "places (1-N, optional on delete)"
    Order ||--|{ OrderBowl : "contains (1-N, 1..10 bowls)"
    OrderBowl ||--|{ OrderBowlItem : "contains (1-N)"
    Ingredient ||--o{ OrderBowlItem : "included in (1-N)"

    User {
        int id PK
        string name
        string email UK
        string phone
        string password_hash
        UserRole role "customer | staff | admin"
        datetime created_at
        datetime updated_at
    }

    Ingredient {
        string id PK "slug e.g. mala, chicken"
        string name
        IngredientCategory category "broth | noodle | meat | veg | sauce"
        decimal price "price per portion (USD)"
        int portion_grams "nullable"
        int volume_ml "nullable"
        string portion_label "nullable"
        string[] allergens
        int stock_quantity
        boolean is_available
        string image_url "nullable"
        datetime created_at
        datetime updated_at
    }

    Order {
        int id PK
        int customer_id FK "nullable (SetNull if user deleted)"
        OrderStatus status "pending | accepted | preparing | ready | collected | declined"
        boolean cutlery "order-level pickup bag preference"
        decimal total_price "SUM(OrderBowl.subtotal_price), computed server-side"
        string pickup_name
        string pickup_email
        string pickup_phone
        string decline_reason "nullable"
        datetime created_at
        datetime updated_at
    }

    OrderBowl {
        int id PK
        int order_id FK "Cascade on order delete"
        int bowl_number "1-based index within order"
        string label "nullable, optional diner/bowl label"
        SpiceLevel spice_level "mild | medium | hot | extra_hot"
        decimal subtotal_price "SUM(OrderBowlItem.unit_price * quantity), computed server-side"
    }

    OrderBowlItem {
        int id PK
        int bowl_id FK "Cascade on bowl delete"
        string ingredient_id FK "Restrict on ingredient delete"
        int quantity
        decimal unit_price "snapshot of Ingredient.price at order time"
    }
```

## Relationships Summary

| Relationship | Cardinality | Implementation | Notes |
| --- | --- | --- | --- |
| `User` → `Order` | **1-to-N** (`User` has many `Order`s) | `Order.customer_id` → `User.id` (`ON DELETE SET NULL`) | Nullable FK so deleting a user preserves order history via `pickup_name`, `pickup_email`, `pickup_phone`. |
| `Order` → `OrderBowl` | **1-to-N** (`Order` has 1 to 10 `OrderBowl`s) | `OrderBowl.order_id` → `Order.id` (`ON DELETE CASCADE`) | Each bowl has its own `bowl_number`, optional `label`, `spice_level`, and server-computed `subtotal_price`. |
| `OrderBowl` ↔ `Ingredient` | **N-to-N** (via `OrderBowlItem` join table) | `OrderBowlItem.bowl_id` → `OrderBowl.id` (`ON DELETE CASCADE`) and `OrderBowlItem.ingredient_id` → `Ingredient.id` (`ON DELETE RESTRICT`) | Each `OrderBowlItem` stores `quantity` and a `unit_price` snapshot so historical totals remain accurate even if menu prices change. Broths, ingredients, and sauces are all `Ingredient` rows. |

## Constraints & Integrity Rules

- **Unique email**: `User.email` is unique (`UK`).
- **Unique bowl number per order**: `(order_id, bowl_number)` is unique on `OrderBowl`.
- **Unique ingredient per bowl**: `(bowl_id, ingredient_id)` is unique on `OrderBowlItem` so a single bowl cannot have duplicate rows for the same ingredient (the same ingredient can appear in different bowls of the same order).
- **One broth per bowl**: Enforced in `orderService.ts` — each `OrderBowl` must include exactly one `broth` ingredient with `quantity = 1`.
- **No hard delete on ingredients**: `OrderBowlItem.ingredient_id` uses `ON DELETE RESTRICT`; admins disable out-of-stock ingredients via `is_available = false`.
- **Server-computed totals**: Each `OrderBowl.subtotal_price` is computed from `SUM(OrderBowlItem.unit_price * OrderBowlItem.quantity)` and `Order.total_price` is computed from `SUM(OrderBowl.subtotal_price)` inside a database transaction.
