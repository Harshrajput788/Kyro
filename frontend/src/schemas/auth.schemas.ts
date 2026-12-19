import { z } from "zod";

export const registerSchema = z.object({
    name: z.string()
        .trim()
        .min(2, "Name must contain at least 2 characters")
        .max(50),

    username: z.string()
        .trim()
        .toLowerCase()
        .min(3, "Username must contain at least 3 characters")
        .max(30)
        .regex(
            /^[a-z0-9_]+$/,
            "Only letters, numbers and underscores are allowed"
        ),

    email: z.string()
        .trim()
        .toLowerCase()
        .pipe(z.email("Enter a valid email address")),

    password: z.string()
        .min(8, "Password must contain at least 8 characters")
        .max(64)
        .regex(/[A-Z]/, "Include an uppercase letter")
        .regex(/[a-z]/, "Include a lowercase letter")
        .regex(/[0-9]/, "Include a number")
        .regex(/[^a-zA-Z0-9]/, "Include a special character"),

    confirmPassword: z.string()
}).refine(
    (data) => data.password === data.confirmPassword,
    {
        message: "Passwords do not match",
        path: ["confirmPassword"]
    }
);

export const loginSchema = z.object({
    email: z.string()
        .trim()
        .toLowerCase()
        .pipe(z.email("Enter a valid email address")),

    password: z.string()
        .min(1, "Password is required")
        .max(64, "Password is too long")
});

export const verifyEmailSchema = z.object({
    code: z.string().regex(
        /^\d{6}$/,
        "Enter a valid 6-digit verification code"
    )
});

export type VerifyEmailFormData = z.infer<
    typeof verifyEmailSchema
>;

export const forgotPasswordSchema = z.object({
    email: z.string()
        .trim()
        .toLowerCase()
        .pipe(z.email("Enter a valid email address"))
});

export const resetPasswordSchema = z.object({
    email: z.string()
        .trim()
        .toLowerCase()
        .pipe(z.email("Enter a valid email address")),

    code: z.string()
        .regex(/^\d{6}$/, "Enter a valid 6-digit code"),

    password: z.string()
        .min(8, "Password must contain at least 8 characters")
        .max(64, "Password is too long")
        .regex(/[A-Z]/, "Include an uppercase letter")
        .regex(/[a-z]/, "Include a lowercase letter")
        .regex(/[0-9]/, "Include a number")
        .regex(/[^a-zA-Z0-9]/, "Include a special character")
        .refine(
            (password) => new TextEncoder().encode(password).length <= 72,
            "Password must not exceed 72 bytes"
        ),

    confirmPassword: z.string()
}).refine(
    (data) => data.password === data.confirmPassword,
    {
        message: "Passwords do not match",
        path: ["confirmPassword"]
    }
);

export type ForgotPasswordFormData = z.infer<
    typeof forgotPasswordSchema
>;

export type ResetPasswordFormData = z.infer<
    typeof resetPasswordSchema
>;

export type LoginFormData = z.infer<typeof loginSchema>;

export type RegisterFormData = z.infer<typeof registerSchema>;