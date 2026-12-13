import { prisma } from '../../config/db.js'
import type { Context } from 'hono';
import { forgotPasswordSchema, loginSchema, registerSchema, resetPasswordSchema, verifyEmailSchema } from './auth.schema.js';
import bcrypt from "bcrypt"
import { deleteCookie, setCookie } from 'hono/cookie';
import { ApiError } from '../../utils/ApiError.js';
import type { AuthEnv } from './auth.middleware.js';
import { generateAccessToken } from '../../utils/jwt.js';
import { redis } from '../../config/redis.js';
import { randomInt,createHmac } from 'node:crypto';
import { sendEmail } from '../../utils/sendEmail.js';
import { verificationEmailTemplate } from '../../template/verificationEmail.js';
import { env } from '../../config/env.js';
import { emailVerifiedTemplate } from '../../template/emailVerified.js';
import { forgotPasswordTemplate } from '../../template/forgotPassword.js';
import { passwordChangedTemplate } from '../../template/passwordChanged.js';

export const register = async (c: Context) => {
    const body = await c.req.json();
    const result = registerSchema.safeParse(body);


    if (!result.success) {
        throw new ApiError(
            400,
            "Invalid input",
            result.error.issues
        );
    }

    const { name, password, username, email } = result.data;


    const hashPassword = await bcrypt.hash(password, 10);


    const newUser = await prisma.user.create({
        data: {
            name,
            email,
            username,
            password: hashPassword
        },
        select: {
            id: true,
            name: true,
            email: true,
            username: true,
            role: true,
            isVerified: true,
            createdAt: true
        }
    });

    const accessToken = await generateAccessToken(
        newUser.id,
        newUser.role,
        newUser.isVerified
    );

    setCookie(c, "accessToken", accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "Lax",
        maxAge: 15 * 60,
        path: "/"
    });

    return c.json({
        message: "New user created successfully",
        success: true,
        user: newUser
    }, 201);
};

export const login = async (c: Context) => {

    const body = await c.req.json();
    const result = loginSchema.safeParse(body);

    if (!result.success) {
        throw new ApiError(400, "Invalid input", result.error.issues);
    }

    const { email, password } = result.data;

    const user = await prisma.user.findUnique({
        where: { email }
    });

    if (!user) {
        throw new ApiError(401, "Invalid email or password");
    }

    const matchPassword = await bcrypt.compare(
        password,
        user.password
    );

    if (!matchPassword) {
        throw new ApiError(401, "Invalid email or password");
    }

    const accessToken = await generateAccessToken(
        user.id,
        user.role,
        user.isVerified
    );

    setCookie(c, "accessToken", accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "Lax",
        maxAge: 15 * 60,
        path: "/"
    });

    return c.json({
        success: true,
        message: "User logged in successfully",
        user: {
            id: user.id,
            name: user.name,
            email: user.email,
            username: user.username,
            isVerified: user.isVerified,
            role: user.role
        }
    }, 200);
};

export const getMe = async (c: Context<AuthEnv>) => {
    const payload = c.get("user");
    const id = Number(payload.sub);

    const user = await prisma.user.findUnique({
        where: {
            id,
        },
        select: {
            id: true,
            name: true,
            email: true,
            username: true,
            role: true,
            isVerified: true,
            createdAt: true
        }
    })

    if (!user) {
        throw new ApiError(401, "User no longer exists");
    }

    return c.json({
        user,
        message: "Get user successfully",
        success: true
    }, 200)
}

export const sendVerificationEmail = async (c: Context<AuthEnv>) => {
    const id = Number(c.get("user").sub);

    const user = await prisma.user.findUnique({
        where: { id },
        select: {
            id: true,
            email: true,
            isVerified: true
        }
    });

    if (!user) {
        throw new ApiError(401, "User no longer exists");
    }

    if (user.isVerified) {
        throw new ApiError(409, "Email is already verified");
    }

    const otpKey = `email:verification:${user.id}`;
    const cooldownKey = `email:cooldown:${user.id}`;

    const allowed = await redis.set(
        cooldownKey,
        "1",
        "EX",
        60,
        "NX"
    );

    if (!allowed) {
        throw new ApiError(
            429,
            "Please wait before requesting another verification code"
        );
    }

    const code = randomInt(100000, 1000000).toString();

    await redis.set(otpKey, code, "EX", 300);

    await sendEmail({
        to: user.email,
        subject: "Verify your email address | Kyro",
        html: verificationEmailTemplate(code)
    });

    return c.json({
        message: "Verification code sent successfully",
        success: true
    }, 200);
};

