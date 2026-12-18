# Shoe Micro

A shoe store backend built with a **microservices architecture** using Node.js, Docker, RabbitMQ and MongoDB. Built as a learning project, starting from a monolithic e-commerce app.

## Architecture

```
Frontend (index.html)
        |
   API Gateway :3000   (JWT check, request ID, logging, CORS)
        |
 +------+---------+----------------+
 |                |                |
User Service   Product Service   Order Service ---> RabbitMQ ---> Notification Service
 :3001            :3002            :3003            (order_placed)
 |                |
MongoDB (userdb)  MongoDB (productdb)
```

| Service | Port | Responsibility |
|---|---|---|
| Gateway | 3000 | Single entry point, routing, JWT verification for `/orders`, request ID |
| User Service | 3001 | Register, login, JWT generation |
| Product Service | 3002 | Shoes list, stock reserve and release |
| Order Service | 3003 | Place order, call Product Service, publish event |
| Notification Service | none | Consumes `order_placed` events and logs a mock email |

## Tech Stack

- Node.js 22, Express
- MongoDB 8 (Mongoose), one database per service
- RabbitMQ 4 (async messaging)
- JWT and bcrypt (authentication)
- Docker and Docker Compose
- http-proxy-middleware (gateway)

## Key Concepts Implemented

- **API Gateway pattern**: the frontend talks only to port 3000.
- **Database per service**: no service reads another service's database.
- **Sync and async communication**: Order to Product uses REST (answer needed immediately); Order to Notification uses RabbitMQ (can happen later).
- **Compensation (simplified Saga)**: if an order fails after stock is reserved, the stock is released again.
- **Atomic stock update**: check and decrement happen in a single MongoDB operation.
- **Request tracing**: the gateway adds an `x-request-id` that appears in the logs of the services.
- **Health checks**: every HTTP service exposes `/health`, wired into Docker Compose healthchecks.
- **Timeout handling**: the Order Service uses a 3 second timeout when calling Product Service.

## Getting Started

### Prerequisites

- Docker Desktop
- Git

### Setup

1. Clone the repo:
   ```bash
   git clone https://github.com/Gaytrik/shoe-micro.git
   cd shoe-micro
   ```
2. Create a `.env` file in the root (see `.env.example`):
   ```
   JWT_SECRET=change-me
   ```
3. Start everything:
   ```bash
   docker compose up --build -d
   docker compose ps
   ```
   All services should show `(healthy)` (Notification shows only `Up`, it has no healthcheck).

4. Open `frontend/index.html` in your browser.

To stop: `docker compose down`. To also wipe the databases: `docker compose down -v`.

## API (via Gateway, `http://localhost:3000`)

| Method | Path | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | no | Body: `{ "email", "password" }` |
| POST | `/auth/login` | no | Returns `{ "token" }` |
| GET | `/products` | no | List shoes with stock |
| POST | `/orders` | Bearer token | Body: `{ "productId": 1 }` |
| GET | `/health` | no | Gateway health |

### Example (PowerShell)

```powershell
$body = '{"email":"test@test.com","password":"123456"}'
Invoke-RestMethod -Method Post -Uri http://localhost:3000/auth/register -ContentType "application/json" -Body $body
$login = Invoke-RestMethod -Method Post -Uri http://localhost:3000/auth/login -ContentType "application/json" -Body $body
Invoke-RestMethod -Method Post -Uri http://localhost:3000/orders -Headers @{Authorization="Bearer $($login.token)"} -ContentType "application/json" -Body '{"productId":1}'
```

Then check the mock email:
```bash
docker compose logs notification-service
```

## Testing the Rollback

The Order Service supports a `simulateFailure` flag, for **testing only**. Remove it in real use.

1. Note the stock of product 1.
2. Send `POST /orders` with `{"productId":1,"simulateFailure":true}`.
3. The request fails and the stock goes back to the original value.

## Project Structure

```
shoe-micro/
  docker-compose.yml
  .env.example
  gateway/
  user-service/
  product-service/
  order-service/
  notification-service/
  frontend/
    index.html
```

## Limitations and Next Steps

- Sample products are seeded at startup (Nike with stock 5, Puma with stock 0).
- No payment service yet; orders are confirmed directly.
- Orders are not stored in a database yet.
- Gateway CORS is open for local learning; restrict it in production.
- Planned: CI with GitHub Actions, order persistence, payment service, Kubernetes.

## Author

[Gaytrik](https://github.com/Gaytrik)
