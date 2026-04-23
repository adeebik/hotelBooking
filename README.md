# Hotel Booking API

A scalable REST API for hotel booking management with authentication, role-based access control, and full booking lifecycle — built with Express, TypeScript, Prisma, and PostgreSQL.

---

## Tech Stack

- **Runtime**: Node.js + TypeScript
- **Framework**: Express.js
- **Database**: PostgreSQL via Prisma ORM
- **Auth**: JWT + bcrypt
- **Validation**: Zod
- **Package Manager**: pnpm

---

## Project Structure

```
├── prisma/
│   ├── migrations/
│   └── schema.prisma
├── src/
│   ├── controllers/
│   │   ├── authCont.ts
│   │   ├── bookCont.ts
│   │   ├── hotelCont.ts
│   │   └── revCont.ts
│   ├── generated/
│   │   └── prisma/
│   ├── lib/
│   │   └── prisma.ts
│   ├── middlewares/
│   │   ├── auth.ts
│   │   └── role.ts
│   ├── routers/
│   │   ├── authRoute.ts
│   │   ├── bookingRoute.ts
│   │   ├── hotelRoute.ts
│   │   └── reviewRoute.ts
│   ├── types/
│   │   ├── express.d.ts
│   │   └── types.ts
│   ├── validations/
│   │   └── schemas.ts
│   └── index.ts
├── .env.example
├── package.json
├── prisma.config.ts
└── tsconfig.json
```

---

## Setup & Installation

### 1. Clone & Install

```bash
git clone https://github.com/adeebik/hotelBooking
cd hotelBooking
pnpm install
```

### 2. Environment Variables

Create a `.env` file in the root:

```env
DATABASE_URL="postgresql://user:password@localhost:5432/hotelbooking"
JWT_SECRET="your_jwt_secret_here"
```

### 3. Database Setup

```bash
pnpm db:generate    # generate Prisma client
pnpm db:migrate     # run migrations
```

### 4. Run the Server

```bash
pnpm dev            # development with hot reload
pnpm build          # compile TypeScript
pnpm start          # production
```

Server runs on `http://localhost:3000`

---

## API Reference

### Base URL
```
http://localhost:3000/api/v1
```

### Authentication

All protected routes require a `Bearer` token in the `Authorization` header:

```
Authorization: Bearer <token>
```

---

### Auth Routes

| Method | Endpoint       | Description        | Auth |
|--------|----------------|--------------------|------|
| POST   | /auth/signup   | Register a user    | ❌   |
| POST   | /auth/login    | Login, get JWT     | ❌   |

#### POST /auth/signup

```json
{
  "name": "John Doe",
  "email": "john@example.com",
  "password": "secret123",
  "role": "customer",
  "phone": "9876543210"
}
```

> `role` is optional, defaults to `customer`. Accepted values: `customer`, `owner`

#### POST /auth/login

```json
{
  "email": "john@example.com",
  "password": "secret123"
}
```

---

### Hotel Routes

| Method | Endpoint                   | Description            | Auth | Role  |
|--------|----------------------------|------------------------|------|-------|
| POST   | /hotels                    | Create a hotel         | ✅   | owner |
| POST   | /hotels/:hotelId/rooms     | Add a room to hotel    | ✅   | owner |
| GET    | /hotels                    | List all hotels        | ✅   | any   |
| GET    | /hotels/:hotelId           | Get hotel details      | ✅   | any   |

#### POST /hotels

```json
{
  "name": "The Grand Palace",
  "description": "A luxury hotel in the heart of the city",
  "city": "Mumbai",
  "country": "India",
  "amenities": ["wifi", "pool", "gym"]
}
```

#### POST /hotels/:hotelId/rooms

```json
{
  "roomNumber": "101",
  "roomType": "Deluxe",
  "pricePerNight": 3500,
  "maxOccupancy": 2
}
```

#### GET /hotels (Query Filters)

```
?city=Mumbai
?country=India
?minPrice=1000
?maxPrice=5000
?minRating=4
```

---

### Booking Routes

| Method | Endpoint                          | Description        | Auth | Role     |
|--------|-----------------------------------|--------------------|------|----------|
| POST   | /bookings                         | Create a booking   | ✅   | customer |
| GET    | /bookings                         | Get my bookings    | ✅   | customer |
| PUT    | /bookings/:bookingId/cancel       | Cancel a booking   | ✅   | customer |

#### POST /bookings

```json
{
  "roomId": "clx123abc",
  "checkInDate": "2025-08-01",
  "checkOutDate": "2025-08-05",
  "guests": 2
}
```

#### GET /bookings (Query Filters)

```
?status=confirmed
?status=cancelled
```

---

### Review Routes

