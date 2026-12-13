import { z } from "zod";

export const bookSchema = z.object({
  event_id: z.number().int().positive("Event id is invalid"),
  tickets_booked: z.number().int().min(1, "Must be at least 1"),
});

export type BookInput = z.infer<typeof bookSchema>;
