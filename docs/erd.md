# MalatangXFast — Entity-Relationship Diagram (ERD)

## Diagram

```mermaid
erDiagram
    User ||--o{ Order : "places (1-N, optional on delete)"
    Order ||--|{ OrderItem : "contains (1-N)"
    Ingredient ||--o{ OrderItem : "included in (1-N)"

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
        SpiceLevel spice_level "mild | medium | hot | extra_hot"
        boolean cutlery
        decimal total_price "computed server-side"
        string pickup_name
        string pickup_email
        string pickup_phone
        string decline_reason "nullable"
        datetime created_at
        datetime updated_at
    }

    OrderItem {
        int id PK
        int order_id FK "Cascade on order delete"
        string ingredient_id FK "Restrict on ingredient delete"
        int quantity
        decimal unit_price "snapshot of Ingredient.price at order time"
    }
```

## Relationships Summary

| Relationship | Cardinality | Implementation | Notes |
| --- | --- | --- | --- |
| `User` → `Order` | **1-to-N** (`User` has many `Order`s) | `Order.customer_id` → `User.id` (`ON DELETE SET NULL`) | Nullable FK so deleting a user preserves order history via `pickup_name`, `pickup_email`, `pickup_phone`. |
| `Order` ↔ `Ingredient` | **N-to-N** (via `OrderItem` join table) | `OrderItem.order_id` → `Order.id` (`ON DELETE CASCADE`) and `OrderItem.ingredient_id` → `Ingredient.id` (`ON DELETE RESTRICT`) | Each `OrderItem` stores `quantity` and a `unit_price` snapshot so historical totals remain accurate even if menu prices change. Broths, ingredients, and sauces are all `Ingredient` rows. |

## Constraints & Integrity Rules

- **Unique email**: `User.email` is unique (`UK`).
- **Unique ingredient per order**: `(order_id, ingredient_id)` is unique on `OrderItem` so a single order cannot have duplicate rows for the same ingredient.
- **No hard delete on ingredients**: `OrderItem.ingredient_id` uses `ON DELETE RESTRICT`; admins disable out-of-stock ingredients via `is_available = false`.
- **Server-computed totals**: `Order.total_price` is always calculated server-side from `SUM(OrderItem.unit_price * OrderItem.quantity)` inside a database transaction.
