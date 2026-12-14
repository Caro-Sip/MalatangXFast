# Week 9 Security Audit — Questions & Answers

### 1. Why does Prisma's `contains` stop SQL injection when a hand-written query does not (what does the DB receive in each case)?

With a hand-written concatenated SQL string, user input is interpolated directly into the SQL command text before parsing, so the database receives both the intended query and any injected SQL syntax (e.g., `' OR 1=1 --`) as executable code. With Prisma's `contains` (and `mode: 'insensitive'`), Prisma emits a parameterized prepared statement (`WHERE name ILIKE $1`) and sends the user's string separately as a bound parameter (`%input%`). The database treats the bound value strictly as literal text data, never as SQL syntax.

### 2. Why didn't `ValidationPipe` (`whitelist: true`) stop the `role` field initially, and what change fixed it?

`whitelist: true` strips unknown properties that are not decorated in the DTO, so if `role` is accidentally declared on a registration/update DTO (or if a raw body object without DTO validation is passed straight to Prisma), `ValidationPipe` allows `role` through; even when stripped silently, attackers receive `201`/`200` without an explicit rejection. To fix it, we omitted `role` from `RegisterDto` (while hardcoding `role: 'customer'` on the server) and enabled `forbidNonWhitelisted: true` alongside `whitelist: true` in `ValidationPipe` so any request containing unexpected restricted fields like `role` is immediately rejected with `400`.

### 3. Why does sending the JWT in the `Authorization` header protect against CSRF, and what would be needed if we moved it to a cookie?

Browsers automatically attach cookies to cross-site requests (forms, `<img>`, `fetch`), whereas the `Authorization: Bearer <jwt>` header must be attached explicitly by JavaScript running on the app's own origin, which third-party sites cannot forge cross-origin. If we moved the JWT to a cookie, we would need `HttpOnly` (to block XSS reads), `Secure` (HTTPS only), `SameSite=Lax` or `Strict`, plus an explicit CSRF defense (such as a double-submit CSRF token or synchronizer token verified on state-changing requests).

### 4. If a CORS test still returns `200` to an evil origin, what does CORS actually protect and what does it not protect?

CORS is enforced by **browsers**, not by the server blocking execution: the backend still processes the request and may return `200`, while the browser checks the `Access-Control-Allow-Origin` response header and blocks the evil page's JavaScript from reading the response. Because non-browser clients (`curl`, Postman, scripts) ignore CORS completely, CORS does **not** protect API endpoints from unauthorized calls or state changes—authentication, RBAC guards, and server-side validation must enforce access control regardless of origin.

### 5. Behind Nginx on a VPS where every request arrives from `127.0.0.1`, why does rate limiting break and how do you fix it?

When NestJS/Express sits behind a local Nginx reverse proxy, every TCP connection comes from `127.0.0.1`, so `req.ip` evaluates to `127.0.0.1` for every user and all clients share a single rate-limit bucket (meaning one attacker can lock out every legitimate user). To fix this, configure Nginx to forward the real client IP via `X-Forwarded-For` (`proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;`) and enable `expressApp.set('trust proxy', 1)` in `app.factory.ts` so `@nestjs/throttler` keys rate limits by the real client IP rather than `127.0.0.1`.

### 6. M3 Demo Explanation: Where is the auth token stored in the browser in my app, and what attack does that choice protect against or expose?

The JWT is stored in browser `localStorage` under the key `auth_token` (`frontend/src/api/token.ts`) and sent explicitly via the `Authorization: Bearer <jwt>` header. Because the browser never attaches it automatically to cross-site requests, it protects against **CSRF**; however, because JavaScript can read `localStorage`, it exposes the token to **XSS** if an attacker ever injects script (which we mitigate by avoiding `v-html`/`innerHTML` and relying on Vue's `{{ }}` auto-escaping).
