# Frontend TODO: Missing Views

Actionable checklist for the remaining screens defined in [docs/components.md](../docs/components.md), updated for the **multi-bowl order model** in [ADR-0001](../docs/adr/0001-multi-bowl-orders.md).

## Current Status Summary

| # | Screen | Route | View File | Status |
|---|---|---|---|---|
| 1 | Home | `/` | [HomeView.vue](src/views/HomeView.vue) | Done |
| 2 | Sign Up | `/signup` | [SignUpView.vue](src/views/SignUpView.vue) | Done |
| 3 | Log In | `/login` | [LoginView.vue](src/views/LoginView.vue) | Done |
| 4 | Build Your Bowls | `/build` (`/builder` redirects) | [BuildBowlPage.vue](src/views/BuildBowlPage.vue) | Done (multi-bowl) |
| 5 | Review Pickup Order | `/review` | [ReviewOrderPage.vue](src/views/ReviewOrderPage.vue) | Done (mocked submit) |
| 6 | Order Status (incl. Declined) | `/orders/:id` | [OrderStatusPage.vue](src/views/OrderStatusPage.vue) | Done (mocked polling) |
| 7 | Staff Order Queue | `/staff/orders` | [StaffQueuePage.vue](src/views/StaffQueuePage.vue) | Done (mocked queue) |
| 8 | Admin Inventory | `/admin/inventory` | [AdminInventoryPage.vue](src/views/AdminInventoryPage.vue) | Done (mocked CRUD) |
| 9 | Admin Users | `/admin/users` | [AdminUsersPage.vue](src/views/AdminUsersPage.vue) | Done (mocked CRUD) |
| 10 | Error Page | `/forbidden`, `/:pathMatch(.*)*` | [ErrorPage.vue](src/views/ErrorPage.vue) | Done |

> **Housekeeping:** Remove unused placeholder [BuilderView.vue](src/views/BuilderView.vue) once no longer needed.

---

## Prerequisites (Shared Pieces, Stores & Guards)

### Shared UI Components (`src/components/`)
- [x] `StatusBadge.vue` (`status` / `label` + `tone`)
- [x] `OrderProgress.vue` (`steps: string[]`, `currentStep: number`)
- [x] `BackLink.vue` (`to`, `label`)
- [x] `PickupInfoCard.vue` (`locationName`, `address`, `note`)
- [x] `TabBar.vue` (`tabs: { key, label, count? }[]`, `modelValue`, `update:modelValue`)
- [x] `SearchField.vue` (`modelValue`, `placeholder`, `update:modelValue`)
- [x] `ConfirmDialog.vue` (`open`, `title`, `message`, `confirmLabel`, `loading`, `confirm`, `cancel`)
- [x] `SubNav.vue` (`links: { label, to }[]` for admin sub-navigation slot in `DefaultLayout`)
- [ ] `PageLoader.vue` (`label` spinner while `authStore.isInitializing` is true in `App.vue`)
- [ ] `UserMenu.vue` (`user`, `items`, `logout` in `AppHeader`)

### Pinia Stores & Helpers (`src/stores/`, `src/utils/`)
- [x] `ordersStore` (`src/stores/ordersStore.ts`): `ordersById`, `latestOrderId`, `fetchOrder(id)`, `fetchLatest()`, `submit(payload: CreateOrderPayload)` *(currently mocked in memory)*
- [x] `staffOrdersStore` (`src/stores/staffOrdersStore.ts`): `orders`, `lastUpdatedAt`, `isRefreshing`, `refreshError`, `busyIds`, `newOrderIds`, `fetch()`, `startPolling()`, `stopPolling()`, `updateStatus(orderId, nextStatus)`, `decline(orderId, reason)` *(currently mocked in memory)*
- [x] `usersStore` (`src/stores/usersStore.ts`): `users`, `isLoading`, `fetch()`, `create()`, `update()`, `remove()` *(currently mocked in memory)*
- [x] Extend `orderDraftStore` (`src/stores/orderDraftStore.ts`) with `restoreFromOrder(order: Order)` to repopulate **all bowls** (`label`, `selectedBrothId`, `spiceLevel`, `ingredientQuantities`, `sauceQuantities`, and `cutlery`) when editing a declined order
- [x] `useNow()` composable (`src/composables/useNow.ts`) for relative timestamps and `LiveClock`
- [ ] Helpers: `nextActionFor(status)` (`src/utils/orderStatus.ts` done) and `menuItemsFor(role)`

