import express, { NextFunction, Request, Response } from "express";
import { errorHandler } from "./middleware/error.middleware";
import { authRouter } from "./modules/auth/auth.route";
import { bookingRouter } from "./modules/booking/booking.route";
import { eventRouter } from "./modules/event/event.route";
import { AppError } from "./utils/AppError";

const app = express();

app.disable("x-powered-by");
app.use(express.json());

app.use("/api/v1/auth", authRouter);
app.use("/api/v1/events", eventRouter);
app.use("/api/v1/bookings", bookingRouter);

// sends 404 when the path is not one of ours
function unknownRoute(_req: Request, _res: Response, next: NextFunction) {
  next(new AppError(404, "Route not found"));
}

app.use(unknownRoute);
app.use(errorHandler);

export default app;
