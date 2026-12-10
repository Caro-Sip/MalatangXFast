# MalatangXFast Frontend

Vue 3 + TypeScript web client for **MalatangXFast**, a custom malatang pickup ordering app featuring multi-bowl order building, dynamic portion pricing, and allergen visibility.

## Tech Stack

- **Framework:** Vue 3 (`<script setup>`), TypeScript, Vite 8
- **State & Routing:** Pinia, Vue Router
- **Testing & Catalog:** Vitest, `@vue/test-utils`, `jsdom`, Histoire (`.story.vue` component stories)
- **Linting & Formatting:** Oxlint, ESLint, Prettier, `vue-tsc`

## Prerequisites

- **Node.js:** `^22.18.0 || >=24.12.0`
- **npm** (bundled with Node.js)

## Quick Start

```sh
cd frontend
npm install
npm run dev
```

Vite serves the app locally (by default at `http://localhost:5173`).

## Available Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the Vite development server with HMR |
| `npm run type-check` | Run `vue-tsc --build` type checking |
| `npm run test:unit` | Run Vitest in watch mode (15 test files, 56 tests) |
| `npm run test:unit -- --run` | Run Vitest unit tests once |
| `npm run lint` | Run `oxlint --fix` and `eslint --fix` |
| `npm run format` | Format `src/` with Prettier |
| `npm run build` | Type-check and build the production bundle into `dist/` |
| `npm run preview` | Preview the production `dist/` bundle locally |
| `npm run story:dev` | Start the Histoire component workbench |
| `npm run story:build` | Build the static Histoire story site |

## Implemented Routes & Screens

| Route | View | Role Access | Notes |
| --- | --- | --- | --- |
| `/` | `HomeView.vue` | Public | Landing page, hero, and feature highlights |
| `/signup` | `SignUpView.vue` | Guest only | Customer registration (mocked via `localStorage`) |
| `/login` | `LoginView.vue` | Guest only | Sign-in form (mocked via `localStorage`) |
| `/build` (`/builder` redirects) | `BuildBowlPage.vue` | `customer` | Multi-bowl builder (1–10 bowls, per-bowl broth/spice/label/ingredients/sauces, duplicate/remove, order-level cutlery) |
| `/review` | `ReviewOrderPage.vue` | `customer` | Multi-bowl pickup review, read-only contact info, cutlery toggle, and mocked order submission |
| `/orders/:id` | `OrderStatusPage.vue` | `customer` (own) | Live status progress + ~10s polling, pickup receipt, and declined reason + restore-to-draft flow |
| `/staff/orders` | `StaffQueuePage.vue` | `staff`, `admin` | Kitchen pickup queue, status tabs, search, multi-bowl detail panel, accept/advance/decline |
| `/admin/inventory` | `AdminInventoryPage.vue` | `admin` | Category tabs, low-stock badges, ingredient modal CRUD, availability toggle |
| `/admin/users` | `AdminUsersPage.vue` | `admin` | User search, modal CRUD, password reset, delete dialog with self/last-admin guards |
| `/forbidden`, `*` | `ErrorPage.vue` | Public | `403`, `404`, and `500` error views |

### Demo Accounts (Seeded in `localStorage`)

All seeded accounts use the password `password123`:

| Role | Email | Password |
| --- | --- | --- |
| `admin` | `admin@malatangxfast.com` | `password123` |
| `staff` | `staff@malatangxfast.com` | `password123` |
| `customer` | `sokha@example.com` | `password123` |
| `customer` | `dara@example.com` | `password123` |

## Project Structure

```text
frontend/src/
├── api/            # Mocked API layer (menuApi.ts) + unit tests
├── assets/         # Global CSS tokens (main.css), fonts, images
├── components/     # Reusable UI components, .story.vue files, and __tests__/
├── data/           # Local Cambodia-priced menu seed data (menu.ts)
├── layouts/        # App shell layout (DefaultLayout.vue)
├── router/         # Vue Router route definitions
├── stores/         # Pinia stores (auth.ts, menuStore.ts, orderDraftStore.ts) + __tests__/
├── utils/          # Helpers (formatPrice.ts) + __tests__/
├── views/          # Top-level route views
├── constants.ts    # Domain limits (MAX_PORTIONS = 5, MAX_BOWLS = 10, MAX_BOWL_LABEL_LENGTH = 60)
└── types.ts        # Shared TypeScript models & multi-bowl order payload types
```

## Frontend Architecture

