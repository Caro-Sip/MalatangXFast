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
| `POST` | `/api/auth/register` | Public | Register a new `customer` account (`name`, `email`, `phone`, `password` min 8 chars) | `201`, `400`, `409` (`email_already_registered`) |
| `POST` | `/api/auth/login` | Public | Authenticate with `email` and `password`; returns `{ token, user }` | `200`, `400`, `401` (`invalid_credentials`) |
| `GET` | `/api/auth/me` | Authenticated | Return the currently authenticated user | `200`, `401` |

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

| Method | Path | Auth | Description | Status Codes |
| --- | --- | --- | --- | --- |
| `POST` | `/api/orders` | `customer` | Place a pickup order inside a DB transaction (validates broth, availability, no existing pending order, computes total server-side) | `201`, `400`, `401`, `403`, `409` (`ingredient_unavailable`, `order_already_pending`) |
| `GET` | `/api/orders/latest` | `customer` | Get the current customer's most recent order | `200`, `401`, `403`, `404` |
| `GET` | `/api/orders/:id` | `customer` (own), `staff`, `admin` | Get order details with items & allergens | `200`, `401`, `403`, `404` |
| `GET` | `/api/orders` | `staff`, `admin` | List orders for the kitchen queue (optional `?status=`, `?search=`, ordered oldest first) | `200`, `401`, `403` |
| `PATCH` | `/api/orders/:id/status` | `staff`, `admin` | Advance order status (`pending` → `accepted` → `preparing` → `ready` → `collected`) | `200`, `400`, `401`, `403`, `404`, `409` (`invalid_status_transition`) |
| `POST` | `/api/orders/:id/decline` | `staff`, `admin` | Decline a `pending` order with required `reason` | `200`, `400`, `401`, `403`, `404`, `409` (`invalid_status_transition`) |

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
