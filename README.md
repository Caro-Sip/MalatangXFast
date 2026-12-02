# MalatangXFast

A malatang pickup ordering application with custom multi-bowl building, dynamic portion pricing, and allergen visibility.

## Documentation

- [Project Proposal](PROPOSAL.md)
- [Frontend README](frontend/README.md)
- [Frontend Component Tree](docs/components.md)
- [ADR-0001: Support Multiple Bowls per Pickup Order](docs/adr/0001-multi-bowl-orders.md)
- [ADR-0002: Backend-First Multi-Bowl Rollout with Frontend TODOs](docs/adr/0002-backend-first-rollout-with-frontend-todos.md)

## Frontend Quick Start

```sh
cd frontend
npm install
npm run dev
```

Useful frontend checks:

```sh
npm --prefix frontend run type-check
npm --prefix frontend run test:unit -- --run
npm --prefix frontend run story:dev
```

> **Note:** On the `frontend-setup` branch, the frontend runs standalone with mocked local menu data (`frontend/src/data/menu.ts`) and `localStorage` auth. The PostgreSQL + Prisma + Express backend lives on the `backend` branch and is not yet wired to the frontend.

A malatang pickup ordering application with custom multi-bowl building, dynamic portion pricing, and allergen visibility.

## Documentation

- [Project Proposal](PROPOSAL.md)
- [Frontend README](frontend/README.md)
- [Frontend Component Tree](docs/components.md)
- [ADR-0001: Support Multiple Bowls per Pickup Order](docs/adr/0001-multi-bowl-orders.md)
- [ADR-0002: Backend-First Multi-Bowl Rollout with Frontend TODOs](docs/adr/0002-backend-first-rollout-with-frontend-todos.md)

## Frontend Quick Start

```sh
cd frontend
npm install
npm run dev
```

Useful frontend checks:

```sh
npm --prefix frontend run type-check
npm --prefix frontend run test:unit -- --run
npm --prefix frontend run story:dev
```

> **Note:** On the `frontend-setup` branch, the frontend runs standalone with mocked local menu data (`frontend/src/data/menu.ts`) and `localStorage` auth. The PostgreSQL + Prisma + Express backend lives on the `backend` branch and is not yet wired to the frontend.
