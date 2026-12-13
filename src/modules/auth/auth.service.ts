import bcrypt from "bcrypt";
import jwt, { SignOptions } from "jsonwebtoken";
import { pool } from "../../config/db";
import { env } from "../../config/env";
import { AppError } from "../../utils/AppError";
import { LoginInput, SignupInput } from "./auth.validation";

// makes a jwt with the user id and role
function signToken(id: number, role: string) {
  const options: SignOptions = {
    expiresIn: env.jwtExpiresIn as SignOptions["expiresIn"],
  };
  return jwt.sign({ id, role }, env.jwtSecret, options);
}

// true when postgres rejects a duplicate email
function isDuplicate(err: unknown) {
  return (
    typeof err === "object" &&
    err !== null &&
    "code" in err &&
    (err as { code?: string }).code === "23505"
  );
}

// creates an account and returns the public user
export async function signup(input: SignupInput) {
  const hashed = await bcrypt.hash(input.password, 10);
  try {
    const result = await pool.query(
      `INSERT INTO users (name, email, password, role)
       VALUES ($1, $2, $3, $4)
       RETURNING id, name, email, role, created_at, updated_at`,
      [input.name, input.email, hashed, input.role]
    );
    return result.rows[0];
  } catch (err) {
    if (isDuplicate(err)) {
      throw new AppError(409, "Email already registered");
    }
    throw err;
  }
}

// checks the email and password, then returns a token
export async function login(input: LoginInput) {
  const result = await pool.query(
    "SELECT id, name, email, password, role FROM users WHERE email = $1",
    [input.email]
  );
  const user = result.rows[0];
  if (!user) {
    throw new AppError(401, "Invalid email or password");
  }

  const matches = await bcrypt.compare(input.password, user.password);
  if (!matches) {
    throw new AppError(401, "Invalid email or password");
  }

  return {
    token: signToken(user.id, user.role),
    user: {
      id: user.id,
      name: user.name,
      email: user.email,
      role: user.role,
    },
  };
}
