# MalatangXFast — C4 Architecture Documentation

This document models **MalatangXFast** across all four levels of the **C4 Model** (System Context, Container, Component/Module, and Code), covering the complete 10-screen Vue 3 frontend (`frontend-setup` branch) and the multi-bowl Express + Prisma + PostgreSQL backend (`backend` branch).

> **Branch status note:** On `frontend-setup`, the frontend runs standalone with mocked stores (`menuApi.ts`, `localStorage` auth, and in-memory order/user stores). On `backend`, the REST API and PostgreSQL schema are implemented and tested against the same multi-bowl contract ([ADR-0001](adr/0001-multi-bowl-orders.md), [ADR-0002](adr/0002-backend-first-rollout-with-frontend-todos.md)).

---

## Level 1: System Context Diagram

Shows who uses MalatangXFast and the external counter-pickup boundary.

```mermaid
flowchart TB
    Customer["Customer (Person) — Builds 1-10 custom bowls, tracks live order status"]
    Staff["Kitchen Staff (Person) — Reviews pickup queue, prepares bowls, accepts or declines orders"]
    Admin["Store Admin (Person) — Manages ingredient inventory, pricing, stock, and user accounts"]

    System["MalatangXFast Pickup Ordering System — Custom multi-bowl malatang web app and order queue"]
    Counter["In-Person Main Counter (External Process) — Pay-at-pickup cash/QR settlement and bowl handoff"]

    Customer -->|"Builds bowls, submits pickup order, tracks status"| System
    Staff -->|"Accepts, prepares, marks ready/collected, or declines with reason"| System
    Admin -->|"Configures ingredients, toggles availability, manages staff/users"| System

    System -.->|"Pickup number #id & total due at collection"| Counter
    Customer -.->|"Shows pickup #id & pays in person"| Counter
    Staff -.->|"Hands over prepared bowls"| Counter
```

---

## Level 2: Container Diagram

Shows the high-level deployable/runnable containers and their boundaries.

```mermaid
flowchart TB
    BrowserUser["Customer / Staff / Admin Browser"]

    subgraph MalatangSystem["MalatangXFast System"]
        WebApp["Web Application (Container: Vue 3 + TypeScript + Vite 8 + Pinia + Vue Router)"]
        LocalStore["Browser localStorage (Container: Client storage for auth session & mocked users)"]
        ApiServer["Backend API (Container: Node.js + Express 5 + TypeScript + Zod + JWT)"]
        Database[("PostgreSQL 16 (Container: Docker Compose + Prisma ORM)")]
    end

    BrowserUser -->|"Loads SPA & interacts via UI (HTTPS)"| WebApp
    WebApp -->|"Persists auth_user / draft state in memory"| LocalStore
    WebApp -.->|"REST/JSON over HTTP + Bearer JWT (mocked on frontend-setup, live on backend)"| ApiServer
    ApiServer -->|"Reads & writes Users, Ingredients, Orders, OrderBowls via Prisma Client"| Database
```

---

## Level 3: Component / Module Diagrams

### 3A. Frontend Modules (`frontend/src/`)

Shows the internal module structure of the Vue 3 SPA across routing, shell, views, Pinia stores, and utilities.

