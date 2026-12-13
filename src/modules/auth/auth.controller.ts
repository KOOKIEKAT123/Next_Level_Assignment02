import { Request, Response } from "express";
import * as authService from "./auth.service";

// registers a user
export async function signup(req: Request, res: Response) {
  const data = await authService.signup(req.body);
  res.status(201).json({
    success: true,
    message: "User registered successfully",
    data,
  });
}

// logs a user in
export async function login(req: Request, res: Response) {
  const data = await authService.login(req.body);
  res.status(200).json({
    success: true,
    message: "Login successful",
    data,
  });
}
