import { Router } from "express";
import { requireAuth, requireOrganizer } from "../../middleware/auth.middleware";
import { validateBody } from "../../middleware/validate.middleware";
import * as eventController from "./event.controller";
import { createEventSchema, updateEventSchema } from "./event.validation";

export const eventRouter = Router();

eventRouter.post(
  "/",
  requireAuth,
  requireOrganizer,
  validateBody(createEventSchema),
  eventController.createEvent
);
eventRouter.get("/", eventController.getEvents);
eventRouter.get("/:id", eventController.getEvent);
eventRouter.patch(
  "/:id",
  requireAuth,
  validateBody(updateEventSchema),
  eventController.updateEvent
);
eventRouter.delete("/:id", requireAuth, eventController.deleteEvent);
