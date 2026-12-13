# MalatangXFast

A full-stack malatang pickup ordering application with multi-bowl order building, dynamic portion pricing, allergen visibility, staff kitchen queue management, and admin inventory/user management.

## Documentation

- [Project Proposal](PROPOSAL.md)
- [C4 Architecture Diagrams](docs/c4-architecture.md)
- [Entity-Relationship Diagram (ERD)](docs/erd.md)
- [Backend API Contract](docs/api-contract.md)
- [Frontend README](frontend/README.md)
- [Frontend Component Tree](docs/components.md)
- [Architecture Decision Records (ADRs)](docs/adr/0001-multi-bowl-orders.md)
- [Week 9 Security Audit](docs/week09/AUDIT.md)
- [Week 9 Security Q&A](docs/week09/ANSWERS.md)

---

## Backend Setup (PostgreSQL + Prisma + NestJS)

### Prerequisites

- Node.js `>= 22`
- Docker Desktop (for PostgreSQL)

### 1. Start the PostgreSQL database

From the repository root:

```bash
docker compose up -d
```

This starts a PostgreSQL 16 container (`malatangxfast-db`) on port `5432`.

### 2. Configure environment variables

Copy the example environment file (never commit `.env`):

```bash
cp backend/.env.example backend/.env
```

Default `backend/.env.example` values match `docker-compose.yml`:

```env
DATABASE_URL="postgresql://malatang:malatang_dev@127.0.0.1:5432/malatangxfast?schema=public"
PORT=3000
JWT_SECRET="replace-with-a-long-random-secret"
CORS_ORIGIN="http://localhost:5173"
```

### 3. Install dependencies, run migrations, and seed

```bash
cd backend
npm install
npm run db:migrate
npm run db:seed
```

- `npm run db:migrate` applies Prisma migrations from `backend/prisma/migrations/` and generates the Prisma Client.
- `npm run db:seed` populates 23 menu items (broths, noodles, meats, veggies, sauces), 4 demo users, and 3 sample orders.

### 4. Run the API

Development server (with hot reload):

```bash
npm run dev
```

Production build & start:

```bash
npm run build
npm start
```

The API runs at `http://localhost:3000`. Verify with:

```bash
curl http://localhost:3000/api/health
```

### 5. Run backend tests

With PostgreSQL running and seeded:

```bash
npm test
```

### Demo Accounts (Seeded)

All seeded accounts use the password `password123`:

| Role | Email | Password |
| --- | --- | --- |
| `admin` | `admin@malatangxfast.com` | `password123` |
| `staff` | `staff@malatangxfast.com` | `password123` |
| `customer` | `sokha@example.com` | `password123` |
| `customer` | `dara@example.com` | `password123` |

---

## Frontend Setup

```bash
cd frontend
npm install
npm run dev
```
