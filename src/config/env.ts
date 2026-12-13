import dotenv from "dotenv";

dotenv.config();

// reads one required env value
function required(name: string) {
  const value = process.env[name];
  if (!value) {
    throw new Error("Missing env " + name);
  }
  return value;
}

const port = Number(process.env.PORT);

export const env = {
  port: Number.isInteger(port) && port > 0 ? port : 5000,
  databaseUrl: required("DATABASE_URL"),
  jwtSecret: required("JWT_SECRET"),
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
};
