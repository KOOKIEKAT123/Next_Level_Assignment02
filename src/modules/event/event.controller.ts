/// <reference path="../../types/express.d.ts" />
import { Request, Response } from "express";
import { readId } from "../../utils/readId";
import * as eventService from "./event.service";

// creates an event for the logged in organizer
export async function createEvent(req: Request, res: Response) {
  const data = await eventService.createEvent(req.user!.id, req.body);
  res.status(201).json({
    success: true,
    message: "Event created successfully",
    data,
  });
}

// returns every event, or the ones matching search
export async function getEvents(req: Request, res: Response) {
  const raw = req.query.search;
  const search = typeof raw === "string" ? raw : undefined;
  const data = await eventService.getEvents(search);
  res.status(200).json({
    success: true,
    message: "Events retrieved successfully",
    data,
  });
}

// returns one event and its organizer
export async function getEvent(req: Request, res: Response) {
  const data = await eventService.getEvent(readId(req.params.id));
  res.status(200).json({
    success: true,
    message: "Event retrieved successfully",
    data,
  });
}

// updates an event owned by the organizer
export async function updateEvent(req: Request, res: Response) {
  const data = await eventService.updateEvent(
    readId(req.params.id),
    req.user!.id,
    req.body
  );
  res.status(200).json({
    success: true,
    message: "Event updated successfully",
    data,
  });
}

// deletes an event owned by the organizer
export async function deleteEvent(req: Request, res: Response) {
  await eventService.deleteEvent(readId(req.params.id), req.user!.id);
  res.status(200).json({
    success: true,
    message: "Event deleted successfully",
    data: null,
  });
}
