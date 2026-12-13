import { z } from "zod";

const title = z.string().trim().min(1, "Title is required");
const description = z.string().trim().min(1, "Description is required");
const category = z.string().trim().min(1, "Category is required");
const date = z.string().datetime({ offset: true, message: "Date is invalid" });
const location = z.string().trim().min(1, "Location is required");
const totalSeats = z.number().int().positive("Total seats must be greater than 0");
const price = z.number().min(0, "Price must be 0 or greater");

export const createEventSchema = z.object({
  title,
  description,
  category,
  date,
  location,
  total_seats: totalSeats,
  price,
});

export const updateEventSchema = z
  .object({
    title: title.optional(),
    description: description.optional(),
    category: category.optional(),
    date: date.optional(),
    location: location.optional(),
    total_seats: totalSeats.optional(),
    price: price.optional(),
  })
  .refine((body) => Object.keys(body).length > 0, {
    message: "At least one field is required",
    path: ["body"],
  });

export type CreateEventInput = z.infer<typeof createEventSchema>;
export type UpdateEventInput = z.infer<typeof updateEventSchema>;
