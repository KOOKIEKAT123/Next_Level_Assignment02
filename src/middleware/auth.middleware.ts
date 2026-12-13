/// <reference path="../types/express.d.ts" />
import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import { env } from "../config/env";
import { AppError } from "../utils/AppError";

// reads the token, checks it, and sets req.user
export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  const header = req.headers.authorization;
  if (!header) {
    next(new AppError(401, "Unauthorized"));
    return;
  }

  const token = header.startsWith("Bearer ") ? header.slice(7).trim() : header.trim();
  if (!token) {
    next(new AppError(401, "Unauthorized"));
    return;
  }

  try {
    const decoded = jwt.verify(token, env.jwtSecret);
    if (typeof decoded !== "object" || decoded === null) {
      next(new AppError(401, "Unauthorized"));
      return;
    }

    const id = Number(decoded.id);
    const role = decoded.role;
    if (!Number.isInteger(id) || id <= 0 || (role !== "attendee" && role !== "organizer")) {
      next(new AppError(401, "Unauthorized"));
      return;
    }

    req.user = { id, role };
    next();
  } catch {
    next(new AppError(401, "Unauthorized"));
  }
}

// lets only organizers through
export function requireOrganizer(req: Request, _res: Response, next: NextFunction) {
  if (req.user?.role !== "organizer") {
    next(new AppError(403, "Only organizers can do this"));
    return;
  }
  next();
}