```mermaid
flowchart TB
    subgraph EntryRouting["Entry & Routing"]
        Main["main.ts (App bootstrap & auth.initialize)"]
        AppVue["App.vue (PageLoader or RouterView)"]
        Router["router/index.ts (10 routes + applyAuthGuards RBAC)"]
        Main --> AppVue
        Main --> Router
    end

    subgraph Shell["Layout & Navigation Shell"]
        Layout["DefaultLayout.vue (Header, SubNav slot, Footer)"]
        Header["AppHeader.vue + UserMenu.vue"]
        SubNav["SubNav.vue (Admin & Queue links)"]
        Loader["PageLoader.vue"]
        Layout --> Header
        Layout --> SubNav
    end

    subgraph Views["Route Views (10 Screens)"]
        PublicViews["HomeView · LoginView · SignUpView · ErrorPage"]
        CustomerViews["BuildBowlPage · ReviewOrderPage · OrderStatusPage"]
        StaffViews["StaffQueuePage"]
        AdminViews["AdminInventoryPage · AdminUsersPage"]
    end

    subgraph Components["Domain & UI Components"]
        BuilderUI["BrothPanel · IngredientGrid · SaucePanel · BuildSummary · BowlSummary"]
        ReviewStatusUI["PickupInfoCard · PickupDetailsCard · OrderSummaryCard · StatusPanel · OrderReceiptCard · NoticeBox"]
        QueueAdminUI["OrderQueueTable · OrderDetailPanel · DeclineReasonForm · IngredientTable · IngredientFormModal · UserTable · UserFormModal · ConfirmDialog · TabBar · SearchField · StatusBadge"]
    end

    subgraph Stores["Pinia State Stores"]
        AuthStore["useAuthStore (session, role, defaultRouteFor)"]
        MenuStore["useMenuStore (broths, ingredients, sauces, allItems, CRUD)"]
        DraftStore["useOrderDraftStore (bowls[], activeBowlIndex, cutlery, restoreFromOrder, toCreateOrderPayload)"]
        OrdersStore["useOrdersStore (ordersById, latestOrderId, submit, fetchOrder)"]
        StaffStore["useStaffOrdersStore (queue polling, updateStatus, decline)"]
        UsersStore["useUsersStore (users CRUD & self/last-admin guards)"]
    end

    subgraph HelpersData["Helpers, Composables & Data"]
        NavUtil["utils/navigation.ts (menuItemsFor)"]
        StatusUtil["utils/orderStatus.ts (nextActionFor, orderToBowlSummaries)"]
        ClockUtil["composables/useNow.ts & utils/formatPrice.ts"]
        MockApi["api/menuApi.ts & data/menu.ts"]
    end

    Router --> PublicViews
    Router --> CustomerViews
    Router --> StaffViews
    Router --> AdminViews

    PublicViews --> Layout
    CustomerViews --> Layout
    StaffViews --> Layout
    AdminViews --> Layout

    CustomerViews --> BuilderUI
    CustomerViews --> ReviewStatusUI
    StaffViews --> QueueAdminUI
    AdminViews --> QueueAdminUI

    AppVue --> Loader
    AppVue --> AuthStore
    Header --> NavUtil
    Header --> AuthStore
    Header --> OrdersStore

    CustomerViews --> DraftStore
    CustomerViews --> OrdersStore
    DraftStore --> MenuStore
    MenuStore --> MockApi

    StaffViews --> StaffStore
    StaffStore --> OrdersStore
    StaffViews --> StatusUtil
    StaffViews --> ClockUtil

    AdminViews --> MenuStore
    AdminViews --> UsersStore
    AdminViews --> AuthStore
```

### 3B. Backend Modules (`backend/src/`, `backend` branch)

Shows the Express API layers, RBAC middleware, transactional services, and Prisma persistence.

