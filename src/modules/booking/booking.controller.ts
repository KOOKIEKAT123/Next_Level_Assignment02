/// <reference path="../../types/express.d.ts" />
import { Request, Response } from "express";
import { readId } from "../../utils/readId";
import * as bookingService from "./booking.service";

// books tickets for the logged in user
export async function bookTickets(req: Request, res: Response) {
  const data = await bookingService.bookTickets(req.user!.id, req.body);
  res.status(201).json({
    success: true,
    message: "Tickets booked successfully",
    data,
  });
}

// returns bookings that belong to the logged in user
export async function getMyBookings(req: Request, res: Response) {
  const data = await bookingService.getMyBookings(req.user!.id);
  res.status(200).json({
    success: true,
    message: "Bookings retrieved successfully",
    data,
  });
}

// cancels one booking owned by the logged in user
export async function cancelBooking(req: Request, res: Response) {
  const data = await bookingService.cancelBooking(readId(req.params.id), req.user!.id);
  res.status(200).json({
    success: true,
    message: "Booking cancelled successfully",
    data,
  });
}