| Method | Endpoint   | Description       | Auth | Role     |
|--------|------------|-------------------|------|----------|
| POST   | /reviews   | Submit a review   | ✅   | customer |

#### POST /reviews

```json
{
  "bookingId": "clx456def",
  "rating": 5,
  "comment": "Excellent stay, highly recommend!"
}
```

> Reviews can only be submitted after a confirmed booking's check-out date has passed.

---

## Response Shape

All responses follow this structure:

```json
{
  "success": true,
  "data": { },
  "error": null
}
```

```json
{
  "success": false,
  "data": null,
  "error": "ERROR_CODE"
}
```

### Error Codes

| Code                        | HTTP | Description                              |
|-----------------------------|------|------------------------------------------|
| INVALID_REQUEST             | 400  | Validation failed                        |
| EMAIL_ALREADY_EXISTS        | 400  | Email already registered                 |
| INVALID_DATES               | 400  | Check-in date is in the past             |
| INVALID_DATE_RANGE          | 400  | Check-out is before check-in             |
| INVALID_CAPACITY            | 400  | Guests exceed room max occupancy         |
| ROOM_NOT_AVAILABLE          | 400  | Room already booked for those dates      |
| ROOM_ALREADY_EXISTS         | 400  | Room number already exists in hotel      |
| ALREADY_CANCELLED           | 400  | Booking is already cancelled             |
| CANCELLATION_DEADLINE_PASSED| 400  | Cannot cancel within 24hrs of check-in   |
| ALREADY_REVIEWED            | 400  | Review already submitted for this booking|
| BOOKING_NOT_ELIGIBLE        | 400  | Booking not completed yet                |
| INVALID_CREDENTIALS         | 401  | Wrong email or password                  |
| UNAUTHORIZED                | 401  | Missing or invalid JWT token             |
| FORBIDDEN                   | 403  | Insufficient role permissions            |
| HOTEL_NOT_FOUND             | 404  | Hotel does not exist                     |
| ROOM_NOT_FOUND              | 404  | Room does not exist                      |
| BOOKING_NOT_FOUND           | 404  | Booking does not exist                   |
| INTERNAL_ERROR              | 500  | Unexpected server error                  |

---

## Roles

| Role     | Hotels          | Rooms           | Bookings        | Reviews         |
|----------|-----------------|-----------------|-----------------|-----------------|
| owner    | ✅ Create own   | ✅ Add to own   | ❌              | ❌              |
| customer | ✅ View only    | ✅ View only    | ✅ Full access  | ✅ After stay   |

---

## Database Schema

```prisma
model Users {
  id         String     @id @default(cuid())
  name       String
  email      String     @unique
  password   String
  role       String     @default("customer")
  phone      String?
  created_at DateTime   @default(now())

  hotels   Hotels[]
  bookings Bookings[]
  reviews  Reviews[]
}

model Hotels {
  id            String   @id @default(cuid())
  owner_id      String
  name          String
  description   String   @default("")
  city          String
  country       String
  amenities     String[]
  rating        Decimal  @default(0)
  total_reviews Int      @default(0)

  owner    Users      @relation(fields: [owner_id], references: [id])
  rooms    Rooms[]
  bookings Bookings[]
  reviews  Reviews[]
}

model Rooms {
  id              String   @id @default(cuid())
  hotel_id        String
  room_number     String
  room_type       String
  price_per_night Decimal
  max_occupancy   Int

  hotel    Hotels     @relation(fields: [hotel_id], references: [id])
  bookings Bookings[]
}

model Bookings {
  id             String    @id @default(cuid())
  user_id        String
  hotel_id       String
  room_id        String
  check_in_date  DateTime
  check_out_date DateTime
  guests         Int
  total_price    Float
  status         String    @default("confirmed")
  booking_date   DateTime  @default(now())
  cancelled_at   DateTime?

  user    Users     @relation(fields: [user_id], references: [id])
  hotel   Hotels    @relation(fields: [hotel_id], references: [id])
  room    Rooms     @relation(fields: [room_id], references: [id])
  reviews Reviews[]
}

model Reviews {
  id         String   @id @default(cuid())
  user_id    String
  hotel_id   String
  booking_id String
  rating     Int
  comment    String
  created_at DateTime @default(now())

  user    Users    @relation(fields: [user_id], references: [id])
  hotel   Hotels   @relation(fields: [hotel_id], references: [id])
  booking Bookings @relation(fields: [booking_id], references: [id])
}
```

---

## Frontend

The frontend UI is in a separate repository:

🔗 [hotelBooking-frontend](https://github.com/adeebik/hotelBooking-frontend)

---

## Scalability

See [SCALABILITY.md](./SCALABILITY.md) for notes on horizontal scaling, Redis caching, microservices, and Docker deployment.
