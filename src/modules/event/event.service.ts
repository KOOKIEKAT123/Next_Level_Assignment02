import { pool, withTx } from "../../config/db";
import { AppError } from "../../utils/AppError";
import { CreateEventInput, UpdateEventInput } from "./event.validation";

const eventColumns = `id, title, description, category, date, location,
  total_seats, available_seats, price, organizer_id, created_at, updated_at`;

// saves a new event for the organizer
export async function createEvent(userId: number, input: CreateEventInput) {
  const result = await pool.query(
    `INSERT INTO events
       (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
     VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8)
     RETURNING ${eventColumns}`,
    [
      input.title,
      input.description,
      input.category,
      input.date,
      input.location,
      input.total_seats,
      input.price,
      userId,
    ]
  );
  return result.rows[0];
}

// returns events, filtered when a search word is passed
export async function getEvents(search?: string) {
  const term = search?.trim();
  const pattern = term ? `%${term}%` : null;
  const result = await pool.query(
    `SELECT ${eventColumns}
     FROM events
     WHERE ($1::text IS NULL OR title ILIKE $1 OR description ILIKE $1)
     ORDER BY created_at DESC`,
    [pattern]
  );
  return result.rows;
}

// returns one event with the organizer name and email
export async function getEvent(id: number) {
  const result = await pool.query(
    `SELECT e.id, e.title, e.description, e.category, e.date, e.location,
            e.total_seats, e.available_seats, e.price, e.organizer_id,
            e.created_at, e.updated_at, u.name AS organizer_name, u.email AS organizer_email
     FROM events e
     JOIN users u ON u.id = e.organizer_id
     WHERE e.id = $1`,
    [id]
  );
  const row = result.rows[0];
  if (!row) {
    throw new AppError(404, "Event not found");
  }

  return {
    id: row.id,
    title: row.title,
    description: row.description,
    category: row.category,
    date: row.date,
    location: row.location,
    total_seats: row.total_seats,
    available_seats: row.available_seats,
    price: row.price,
    organizer_id: row.organizer_id,
    organizer: {
      id: row.organizer_id,
      name: row.organizer_name,
      email: row.organizer_email,
    },
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

// adds one column assignment to the update
function addSet(sets: string[], values: unknown[], column: string, value: unknown) {
  values.push(value);
  sets.push(column + " = $" + values.length);
}

// changes the fields the organizer sent
export async function updateEvent(id: number, userId: number, input: UpdateEventInput) {
  return withTx(async (client) => {
    const found = await client.query(
      "SELECT organizer_id FROM events WHERE id = $1 FOR UPDATE",
      [id]
    );
    const current = found.rows[0];
    if (!current) {
      throw new AppError(404, "Event not found");
    }
    if (current.organizer_id !== userId) {
      throw new AppError(403, "You can only update your own events");
    }

    const sets: string[] = [];
    const values: unknown[] = [];

    if (input.title !== undefined) addSet(sets, values, "title", input.title);
    if (input.description !== undefined) addSet(sets, values, "description", input.description);
    if (input.category !== undefined) addSet(sets, values, "category", input.category);
    if (input.date !== undefined) addSet(sets, values, "date", input.date);
    if (input.location !== undefined) addSet(sets, values, "location", input.location);
    if (input.price !== undefined) addSet(sets, values, "price", input.price);

    if (input.total_seats !== undefined) {
      const soldResult = await client.query(
        `SELECT COALESCE(SUM(tickets_booked), 0)::int AS sold
         FROM bookings
         WHERE event_id = $1 AND status = 'confirmed'`,
        [id]
      );
      const sold = soldResult.rows[0].sold as number;
      if (input.total_seats < sold) {
        throw new AppError(400, "Total seats cannot be less than tickets already sold");
      }
      addSet(sets, values, "total_seats", input.total_seats);
      addSet(sets, values, "available_seats", input.total_seats - sold);
    }

    sets.push("updated_at = NOW()");
    values.push(id);

    const updated = await client.query(
      `UPDATE events
       SET ${sets.join(", ")}
       WHERE id = $${values.length}
       RETURNING ${eventColumns}`,
      values
    );
    return updated.rows[0];
  });
}

// removes an event when it has no confirmed bookings
export async function deleteEvent(id: number, userId: number) {
  await withTx(async (client) => {
    const found = await client.query(
      `SELECT organizer_id,
              EXISTS (
                SELECT 1 FROM bookings
                WHERE event_id = $1 AND status = 'confirmed'
              ) AS has_confirmed
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [id]
    );
    const current = found.rows[0];
    if (!current) {
      throw new AppError(404, "Event not found");
    }
    if (current.organizer_id !== userId) {
      throw new AppError(403, "You can only delete your own events");
    }
    if (current.has_confirmed) {
      throw new AppError(400, "Cannot delete an event with confirmed bookings");
    }

    await client.query("DELETE FROM events WHERE id = $1", [id]);
  });
}
