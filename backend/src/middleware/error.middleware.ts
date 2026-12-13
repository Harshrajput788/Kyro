import type { ErrorHandler } from "hono";
import { HTTPException } from "hono/http-exception";

import { ApiError } from "../utils/ApiError.js";
import { env } from "../config/env.js";
import { Prisma } from "../generated/prisma/client.js";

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

  if (
    err instanceof Prisma.PrismaClientKnownRequestError &&
    err.code === "P2002"
  ) {
    return c.json({
      success: false,
      message: "Email or username already exists"
    }, 409);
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