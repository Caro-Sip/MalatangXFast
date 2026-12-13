# MalatangXFast — C4 Architecture Documentation

This document models **MalatangXFast** across all four levels of the **C4 Model** (System Context, Container, Component/Module, and Code), covering the complete 10-screen Vue 3 frontend (`frontend/`) and the multi-bowl **NestJS 11 + Prisma + PostgreSQL** backend (`backend/`) integrated on the `integration` branch.

> **Architecture note:** The frontend (`frontend/`) communicates with the NestJS REST API (`backend/`) over HTTP + Bearer JWT (`Authorization: Bearer <jwt>`), with Helmet headers, strict CORS, global `ValidationPipe` (`whitelist` + `forbidNonWhitelisted`), and `@nestjs/throttler` rate limiting.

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
        LocalStore["Browser localStorage (Container: Persists JWT auth_token)"]
        ApiServer["Backend API (Container: Node.js + NestJS 11 + TypeScript + class-validator + JWT + Helmet + Throttler)"]
        Database[("PostgreSQL 16 (Container: Docker Compose + Prisma ORM)")]
    end

    BrowserUser -->|"Loads SPA & interacts via UI (HTTPS)"| WebApp
    WebApp -->|"Stores JWT auth_token"| LocalStore
    WebApp -->|"REST/JSON over HTTP + Bearer JWT (src/api/http.ts)"| ApiServer
    ApiServer -->|"Reads & writes Users, Ingredients, Orders, OrderBowls via PrismaService"| Database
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

    subgraph HelpersData["Helpers, Composables & API Client"]
        NavUtil["utils/navigation.ts (menuItemsFor)"]
        StatusUtil["utils/orderStatus.ts (nextActionFor, orderToBowlSummaries)"]
        ClockUtil["composables/useNow.ts & utils/formatPrice.ts"]
        ApiClient["api/http.ts · api/token.ts · api/menuApi.ts"]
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
    MenuStore --> ApiClient
    AuthStore --> ApiClient
    OrdersStore --> ApiClient
    StaffStore --> ApiClient
    UsersStore --> ApiClient

    StaffViews --> StaffStore
    StaffStore --> OrdersStore
    StaffViews --> StatusUtil
    StaffViews --> ClockUtil

    AdminViews --> MenuStore
    AdminViews --> UsersStore
    AdminViews --> AuthStore
```

### 3B. Backend Modules (`backend/src/`, NestJS 11)

Shows the NestJS application bootstrap, security guards/pipes/filters, feature modules, and Prisma persistence.

```mermaid
flowchart TB
    subgraph Bootstrap["Bootstrap & Global Pipeline"]
        Main["main.ts (NestJS listen & graceful shutdown)"]
        Factory["app.factory.ts (Helmet, CORS, trust proxy, ValidationPipe whitelist + forbidNonWhitelisted)"]
        AppMod["app.module.ts (Root Module + global ThrottlerGuard)"]
        Filter["common/filters/all-exceptions.filter.ts (Sanitized JSON errors & 500 guard)"]
        Main --> Factory
        Factory --> AppMod
        Factory --> Filter
    end

    subgraph SecurityGuards["Auth & RBAC Guards"]
        JwtGuard["common/guards/jwt-auth.guard.ts (JWT verify + tokenVersion check)"]
        RolesGuard["common/guards/roles.guard.ts (@Roles RBAC enforcement -> 403)"]
        Decorators["common/decorators/ (@Roles, @CurrentUser)"]
    end

    subgraph FeatureModules["NestJS Feature Modules"]
        HealthCtrl["health/health.controller.ts (GET /api/health)"]
        AuthMod["auth/ (AuthController + AuthService + RegisterDto/LoginDto · @Throttle 5/min)"]
        MenuMod["menu/ (MenuController + MenuService + Ingredient DTOs)"]
        OrdersMod["orders/ (OrdersController + OrdersService + CreateOrderDto · IDOR 403)"]
        UsersMod["users/ (UsersController + UsersService + User DTOs · admin only)"]
    end

    subgraph CorePrisma["Shared Core & Prisma ORM"]
        Serializers["common/serializers.ts (serializeUser, serializeIngredient, serializeOrder)"]
        Errors["common/errors.ts (AppError)"]
        PrismaMod["prisma/prisma.module.ts + prisma.service.ts (@Global PrismaClient)"]
        Postgres[("PostgreSQL 16 (users, ingredients, orders, order_bowls, order_bowl_items)")]
    end

    AppMod --> HealthCtrl
    AppMod --> AuthMod
    AppMod --> MenuMod
    AppMod --> OrdersMod
    AppMod --> UsersMod
    AppMod --> PrismaMod

    AuthMod --> JwtGuard
    MenuMod --> JwtGuard
    MenuMod --> RolesGuard
    OrdersMod --> JwtGuard
    OrdersMod --> RolesGuard
    UsersMod --> JwtGuard
    UsersMod --> RolesGuard
    RolesGuard --> Decorators

    AuthMod --> Serializers
    MenuMod --> Serializers
    OrdersMod --> Serializers
    UsersMod --> Serializers

    AuthMod --> Errors
    MenuMod --> Errors
    OrdersMod --> Errors
    UsersMod --> Errors
    HealthCtrl --> Errors

    AuthMod --> PrismaMod
    MenuMod --> PrismaMod
    OrdersMod --> PrismaMod
    UsersMod --> PrismaMod
    HealthCtrl --> PrismaMod
    PrismaMod --> Postgres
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
