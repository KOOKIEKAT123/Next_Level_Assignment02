type FieldError = {
  field: string;
  message: string;
};

export class AppError extends Error {
  statusCode: number;
  errors?: FieldError[];

  // builds an http error the handler can send
  constructor(statusCode: number, message: string, errors?: FieldError[]) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
  }
}
