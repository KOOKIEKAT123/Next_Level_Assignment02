import { Router } from "express";
import { validateBody } from "../../middleware/validate.middleware";
import * as authController from "./auth.controller";
import { loginSchema, signupSchema } from "./auth.validation";

export const authRouter = Router();

authRouter.post("/signup", validateBody(signupSchema), authController.signup);
authRouter.post("/login", validateBody(loginSchema), authController.login);
