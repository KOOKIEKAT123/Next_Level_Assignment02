import { pool, withTx } from "../../config/db";
import { AppError } from "../../utils/AppError";
import { BookInput } from "./booking.validation";

// books seats and lowers the event inventory
export async function bookTickets(userId: number, input: BookInput) {
  return withTx(async (client) => {
    const found = await client.query(
      `SELECT id, organizer_id, available_seats, price, (date <= NOW()) AS passed
       FROM events
       WHERE id = $1
       FOR UPDATE`,
      [input.event_id]
    );
    const event = found.rows[0];
    if (!event) {
      throw new AppError(404, "Event not found");
    }
    if (event.organizer_id === userId) {
      throw new AppError(403, "You cannot book your own event");
    }
    if (event.passed) {
      throw new AppError(400, "Event has already passed");
    }
    if (event.available_seats < input.tickets_booked) {
      throw new AppError(400, "Insufficient available seats for this event");
    }

    await client.query(
      `UPDATE events
       SET available_seats = available_seats - $2, updated_at = NOW()
       WHERE id = $1`,
      [event.id, input.tickets_booked]
    );

    const inserted = await client.query(
      `INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price)
       VALUES ($1, $2, $3, $4::numeric * $5)
       RETURNING id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at`,
      [event.id, userId, input.tickets_booked, event.price, input.tickets_booked]
    );
    return inserted.rows[0];
  });
}

// shapes one booking row for the history list
function toListItem(row: {
  id: number;
  tickets_booked: number;
  total_price: string;
  status: string;
  created_at: Date;
  event_id: number;
  title: string;
  date: Date;
  location: string;
}) {
  return {
    id: row.id,
    event: {
      id: row.event_id,
      title: row.title,
      date: row.date,
      location: row.location,
    },
    tickets_booked: row.tickets_booked,
    total_price: row.total_price,
    status: row.status,
    created_at: row.created_at,
  };
}

// returns the logged in user's bookings, newest first
export async function getMyBookings(userId: number) {
  const result = await pool.query(
    `SELECT b.id, b.tickets_booked, b.total_price, b.status, b.created_at,
            e.id AS event_id, e.title, e.date, e.location
     FROM bookings b
     JOIN events e ON e.id = b.event_id
     WHERE b.attendee_id = $1
     ORDER BY b.created_at DESC`,
    [userId]
  );
  return result.rows.map(toListItem);
}

// cancels a booking and puts the seats back
export async function cancelBooking(id: number, userId: number) {
  return withTx(async (client) => {
    const found = await client.query(
      `SELECT b.id, b.event_id, b.attendee_id, b.tickets_booked, b.status,
              (e.date <= NOW()) AS passed
       FROM bookings b
       JOIN events e ON e.id = b.event_id
       WHERE b.id = $1
       FOR UPDATE`,
      [id]
    );
    const booking = found.rows[0];
    if (!booking) {
      throw new AppError(404, "Booking not found");
    }
    if (booking.attendee_id !== userId) {
      throw new AppError(403, "You can only cancel your own bookings");
    }
    if (booking.status === "cancelled") {
      throw new AppError(409, "Booking is already cancelled");
    }
    if (booking.passed) {
      throw new AppError(400, "Booking cannot be cancelled after the event has started");
    }

    const updated = await client.query(
      `UPDATE bookings
       SET status = 'cancelled', updated_at = NOW()
       WHERE id = $1
       RETURNING id, event_id, attendee_id, tickets_booked, total_price, status, created_at, updated_at`,
      [id]
    );

    await client.query(
      `UPDATE events
       SET available_seats = available_seats + $2, updated_at = NOW()
       WHERE id = $1`,
      [booking.event_id, booking.tickets_booked]
    );

    return updated.rows[0];
  });
}
