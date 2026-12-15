# MalatangXFast — Backend API Contract

Base URL: `http://localhost:3000/api`

All protected endpoints expect `Authorization: Bearer <jwt>`.
Error responses follow the shape:

```json
{
  "error": "error_code",
  "message": "Human-readable description"
}
```

---

## Health

| Method | Path | Auth | Description | Status Codes |
| --- | --- | --- | --- | --- |
| `GET` | `/api/health` | Public | Server & database connectivity check | `200`, `503` |

---

## Authentication (`/api/auth`)

| Method | Path | Auth | Description | Status Codes |
| --- | --- | --- | --- | --- |
| `POST` | `/api/auth/register` | Public (rate-limited: 5 req/min) | Register a new `customer` account (`name`, `email`, `phone`, `password` min 8 chars; `role` rejected with `400`) | `201`, `400`, `409` (`email_already_registered`), `429` (`too_many_requests`) |
| `POST` | `/api/auth/login` | Public (rate-limited: 5 req/min) | Authenticate with `email` and `password` (argon2); returns `{ token, user }` | `200`, `400`, `401` (`invalid_credentials`), `429` (`too_many_requests`) |
| `GET` | `/api/auth/me` | Any authenticated user | Return the currently authenticated user | `200`, `401` |
| `POST` | `/api/auth/logout` | Any authenticated user | Increment `tokenVersion` on the server to invalidate existing JWTs | `204`, `401` |

### Auth, Role & `403 Forbidden` Rules

