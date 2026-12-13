import { NextFunction, Request, Response } from "express";
import { AppError } from "../utils/AppError";

// turns errors into the json shape the api uses
export function errorHandler(
  err: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction
) {
  if (err instanceof AppError) {
    const body: {
      success: false;
      message: string;
      errors?: { field: string; message: string }[];
    } = {
      success: false,
      message: err.message,
    };
    if (err.errors) {
      body.errors = err.errors;
    }
    res.status(err.statusCode).json(body);
    return;
  }

  if (isBadJson(err)) {
    res.status(400).json({
      success: false,
      message: "Invalid JSON",
    });
    return;
  }

  console.error(err);
  res.status(500).json({
    success: false,
    message: "Internal server error",
  });
}

// true when the body parser could not read the json
function isBadJson(err: unknown) {
  return (
    typeof err === "object" &&
    err !== null &&
    "type" in err &&
    (err as { type?: string }).type === "entity.parse.failed"
  );
}
