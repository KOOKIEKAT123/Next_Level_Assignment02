import { Router } from "express";
import { requireAuth } from "../../middleware/auth.middleware";
import { validateBody } from "../../middleware/validate.middleware";
import * as bookingController from "./booking.controller";
import { bookSchema } from "./booking.validation";

export const bookingRouter = Router();

bookingRouter.post("/", requireAuth, validateBody(bookSchema), bookingController.bookTickets);
bookingRouter.get("/", requireAuth, bookingController.getMyBookings);
bookingRouter.patch("/:id/cancel", requireAuth, bookingController.cancelBooking);