```mermaid
flowchart TB
    subgraph Entry["Entry & Routing"]
        Main["main.ts (Pinia + Router + auth.initialize)"]
        App["App.vue (RouterView)"]
        Router["router/index.ts"]
        Main --> App
        Main --> Router
        Main --> AuthStore
    end

    subgraph Layout["Shared Shell"]
        DefaultLayout["DefaultLayout.vue"]
        AppHeader["AppHeader.vue"]
        AppFooter["AppFooter.vue"]
        DefaultLayout --> AppHeader
        DefaultLayout --> AppFooter
    end

    subgraph Views["Views (Page State & Store Wiring)"]
        HomeView["HomeView.vue (/)"]
        LoginView["LoginView.vue (/login)"]
        SignUpView["SignUpView.vue (/signup)"]
        BuildBowlPage["BuildBowlPage.vue (/build, /builder)"]
    end

    subgraph Components["Presentational Components (Props Down / Emits Up)"]
        HomeComps["HeroSection · FeatureRow · ChefQuote"]
        AuthComps["AuthCard · LoginForm / SignUpForm · TextField · AuthSwitchPrompt"]
        BuilderInputs["Bowl Switcher Bar · BrothPanel · IngredientGrid · SaucePanel"]
        BuilderSummary["BuildSummary · BowlSummary · AllergySummary · TotalRow · BaseButton"]
    end

    subgraph Stores["Pinia Stores (Shared State)"]
        AuthStore["useAuthStore (user, role, login/register/logout)"]
        MenuStore["useMenuStore (broths, ingredients, sauces, load)"]
        DraftStore["useOrderDraftStore (bowls[], activeBowlIndex, cutlery, computed totals/allergens, toCreateOrderPayload)"]
    end

    subgraph Data["Data & Mock API Layer (Currently Decoupled)"]
        MenuApi["api/menuApi.ts (fetchMenu · 300ms mock)"]
        MenuData["data/menu.ts (Cambodia local pricing)"]
        LocalStorage["Browser localStorage (auth_user, registered_users)"]
        FutureAPI["Future Backend API (Express + Prisma · backend branch)"]
    end

    Router --> HomeView
    Router --> LoginView
    Router --> SignUpView
    Router --> BuildBowlPage

    HomeView --> DefaultLayout
    LoginView --> DefaultLayout
    SignUpView --> DefaultLayout
    BuildBowlPage --> DefaultLayout

    HomeView --> HomeComps
    LoginView --> AuthComps
    SignUpView --> AuthComps
    BuildBowlPage --> BuilderInputs
    BuildBowlPage --> BuilderSummary

    AppHeader --> AuthStore
    LoginView --> AuthStore
    SignUpView --> AuthStore
    BuildBowlPage --> AuthStore
    BuildBowlPage --> MenuStore
    BuildBowlPage --> DraftStore

    DraftStore --> MenuStore
    MenuStore --> MenuApi
    MenuApi --> MenuData
    AuthStore --> LocalStorage

    MenuApi -. "planned HTTP integration" .-> FutureAPI
    AuthStore -. "planned JWT auth" .-> FutureAPI
    DraftStore -. "planned POST /api/orders" .-> FutureAPI
```

## Architecture Conventions

- **Props down, emits up:** Presentational components in `src/components/` do not mutate shared Pinia state directly; pages in `src/views/` handle events and invoke store actions.
- **Derived state via `computed`:** Line items, per-bowl subtotals, order totals, incomplete-bowl checks, and sorted allergen sets are computed dynamically in `orderDraftStore.ts` rather than stored.
- **Multi-bowl draft model:** `useOrderDraftStore()` manages an array of `BowlDraft` items (`1..MAX_BOWLS`), tracks `activeBowlIndex`, keeps `cutlery` at the order level, and provides `toCreateOrderPayload()` matching the backend `POST /api/orders` contract.

## Backend Integration Status

The frontend is **currently decoupled** from the backend API:
- `src/api/menuApi.ts` returns local fixture data from `src/data/menu.ts` after a simulated 300ms delay.
- `src/stores/auth.ts` persists users and sessions in browser `localStorage` (`registered_users` / `auth_user`).
- No HTTP calls to `POST /api/orders` are wired yet, though `CreateOrderPayload` in `src/types.ts` and `toCreateOrderPayload()` in `src/stores/orderDraftStore.ts` already match the multi-bowl contract documented in [ADR-0001](../docs/adr/0001-multi-bowl-orders.md) and [ADR-0002](../docs/adr/0002-backend-first-rollout-with-frontend-todos.md).

## Recommended IDE & Browser Setup

- **IDE:** [VS Code](https://code.visualstudio.com/) + [Vue (Official)](https://marketplace.visualstudio.com/items?itemName=Vue.volar) (disable Vetur if installed)
- **Browser DevTools:** [Vue.js devtools](https://chromewebstore.google.com/detail/vuejs-devtools/nhdogjmejiglipccpnnnanhbledajbpd)
