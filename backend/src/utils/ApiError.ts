import type { ContentfulStatusCode } from "hono/utils/http-status";

export class ApiError extends Error {
  constructor(
    public readonly statusCode: ContentfulStatusCode,
    message: string,
    public readonly errors: unknown[] = []
  ) {
    super(message);

    this.name = "ApiError";

    Error.captureStackTrace(this, this.constructor);
  }
}