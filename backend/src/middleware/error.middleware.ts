import type { ErrorHandler } from "hono";
import { HTTPException } from "hono/http-exception";

import { ApiError } from "../utils/ApiError.js";
import { env } from "../config/env.js";

export const errorHandler: ErrorHandler = (err, c) => {
  if (err instanceof ApiError) {
    return c.json(
      {
        success: false,
        message: err.message,
        errors: err.errors,
      },
      err.statusCode
    );
  }

  if (err instanceof HTTPException) {
    return c.json(
      {
        success: false,
        message: err.message,
      },
      err.status
    );
  }

  console.error(err);

  return c.json(
    {
      success: false,

      message:
        env.NODE_ENV === "production"
          ? "Internal server error"
          : err.message,
    },
    500
  );
};