### Router & Auth Guards (`src/router/index.ts`)
- [ ] Register routes for `/review`, `/orders/:id`, `/staff/orders`, `/admin/inventory`, `/admin/users`, `/forbidden`, and catch-all `/:pathMatch(.*)*`
- [ ] Redirect logged-in users away from `/login` and `/signup` to `defaultRouteFor(role)`
- [ ] Restrict `/build`, `/review`, `/orders/:id` to `customer` (guests -> `/login`, other roles -> `/forbidden`)
- [ ] Restrict `/staff/orders` to `staff` and `admin`
- [ ] Restrict `/admin/*` to `admin`

---

## Missing Views (Recommended Build Order)

### 1. Error Page (`src/views/ErrorPage.vue` — `/forbidden` & `/:pathMatch(.*)*`)
- [x] Support `kind: 'not-found' | 'forbidden' | 'generic'` driven by one `errorContent` constants map
- [x] Primary CTA button routes to `defaultRouteFor(role)` (or `/` for guests); emit `retry` for `generic`
- [x] Wire `/forbidden` (`kind: 'forbidden'`) and catch-all `/:pathMatch(.*)*` (`kind: 'not-found'`) in `router/index.ts`
- [x] Unit test covering all 3 error kinds and primary CTA navigation

### 2. Review Pickup Order (`src/views/ReviewOrderPage.vue` — `/review`)
- [x] Guard on mount / route enter: redirect to `/build` if `!draft.canReview` (empty or any bowl missing an available broth)
- [x] Build subcomponents: `PickupDetailsCard`, `ContactField`, `AllergyNotice`, `OrderSummaryCard`
- [x] Display read-only pickup contact fields (`name`, `email`, `phone`) from `authStore.user` plus order-level `cutlery` toggle
- [x] Render **all bowls** in `OrderSummaryCard` using `BowlSummary` (bowl number, optional label, spice level, subtotal, items) + order `TotalRow`
- [x] Implement `BackLink` ("Back to bowls" -> `/build`) and `OrderProgress` (`Review -> Submit -> Staff acceptance`)
- [x] Submit using `ordersStore.submit(draft.toCreateOrderPayload())` with a 15-second timeout and spinner/disabled button
- [x] On success: `draft.reset()` and `router.replace('/orders/' + order.id)` (falls back to inline confirmation until `OrderStatusPage` is registered)
- [x] On failure: keep draft intact and render exact `InlineAlert` banners:
  - `409 ingredient_unavailable`: `"{name} is no longer available. Go back and change your order."` (link to `/build`)
  - `409 order_already_pending`: `"You already have an order waiting for staff."` (link to current order)
  - Other `4xx`: `"Check your bowls and try again."`
  - Timeout / network / `5xx`: `"We couldn't confirm your order. Check your current order before trying again."` (link to current order)
- [x] Unit tests for empty-draft redirect, multi-bowl summary rendering, submit success, and all 4 error states

