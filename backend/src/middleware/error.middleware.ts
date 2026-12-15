import type { ErrorHandler } from "hono";
import { HTTPException } from "hono/http-exception";

import { ApiError } from "../utils/ApiError.js";
import { env } from "../config/env.js";
import { Prisma } from "../generated/prisma/client.js";

export const errorHandler: ErrorHandler = (err, c) => {

    // Custom application errors
    if (err instanceof ApiError) {

        if (err.statusCode >= 500) {
            console.error(err);
        }

        return c.json({
            success: false,
            message: err.message,
            errors: err.errors
        }, err.statusCode);
    }

    // Hono HTTP exceptions
    if (err instanceof HTTPException) {

        const response = err.getResponse();

        response.headers.forEach((value, key) => {
            if (
                key !== "content-type" &&
                key !== "content-length"
            ) {
                c.header(key, value);
            }
        });

        return c.json({
            success: false,
            message: err.status >= 500
                ? "Internal server error"
                : err.message
        }, err.status);
    }

    // Prisma known request errors
    if (err instanceof Prisma.PrismaClientKnownRequestError) {

        switch (err.code) {

            case "P2002":
                return c.json({
                    success: false,
                    message: "A record with these details already exists"
                }, 409);

            case "P2025":
                return c.json({
                    success: false,
                    message: "Requested record not found"
                }, 404);

            case "P2003":
                return c.json({
                    success: false,
                    message: "Related record constraint violation"
                }, 409);

            case "P2024":
            case "P1001":
            case "P1017":

                console.error("Database unavailable:", err);

                return c.json({
                    success: false,
                    message: "Database temporarily unavailable"
                }, 503);
        }
    }

    // Prisma initialization errors
    if (err instanceof Prisma.PrismaClientInitializationError) {

        console.error("Database initialization failed:", err);

        return c.json({
            success: false,
            message: "Database temporarily unavailable"
        }, 503);
    }

    // Unexpected server errors
    console.error({
        name: err.name,
        message: err.message,
        method: c.req.method,
        path: c.req.path,
        stack: err.stack,
        timestamp: new Date().toISOString()
    });

    return c.json({
        success: false,
        message: env.NODE_ENV === "production"
            ? "Internal server error"
            : err.message
    }, 500);
};