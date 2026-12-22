# EventHive

API for community events and ticket booking. Organizers publish events. Attendees book seats and cancel them.

## Live URL

https://next-level-assignment02.vercel.app/

## Interview video



## Stack

Node.js, TypeScript, Express 5, PostgreSQL (`pg`), JWT, bcrypt, Zod.

## Setup

```bash
npm install
```

Copy `.env.example` to `.env` and set the values.

```
PORT=5000
DATABASE_URL=
JWT_SECRET=
JWT_EXPIRES_IN=7d
```

```bash
npm run dev
```

Tables are created on startup.

Production:

```bash
npm run build
npm start
```

## Responses

Success:

```json
{
  "success": true,
  "message": "Operation description",
  "data": {}
}
```

Validation error:

```json
{
  "success": false,
  "message": "Validation Error",
  "errors": [{ "field": "tickets_booked", "message": "Must be at least 1" }]
}
```

Passwords are never returned. Protected routes take `Authorization: Bearer <token>` or `Authorization: <token>`.

## Endpoints

### POST /api/v1/auth/signup

Public. `role` is optional and defaults to `attendee`.

```json
{
  "name": "Sarah Connor",
  "email": "sarah@eventhive.com",
  "password": "securePassword123",
  "role": "organizer"
}
```

`201` with the user (`id`, `name`, `email`, `role`, `created_at`, `updated_at`).

`400` validation. `409` email already registered.

### POST /api/v1/auth/login

Public.

```json
{
  "email": "sarah@eventhive.com",
  "password": "securePassword123"
}
```

`200` with `data.token` and `data.user` (`id`, `name`, `email`, `role`).

`400` validation. `401` invalid email or password.

### POST /api/v1/events

Organizer only. `organizer_id` comes from the token. `available_seats` starts equal to `total_seats`.

```json
{
  "title": "TypeScript Advanced Architecture",
  "description": "Deep dive into enterprise TS patterns and modular design.",
  "category": "tech",
  "date": "2026-12-10T10:00:00.000Z",
  "location": "Dhaka Tech Hub",
  "total_seats": 50,
  "price": 1500.00
}
```

`201` event. `price` is a decimal string. `400` validation. `401` bad token. `403` not an organizer.

### GET /api/v1/events

Public. Optional `?search=` matches `title` or `description`, case-insensitive. Newest first. Empty list is `200` with `data: []`.

### GET /api/v1/events/:id

Public. Same event fields, plus `organizer` with `id`, `name`, and `email`.

`400` invalid id. `404` not found.

### PATCH /api/v1/events/:id

Organizer who created the event. Send at least one of `title`, `description`, `category`, `date`, `location`, `total_seats`, `price`.

When `total_seats` changes, `available_seats` becomes the new total minus confirmed tickets already sold. If that would go below zero, the update is rejected. Price changes apply to later bookings only.

`200` updated event. `400` bad input or total below tickets sold. `401` bad token. `403` not the owner. `404` not found.

### DELETE /api/v1/events/:id

Organizer who created the event. Blocked when confirmed bookings exist. Cancelled bookings are removed with the event.

`200` with `data: null`. `400` confirmed bookings exist. `401` bad token. `403` not the owner. `404` not found.

### POST /api/v1/bookings

Any logged in user, except the organizer of that event.

```json
{
  "event_id": 1,
  "tickets_booked": 2
}
```

`total_price` is `tickets_booked * price`. Status is `confirmed`. Seats are taken in the same step.

`201` booking. `400` bad input, event already passed, or not enough seats. `401` bad token. `403` booking your own event. `404` event not found.

### GET /api/v1/bookings

Any logged in user. Only that user's bookings, newest first. Each item has `id`, `event` (`id`, `title`, `date`, `location`), `tickets_booked`, `total_price`, `status`, `created_at`.

`200`. Empty list is `data: []`. `401` bad token.

### PATCH /api/v1/bookings/:id/cancel

The user who made the booking. Sets status to `cancelled` and returns the seats. Not allowed after the event has started, or if it is already cancelled.

`200` booking. `400` invalid id or event already started. `401` bad token. `403` not the owner. `404` not found. `409` already cancelled.