### 3. Order Status (`src/views/OrderStatusPage.vue` — `/orders/:id`)
- [x] Build subcomponents: `StatusPanel`, `NoticeBox`, `OrderReceiptCard`
- [x] Map all 6 statuses (`pending`, `accepted`, `preparing`, `ready`, `collected`, `declined`) via one `statusContent` constants map
- [x] Hide `OrderProgress` when `status === 'declined'`; show `NoticeBox` with `order.declineReason` and `"Edit order"` action button
- [x] Render **all bowls** in `OrderReceiptCard` (per-bowl items, labels, spice levels, subtotals), aggregated `AllergySummary`, and `TotalRow` (`"Amount payable: $0.00"` when declined, `"Total due at pickup"` otherwise)
- [x] Poll order every ~10 seconds while status is `pending`, `accepted`, `preparing`, or `ready`; stop polling on `collected`, `declined`, or unmount
- [x] Wire `"Edit order"` (declined only): call `orderDraftStore.restoreFromOrder(order)` and navigate to `/build`
- [x] Enforce customer ownership check (render `ErrorPage` `not-found` if order does not belong to current customer or is missing)
- [x] Unit tests for status rendering, polling lifecycle, declined reason + restore-to-draft flow, and ownership guard

### 4. Staff Order Queue (`src/views/StaffQueuePage.vue` — `/staff/orders`)
- [x] Build subcomponents: `OrderQueueTable`, `OrderDetailPanel`, `DeclineReasonForm` (inline header/toolbar/banner/legend in `StaffQueuePage.vue`)
- [x] Implement `TabBar` tabs (`Active`, `Pending`, `Accepted`, `Preparing`, `Ready`, `Collected`, `Declined`) with derived counts (`Active = pending + accepted + preparing + ready`; `Collected`/`Declined` filtered to today)
- [x] Add `SearchField` (match by order ID or `pickupName`) and sort queue oldest-first (`createdAt` ascending)
- [x] Show `bowlCount` (e.g. `2 bowls`), `StatusBadge`, and `nextActionFor(status)` button on each row
- [x] Render `OrderDetailPanel` with customer phone, order-level `cutlery`, **all bowls** via `BowlSummary` (with per-bowl `bowlNumber`, `label`, `spiceLevel`), aggregated `AllergySummary`, `TotalRow`, and `DecisionBar` / `DeclineReasonForm` (required reason for `pending` orders)
- [x] Poll queue every ~10 seconds on mount and stop on unmount; handle `409` stale transitions by refreshing and showing `"This order was already updated."`
- [x] Unit tests for tab filtering/counts, search, status transitions, decline validation, and stale-order `409` handling

### 5. Admin Inventory (`src/views/AdminInventoryPage.vue` — `/admin/inventory`)
- [x] Render inside `DefaultLayout` with `SubNav`
- [x] Build subcomponents: `IngredientTable`, `IngredientFormModal` (toolbar inline in `AdminInventoryPage.vue`)
- [x] Filter ingredients via `TabBar` (`All`, `Broth`, `Noodle`, `Meat`, `Veg`, `Sauce`)
- [x] Display `AllergenLabel` and `StatusBadge` (`Available` / `Disabled` / `Low stock` when `stockQuantity <= 10`)
- [x] Support creating, editing, restocking, and toggling availability via `menuStore` (no hard delete)
- [x] Unit tests for category filtering, low-stock badge, create/edit modal validation, and availability toggle

### 6. Admin Users (`src/views/AdminUsersPage.vue` — `/admin/users`)
- [x] Render inside `DefaultLayout` with `SubNav`
- [x] Build subcomponents: `UserTable`, `UserFormModal`, `ConfirmDialog` (toolbar inline in `AdminUsersPage.vue`)
- [x] Filter users via `SearchField` (by name or email) and display role `StatusBadge`
- [x] Support creating and editing users (`name`, `email`, `phone`, `role`, `password` required on create / optional `"Set new password"` on edit) via `usersStore`
- [x] Wire hard-delete via `ConfirmDialog`, disabling self-delete and last-admin delete in the UI (matching backend rules)
- [x] Unit tests for search, create/edit modal validation, and self-delete / last-admin guards

---

## Post-Views Milestone: Backend Integration

- [ ] Build all 6 views against mocked stores/APIs on `frontend-setup` first so UI and unit tests stay self-contained
- [ ] After merging `frontend-setup` and `backend` into `main`, replace mocked `menuApi.ts`, `localStorage` auth in `auth.ts`, and mocked order/admin stores with live `fetch` calls to `/api/*` (see [README.md](../README.md))
