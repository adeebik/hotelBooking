# Scalability Notes

## Current Architecture

The project follows a **modular MVC structure** (controllers → routers → middlewares → lib) that makes it easy to extend. Adding a new module (e.g., `payments`, `notifications`) only requires a new controller, router, and Zod schema — no changes to existing code.

---

## Horizontal Scaling

The API is **stateless by design** — JWT tokens carry all auth context so no session is stored server-side. This means you can run multiple instances behind a load balancer (Nginx, AWS ALB) with no sticky session requirements.

```
Client → Load Balancer → [Instance 1 | Instance 2 | Instance 3] → PostgreSQL
```

---

## Caching (Redis)

Read-heavy endpoints like `GET /hotels` can be cached to reduce DB load:

```ts
const cacheKey = `hotels:${city}:${country}:${minPrice}:${maxPrice}`;
const cached = await redis.get(cacheKey);
if (cached) return res.json(JSON.parse(cached));

const hotels = await prisma.hotels.findMany({ where });
await redis.setEx(cacheKey, 300, JSON.stringify(hotels)); // 5 min TTL
```

Invalidate on any hotel create or update.

---

## Microservices Path

The modular structure maps cleanly to microservices as the system grows:

| Service          | Responsibility                        |
|------------------|---------------------------------------|
| auth-service     | signup, login, JWT issuance           |
| hotel-service    | hotel and room management             |
| booking-service  | booking lifecycle, availability check |
| review-service   | review submission, rating aggregation |

Services communicate via REST or a message broker (RabbitMQ / Kafka) for async events like booking confirmations or review notifications.

---

## Database Scaling

- **Read replicas** — route `SELECT` queries to replicas, writes to primary
- **Connection pooling** — use PgBouncer in front of PostgreSQL to handle high concurrency
- **Indexing** — add indexes on frequently filtered columns

```prisma
@@index([city, country])
@@index([owner_id])
@@index([user_id, status])
```

---

## Logging & Observability

Replace `console.log(error)` with a structured logger (`pino` or `winston`) outputting JSON for log aggregators like Datadog or CloudWatch. Add a request ID middleware for tracing requests end-to-end.

---

## Docker Deployment

```dockerfile
FROM node:20-alpine
WORKDIR /app
COPY package*.json ./
RUN npm ci --omit=dev
COPY . .
RUN npm run build
CMD ["node", "dist/index.js"]
```

Pair with `docker-compose.yml` to spin up PostgreSQL + the API together for local dev or staging.
