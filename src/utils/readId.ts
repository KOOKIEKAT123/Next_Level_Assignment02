import { AppError } from "./AppError";

// turns a route id into a number or throws 400
export function readId(value: string | string[] | undefined) {
  const raw = Array.isArray(value) ? value[0] : value;
  if (!raw || !/^[1-9]\d*$/.test(raw)) {
    throw new AppError(400, "Validation Error", [
      { field: "id", message: "Invalid id" },
    ]);
  }
  return Number(raw);
}
