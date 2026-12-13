import { Pool, PoolClient } from "pg";
import { env } from "./env";

// builds pool settings and skips strict ssl checks on hosted databases
function poolConfig() {
  const local = /localhost|127\.0\.0\.1/.test(env.databaseUrl);
  if (local) {
    return { connectionString: env.databaseUrl, max: 10 };
  }

  const url = new URL(env.databaseUrl);
  url.searchParams.delete("sslmode");
  return {
    connectionString: url.toString(),
    max: 10,
    ssl: { rejectUnauthorized: false },
  };
}

export const pool = new Pool(poolConfig());

// runs queries on one connection and rolls back on failure
export async function withTx<T>(run: (client: PoolClient) => Promise<T>) {
  const client = await pool.connect();
  try {
    await client.query("BEGIN");
    const result = await run(client);
    await client.query("COMMIT");
    return result;
  } catch (err) {
    try {
      await client.query("ROLLBACK");
    } catch {
    }
    throw err;
  } finally {
    client.release();
  }
}

const schema = [
  `CREATE TABLE IF NOT EXISTS users (
    id SERIAL PRIMARY KEY,
    name TEXT NOT NULL,
    email TEXT NOT NULL UNIQUE,
    password TEXT NOT NULL,
    role TEXT NOT NULL DEFAULT 'attendee',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT users_role_check CHECK (role IN ('attendee', 'organizer'))
  )`,
  `CREATE TABLE IF NOT EXISTS events (
    id SERIAL PRIMARY KEY,
    title TEXT NOT NULL,
    description TEXT NOT NULL,
    category TEXT NOT NULL,
    date TIMESTAMPTZ NOT NULL,
    location TEXT NOT NULL,
    total_seats INTEGER NOT NULL,
    available_seats INTEGER NOT NULL,
    price NUMERIC(10, 2) NOT NULL,
    organizer_id INTEGER NOT NULL REFERENCES users (id),
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT events_total_seats_check CHECK (total_seats > 0),
    CONSTRAINT events_available_seats_check CHECK (available_seats >= 0 AND available_seats <= total_seats),
    CONSTRAINT events_price_check CHECK (price >= 0)
  )`,
  `CREATE TABLE IF NOT EXISTS bookings (
    id SERIAL PRIMARY KEY,
    event_id INTEGER NOT NULL REFERENCES events (id) ON DELETE CASCADE,
    attendee_id INTEGER NOT NULL REFERENCES users (id),
    tickets_booked INTEGER NOT NULL,
    total_price NUMERIC(10, 2) NOT NULL,
    status TEXT NOT NULL DEFAULT 'confirmed',
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    CONSTRAINT bookings_tickets_check CHECK (tickets_booked > 0),
    CONSTRAINT bookings_status_check CHECK (status IN ('confirmed', 'cancelled')),
    CONSTRAINT bookings_price_check CHECK (total_price >= 0)
  )`,
  "CREATE INDEX IF NOT EXISTS events_created_idx ON events (created_at DESC)",
  "CREATE INDEX IF NOT EXISTS bookings_event_status_idx ON bookings (event_id, status)",
  "CREATE INDEX IF NOT EXISTS bookings_attendee_created_idx ON bookings (attendee_id, created_at DESC)",
];

// creates the tables when they are not there yet
export async function initDb() {
  for (const statement of schema) {
    await pool.query(statement);
  }
}