- **Public (no JWT):** `GET /api/health`, `GET /api/menu`, `GET /api/ingredients`, `GET /api/ingredients/:id`, `POST /api/auth/register`, `POST /api/auth/login`.
- **Authenticated (`401` if missing/invalid/revoked JWT):** `GET /api/auth/me`, `POST /api/auth/logout`, and all `/api/orders*`, `/api/users*`, and `/api/ingredients*` write endpoints.
- **Role & ownership enforced (`403 forbidden` when wrong role or non-owner):**
  - `POST /api/orders`, `GET /api/orders/latest` → `customer` only (`403` for `staff` or `admin`).
  - `GET /api/orders/:id` → `customer` (own orders only — returns **`403 forbidden`** when a customer requests another customer's order), `staff`, or `admin`.
  - `GET /api/orders`, `PATCH /api/orders/:id/status`, `POST /api/orders/:id/decline` → `staff` or `admin` only (`403` for `customer`).
  - `POST /api/ingredients`, `PATCH /api/ingredients/:id`, `PATCH /api/ingredients/:id/availability` → `admin` only (`403` for `customer` or `staff`).
  - `GET /api/users`, `POST /api/users`, `PATCH /api/users/:id`, `DELETE /api/users/:id` → `admin` only (`403` for `customer` or `staff`).

---

## Menu & Inventory (`/api/menu`, `/api/ingredients`)

| Method | Path | Auth | Description | Status Codes |
| --- | --- | --- | --- | --- |
| `GET` | `/api/menu` | Public | Return grouped menu `{ broths, ingredients, sauces }` | `200` |
| `GET` | `/api/ingredients` | Public | List all ingredients (optional `?category=` filter) | `200`, `400` |
| `GET` | `/api/ingredients/:id` | Public | Get a single ingredient by ID | `200`, `404` |
| `POST` | `/api/ingredients` | `admin` | Create a new ingredient | `201`, `400`, `401`, `403`, `409` |
| `PATCH` | `/api/ingredients/:id` | `admin` | Update ingredient fields (price, stock, allergens, availability, etc.) | `200`, `400`, `401`, `403`, `404` |
| `PATCH` | `/api/ingredients/:id/availability` | `admin` | Toggle `isAvailable` | `200`, `400`, `401`, `403`, `404` |

---

## Orders (`/api/orders`)

> Supports **multiple bowls per order** (1–10 bowls). See [ADR-0001](adr/0001-multi-bowl-orders.md).

| Method | Path | Auth | Description | Status Codes |
| --- | --- | --- | --- | --- |
| `POST` | `/api/orders` | `customer` | Place a multi-bowl pickup order inside a DB transaction (validates 1–10 bowls, 1 broth per bowl, availability, no existing pending order, computes bowl subtotals & order total server-side) | `201`, `400` (`broth_required`, `invalid_ingredient`, `bowls_required`), `401`, `403`, `409` (`ingredient_unavailable`, `order_already_pending`) |
| `GET` | `/api/orders/latest` | `customer` | Get the current customer's most recent order (with `bowls` & per-bowl/order `allergens`) | `200`, `401`, `403`, `404` |
| `GET` | `/api/orders/:id` | `customer` (own), `staff`, `admin` | Get order details with `bowls`, per-bowl `items`, and `allergens` | `200`, `401`, `403`, `404` |
| `GET` | `/api/orders` | `staff`, `admin` | List orders for the kitchen queue (optional `?status=`, `?search=`, ordered oldest first) | `200`, `401`, `403` |
| `PATCH` | `/api/orders/:id/status` | `staff`, `admin` | Advance order status (`pending` → `accepted` → `preparing` → `ready` → `collected`) | `200`, `400`, `401`, `403`, `404`, `409` (`invalid_status_transition`) |
| `POST` | `/api/orders/:id/decline` | `staff`, `admin` | Decline a `pending` order with required `reason` | `200`, `400`, `401`, `403`, `404`, `409` (`invalid_status_transition`) |

### `POST /api/orders` Request Body

```json
{
  "cutlery": true,
  "bowls": [
    {
      "label": "Sokha's spicy bowl",
      "spiceLevel": "hot",
      "items": [
        { "ingredientId": "mala", "quantity": 1 },
        { "ingredientId": "chicken", "quantity": 1 },
        { "ingredientId": "bok-choy", "quantity": 2 }
      ]
    },
    {
      "label": "Friend's mild bowl",
      "spiceLevel": "mild",
      "items": [
        { "ingredientId": "tomato", "quantity": 1 },
        { "ingredientId": "glass-noodles", "quantity": 1 }
      ]
    }
  ]
}
```

### Order Response Shape

```json
{
  "order": {
    "id": 1,
    "customerId": 3,
    "status": "pending",
    "cutlery": true,
    "totalPrice": 4.5,
    "bowlCount": 2,
    "pickupName": "Sokha Chan",
    "pickupEmail": "sokha@example.com",
    "pickupPhone": "012-345-678",
    "allergens": ["soy", "wheat"],
    "bowls": [
      {
        "id": 1,
        "orderId": 1,
        "bowlNumber": 1,
        "label": "Sokha's spicy bowl",
        "spiceLevel": "hot",
        "subtotalPrice": 2.75,
        "allergens": ["soy", "wheat"],
        "items": [
          {
            "id": 1,
            "bowlId": 1,
            "ingredientId": "mala",
            "name": "Mala",
            "category": "broth",
            "quantity": 1,
            "unitPrice": 1.25
          }
        ]
      }
    ],
    "createdAt": "2026-12-02T12:00:00.000Z",
    "updatedAt": "2026-12-02T12:00:00.000Z"
  }
}
```

### Order Status Transitions

- `pending` → `accepted` or `declined` (requires `reason`)
- `accepted` → `preparing`
- `preparing` → `ready`
- `ready` → `collected`
- `collected` / `declined` → terminal (no transitions)

---

## Admin Users (`/api/users`)

| Method | Path | Auth | Description | Status Codes |
| --- | --- | --- | --- | --- |
| `GET` | `/api/users` | `admin` | List all users (optional `?search=` by name or email) | `200`, `401`, `403` |
| `POST` | `/api/users` | `admin` | Create a user with any role (`customer`, `staff`, `admin`) | `201`, `400`, `401`, `403`, `409` |
| `PATCH` | `/api/users/:id` | `admin` | Update user profile, role, or set a new password (prevents demoting the last admin) | `200`, `400`, `401`, `403`, `404`, `409` |
| `DELETE` | `/api/users/:id` | `admin` | Hard-delete a user inside a transaction (blocks deleting self or the last remaining admin; keeps orders with `customerId = null`) | `204`, `400`, `401`, `403`, `404`, `409` |