```mermaid
flowchart TB
    subgraph HttpLayer["HTTP Entry & Middleware"]
        Server["server.ts (HTTP listener & graceful shutdown)"]
        AppExpress["app.ts (CORS, JSON parser, /api/health)"]
        AuthMW["middleware/auth.ts (requireAuth JWT + requireRole RBAC)"]
        ErrMW["middleware/errorHandler.ts (AppError & ZodError formatter)"]
        Server --> AppExpress
    end

    subgraph Routes["Express Route Modules (Zod Validation)"]
        AuthRoutes["routes/authRoutes.ts (/api/auth)"]
        MenuRoutes["routes/menuRoutes.ts (/api/menu, /api/ingredients)"]
        OrderRoutes["routes/orderRoutes.ts (/api/orders)"]
        UserRoutes["routes/userRoutes.ts (/api/users)"]
    end

    subgraph Services["Domain Service Layer"]
        AuthSvc["services/authService.ts (bcrypt + JWT issue/verify)"]
        MenuSvc["services/menuService.ts (grouped menu & admin inventory CRUD)"]
        OrderSvc["services/orderService.ts (transactional multi-bowl creation, server pricing, FSM transitions)"]
        UserSvc["services/userService.ts (admin user CRUD & self/last-admin guards)"]
    end

    subgraph CoreLib["Shared Backend Lib & ORM"]
        Serializers["lib/serializers.ts (serializeOrder, serializeOrderBowl, serializeUser)"]
        Errors["lib/errors.ts (AppError)"]
        PrismaLib["lib/prisma.ts (PrismaClient singleton)"]
        Postgres[("PostgreSQL 16 (users, ingredients, orders, order_bowls, order_bowl_items)")]
    end

    AppExpress --> AuthRoutes
    AppExpress --> MenuRoutes
    AppExpress --> OrderRoutes
    AppExpress --> UserRoutes
    AppExpress --> ErrMW

    AuthRoutes --> AuthMW
    MenuRoutes --> AuthMW
    OrderRoutes --> AuthMW
    UserRoutes --> AuthMW

    AuthRoutes --> AuthSvc
    MenuRoutes --> MenuSvc
    OrderRoutes --> OrderSvc
    UserRoutes --> UserSvc

    AuthSvc --> Serializers
    MenuSvc --> Serializers
    OrderSvc --> Serializers
    UserSvc --> Serializers

    AuthSvc --> Errors
    MenuSvc --> Errors
    OrderSvc --> Errors
    UserSvc --> Errors

    AuthSvc --> PrismaLib
    MenuSvc --> PrismaLib
    OrderSvc --> PrismaLib
    UserSvc --> PrismaLib
    PrismaLib --> Postgres
```

---

## Level 4: Code Diagram (Core Multi-Bowl Order Domain & State Flow)

Focuses on the core multi-bowl data model, frontend draft store, API payload contract, and backend order service.

```mermaid
classDiagram
    class User {
        +number id
        +string name
        +string email
        +string phone
        +UserRole role
    }

    class Ingredient {
        +string id
        +string name
        +IngredientCategory category
        +number price
        +string portionLabel
        +string[] allergens
        +number stockQuantity
        +boolean isAvailable
    }

    class Order {
        +number id
        +number|null customerId
        +OrderStatus status
        +boolean cutlery
        +number totalPrice
        +number bowlCount
        +string pickupName
        +string pickupEmail
        +string pickupPhone
        +string declineReason
        +string[] allergens
        +OrderBowl[] bowls
    }

    class OrderBowl {
        +number id
        +number orderId
        +number bowlNumber
        +string label
        +SpiceLevel spiceLevel
        +number subtotalPrice
        +string[] allergens
        +OrderBowlItem[] items
    }

    class OrderBowlItem {
        +number id
        +number bowlId
        +string ingredientId
        +string name
        +IngredientCategory category
        +number quantity
        +number unitPrice
    }

    class BowlDraft {
        +string id
        +string label
        +string|null selectedBrothId
        +SpiceLevel spiceLevel
        +Record ingredientQuantities
        +Record sauceQuantities
    }

    class CreateOrderPayload {
        +boolean cutlery
        +CreateOrderBowlPayload[] bowls
    }

    class OrderDraftStore {
        +BowlDraft[] bowls
        +number activeBowlIndex
        +boolean cutlery
        +addBowl() void
        +duplicateBowl(index) void
        +removeBowl(index) void
        +selectBowl(index) void
        +toCreateOrderPayload() CreateOrderPayload
        +restoreFromOrder(order) void
    }

    class OrderService {
        +createOrder(customerId, input) Promise~Order~
        +getLatestOrderForCustomer(customerId) Promise~Order~
        +getOrderById(orderId, requester) Promise~Order~
        +listOrders(filters) Promise~Order[]~
        +updateOrderStatus(orderId, nextStatus) Promise~Order~
        +declineOrder(orderId, reason) Promise~Order~
    }

    User "1" --> "0..*" Order : places
    Order "1" *-- "1..10" OrderBowl : contains
    OrderBowl "1" *-- "1..*" OrderBowlItem : contains
    Ingredient "1" <-- "0..*" OrderBowlItem : referenced by

    OrderDraftStore "1" *-- "1..10" BowlDraft : manages
    OrderDraftStore ..> CreateOrderPayload : serializes to
    OrderDraftStore ..> Order : restores from
    OrderService ..> CreateOrderPayload : validates
    OrderService ..> Order : creates & returns
```