export const verifyEmail = async (c: Context<AuthEnv>) => {
    const id = Number(c.get("user").sub);

    const body = await c.req.json();
    const result = verifyEmailSchema.safeParse(body);

    if (!result.success) {
        throw new ApiError(
            400,
            "Validation failed",
            result.error.issues
        );
    }

    const { code } = result.data;

    const user = await prisma.user.findUnique({
        where: { id },
        select: {
            id: true,
            name:true,
            email: true,
            role:true,
            isVerified: true
        }
    });

    if (!user) {
        throw new ApiError(401, "User no longer exists");
    }

    if (user.isVerified) {
        throw new ApiError(409, "Email is already verified");
    }

    const otpKey = `email:verification:${user.id}`;

    const verificationCode = await redis.get(otpKey);

    if (!verificationCode) {
        throw new ApiError(
            400,
            "Verification code has expired or was not requested"
        );
    }

    if (verificationCode !== code) {
        throw new ApiError(400, "Invalid verification code");
    }

    const updatedUser = await prisma.user.update({
        where: { id: user.id },
        data: {
            isVerified: true
        },
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
            isVerified: true
        }
    });

    await redis.del(otpKey);

    try {
        await sendEmail({
            to: user.email,
            subject: "Email Verified Successfully | Kyro",
            html: emailVerifiedTemplate(user.name)
        });
    } catch (error) {
        console.error("Failed to send confirmation email:", error);
    }

    const accessToken = await generateAccessToken(
        updatedUser.id,
        updatedUser.role,
        updatedUser.isVerified
    );

    setCookie(c, "accessToken", accessToken, {
        httpOnly: true,
        secure: process.env.NODE_ENV === "production",
        sameSite: "Lax",
        maxAge: 15 * 60,
        path: "/"
    });


    return c.json({
        success: true,
        message: "Email verified successfully"
    }, 200);
};

const hashResetCode = (userId: number, code: string) => {
    return createHmac("sha256", env.PASSWORD_RESET_SECRET)
        .update(`${userId}:${code}`)
        .digest("hex");
};

export const sendForgotPassword = async (c: Context) => {
    const body = await c.req.json();

    const result = forgotPasswordSchema.safeParse(body);

    if (!result.success) {
        throw new ApiError(
            400,
            "Validation failed",
            result.error.issues
        );
    }

    const { email } = result.data;

    const response = {
        success: true,
        message: "If the account exists, a password reset code will be sent"
    };

    const user = await prisma.user.findUnique({
        where: { email },
        select: {
            id: true,
            email: true,
            isVerified: true
        }
    });

    if (!user || !user.isVerified) {
        return c.json(response, 200);
    }

    const otpKey = `password:reset:${user.id}`;
    const cooldownKey = `password:cooldown:${user.id}`;
    const attemptsKey = `password:attempts:${user.id}`;

    const allowed = await redis.set(
        cooldownKey,
        "1",
        "EX",
        60,
        "NX"
    );

    if (!allowed) {
        return c.json(response, 200);
    }

    const code = randomInt(100000, 1000000).toString();

    const hashedCode = hashResetCode(user.id, code);

    await redis.multi()
        .set(otpKey, hashedCode, "EX", 300)
        .set(attemptsKey, "0", "EX", 300)
        .exec();

    try {
        await sendEmail({
            to: user.email,
            subject: "Reset Your Password | Kyro",
            html: forgotPasswordTemplate(code)
        });
    } catch (error) {
        console.error("Failed to send password reset email:", error);
    }

    return c.json(response, 200);
};

export const changePassword = async (c: Context) => {
    const body = await c.req.json();

    const result = resetPasswordSchema.safeParse(body);

    if (!result.success) {
        throw new ApiError(
            400,
            "Validation failed",
            result.error.issues
        );
    }

    const { email, code, password } = result.data;

    const user = await prisma.user.findUnique({
        where: { email },
        select: {
            id: true,
            email: true,
            password: true,
            isVerified: true
        }
    });

    if (!user || !user.isVerified) {
        throw new ApiError(400, "Invalid or expired reset code");
    }

    const otpKey = `password:reset:${user.id}`;
    const attemptsKey = `password:attempts:${user.id}`;

    const hashedCode = hashResetCode(user.id, code);

    const status = await redis.eval(
        `
        local storedCode = redis.call("GET", KEYS[1])

        if not storedCode then
            return 0
        end

        local attempts = tonumber(
            redis.call("GET", KEYS[2]) or "0"
        )

        if attempts >= 5 then
            return -1
        end

        if storedCode ~= ARGV[1] then
            local count = redis.call("INCR", KEYS[2])

            if count >= 5 then
                redis.call("DEL", KEYS[1], KEYS[2])
                return -1
            end

            return 0
        end

        redis.call("DEL", KEYS[1], KEYS[2])

        return 1
        `,
        2,
        otpKey,
        attemptsKey,
        hashedCode
    );

    if (status === -1) {
        throw new ApiError(
            429,
            "Too many incorrect attempts. Request a new code"
        );
    }

    if (status !== 1) {
        throw new ApiError(
            400,
            "Invalid or expired reset code"
        );
    }

    const isSamePassword = await bcrypt.compare(
        password,
        user.password
    );

    if (isSamePassword) {
        throw new ApiError(
            400,
            "New password must be different from your current password"
        );
    }

    const hashedPassword = await bcrypt.hash(password, 12);

    await prisma.user.update({
        where: { id: user.id },
        data: {
            password: hashedPassword
        }
    });

    try {
        await sendEmail({
            to: user.email,
            subject: "Password Changed Successfully | Kyro",
            html: passwordChangedTemplate()
        });
    } catch (error) {
        console.error(
            "Failed to send password confirmation email:",
            error
        );
    }

    return c.json({
        success: true,
        message: "Password changed successfully. Please log in again"
    }, 200);
};

export const logout = async (c: Context) => {
    deleteCookie(c, "accessToken", {
        path: "/",
        secure: process.env.NODE_ENV === "production",
        httpOnly: true,
        sameSite: "Lax"
    });

    return c.json({
        message: "User logged out successfully",
        success: true
    }, 200);
};