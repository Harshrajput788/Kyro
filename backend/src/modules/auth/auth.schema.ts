import { boolean, z } from "zod";

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Name must contain at least 2 characters")
    .max(50, "Name cannot exceed 50 characters"),

  email: z
    .email("Invalid email address")
    .trim()
    .toLowerCase(),

  username: z
    .string()
    .trim()
    .toLowerCase()
    .min(3, "Username must contain at least 3 characters")
    .max(30, "Username cannot exceed 30 characters")
    .regex(
      /^[a-z0-9_]+$/,
      "Username can only contain letters, numbers and underscores"
    ),

  password: z
    .string()
    .min(8, "Password must contain at least 8 characters")
    .max(64, "Password cannot exceed 64 characters")
    .regex(/[A-Z]/, "Password must contain an uppercase letter")
    .regex(/[a-z]/, "Password must contain a lowercase letter")
    .regex(/[0-9]/, "Password must contain a number")
    .regex(/[^a-zA-Z0-9\s]/, "Password must contain a special character"),
}).strict();


export const loginSchema = z.object({
  email: z
    .email("Invalid email address")
    .trim()
    .toLowerCase(),

  password: z
    .string()
    .min(1, "Password is required")
    .max(64, "Invalid password"),
}).strict();

export const accessTokenSchema = z.object({
  sub: z.string().regex(/^[1-9]\d*$/, "Invalid user ID"),

  role: z.enum(["USER", "ADMIN"]),

  isVerified: z.boolean(),

  type: z.literal("access"),

  iat: z.number().int().positive(),

  exp: z.number().int().positive(),
});

export const refreshTokenSchema = z.object({
    sub: z.string().regex(/^[1-9]\d*$/, "Invalid user ID"),

    sid: z.uuid(),

    jti: z.uuid(),

    type: z.literal("refresh"),

    iat: z.number().int().positive(),

    exp: z.number().int().positive()
}).strict();


export const verifyEmailSchema = z.object({
  code: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Verification code must contain exactly 6 digits")
}).strict();

export const forgotPasswordSchema = z.object({
    email: z.string().trim().toLowerCase().email()
}).strict();

export const resetPasswordSchema = z.object({
    email: z.string().trim().toLowerCase().email(),

    code: z.string()
        .trim()
        .regex(/^\d{6}$/, "Code must contain exactly 6 digits"),

    password: z.string()
        .min(8, "Password must contain at least 8 characters")
        .max(64)
        .regex(/[A-Z]/, "Uppercase letter required")
        .regex(/[a-z]/, "Lowercase letter required")
        .regex(/[0-9]/, "Number required")
        .regex(/[^a-zA-Z0-9]/, "Special character required")
        .refine(
            password => Buffer.byteLength(password, "utf8") <= 72,
            "Password must not exceed 72 bytes"
        ),

    confirmPassword: z.string()

}).strict().refine(
    data => data.password === data.confirmPassword,
    {
        message: "Passwords do not match",
        path: ["confirmPassword"]
    }
);

export const refreshSessionSchema = z.object({
    userId: z.number().int().positive(),
    sid: z.uuid(),
    jti: z.uuid(),
    createdAt: z.number().int().positive(),
    expiresAt: z.number().int().positive()
}).strict();


export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export type VerifyEmailInput = z.infer<typeof verifyEmailSchema>;

export type AccessTokenPayload = z.infer<
  typeof accessTokenSchema
>;

export type RefreshSession = z.infer<typeof refreshSessionSchema>;

export type RefreshTokenPayload = z.infer<typeof refreshTokenSchema>;

export type RegisterInput = z.infer<typeof registerSchema>;

export type LoginInput = z.infer<typeof loginSchema>;