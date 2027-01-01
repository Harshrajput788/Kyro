import { prisma } from '../../config/db.js'
import type { Context } from 'hono';
import { forgotPasswordSchema, loginSchema, registerSchema, resetPasswordSchema, verifyEmailSchema, type RefreshTokenPayload } from './auth.schema.js';
import bcrypt from "bcrypt"
import { deleteCookie, getCookie, setCookie } from 'hono/cookie';
import { ApiError } from '../../utils/ApiError.js';
import type { AuthEnv } from './auth.middleware.js';
import { generateAccessToken, generateRefreshToken, verifyRefreshToken } from '../../utils/jwt.js';
import { redis } from '../../config/redis.js';
import { randomInt, createHmac } from 'node:crypto';
import { sendEmail } from '../../utils/sendEmail.js';
import { verificationEmailTemplate } from '../../template/verificationEmail.js';
import { env } from '../../config/env.js';
import { emailVerifiedTemplate } from '../../template/emailVerified.js';
import { forgotPasswordTemplate } from '../../template/forgotPassword.js';
import { passwordChangedTemplate } from '../../template/passwordChanged.js';
import { createSession, deleteSession, revokeAllSessions, rotateSession } from './auth.service.js';
import { setAuthCookies } from '../../utils/authCookie.js';
import { hashVerificationCode } from '../../utils/hashOtp.js';
import { validateRequest } from '../../utils/validateRequest.js';
import { invalidateUserCache } from '../../utils/invalidateUserCache.js';

export const register = async (c: Context) => {
    const {name,email,username,password} = await validateRequest(c,registerSchema)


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

    const { refreshToken, sid, jti, expiresAt } = await generateRefreshToken(newUser.id);

    await createSession(
        newUser.id,
        sid,
        jti,
        expiresAt
    )

    setAuthCookies(c, accessToken, refreshToken, expiresAt);

    return c.json({
        message: "New user created successfully",
        success: true,
        user: newUser
    }, 201);
};

export const login = async (c: Context) => {

   const {email,password} = await validateRequest(c,loginSchema)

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

    const { refreshToken, sid, jti, expiresAt } = await generateRefreshToken(user.id);

    await createSession(
        user.id,
        sid,
        jti,
        expiresAt
    );

    setAuthCookies(c, accessToken, refreshToken, expiresAt);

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

    const cacheKey = `cache:user:${id}`;

    try {
        const cachedUser = await redis.get(cacheKey);

        if (cachedUser) {
            c.header("X-Cache", "HIT");

            return c.json({
                user: JSON.parse(cachedUser),
                message: "Get user successfully",
                success: true
            }, 200);
        }
    } catch (error) {
        console.error("User cache read failed:", error);
    }

    const user = await prisma.user.findUnique({
        where: { id },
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

    if (!user) {
        throw new ApiError(401, "User no longer exists");
    }

    try {
        await redis.set(
            cacheKey,
            JSON.stringify(user),
            "EX",
            300
        );
    } catch (error) {
        console.error("User cache write failed:", error);
    }

    c.header("X-Cache", "MISS");

    return c.json({
        user,
        message: "Get user successfully",
        success: true
    }, 200);
};

export const refreshAccessToken = async (c: Context) => {
    const refreshToken = getCookie(c, "refreshToken");

    if (!refreshToken) {
        throw new ApiError(401, "Refresh token is required");
    }

    let payload: RefreshTokenPayload;

    try {
        payload = await verifyRefreshToken(refreshToken);
    } catch {
        throw new ApiError(401, "Invalid or expired refresh token");
    }

    const userId = Number(payload.sub);

    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
            id: true,
            role: true,
            isVerified: true
        }
    });

    if (!user) {
        await deleteSession(payload.sid);

        throw new ApiError(401, "User no longer exists");
    }

    const accessToken = await generateAccessToken(
        user.id,
        user.role,
        user.isVerified
    );

    const newToken = await generateRefreshToken(
        userId,
        payload.sid
    );

    await rotateSession(
        userId,
        payload.sid,
        payload.jti,
        newToken.jti,
        newToken.expiresAt
    );

    setAuthCookies(
        c,
        accessToken,
        newToken.refreshToken,
        newToken.expiresAt
    )

    return c.json({
        success: true,
        message: "Access token refreshed successfully",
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
    const attemptsKey = `email:attempts:${user.id}`;

    const code = randomInt(100000, 1000000).toString();

    const hashedCode = hashVerificationCode(
        String(user.id),
        code
    );

    const status = Number(await redis.eval(
        `
        local allowed = redis.call(
            "SET", KEYS[1], ARGV[1], "EX", 60, "NX"
        )

        if not allowed then
            return 0
        end

        redis.call("SET", KEYS[2], ARGV[1], "EX", 300)
        redis.call("SET", KEYS[3], "0", "EX", 300)

        return 1
        `,
        3,
        cooldownKey,
        otpKey,
        attemptsKey,
        hashedCode
    ));

    if (status === 0) {
        throw new ApiError(
            429,
            "Please wait before requesting another verification code"
        );
    }

    if (status !== 1) {
        throw new ApiError(
            500,
            "Failed to generate verification code"
        );
    }

    try {
        await sendEmail({
            to: user.email,
            subject: "Verify your email address | Kyro",
            html: verificationEmailTemplate(code)
        });

    } catch (error) {
        console.error("Failed to send verification email:", error);

        await redis.eval(
            `
            if redis.call("GET", KEYS[1]) == ARGV[1] then
                redis.call("DEL", KEYS[1], KEYS[2])
            end

            if redis.call("GET", KEYS[3]) == ARGV[1] then
                redis.call("DEL", KEYS[3])
            end

            return 1
            `,
            3,
            otpKey,
            attemptsKey,
            cooldownKey,
            hashedCode
        );

        throw new ApiError(
            502,
            "Failed to send verification email. Please try again"
        );
    }

    return c.json({
        message: "Verification code sent successfully",
        success: true
    }, 200);
};

export const verifyEmail = async (c: Context<AuthEnv>) => {
    const userId = Number(c.get("user").sub);

    const { code } = await validateRequest(c, verifyEmailSchema);

    const user = await prisma.user.findUnique({
        where: { id: userId },
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
            isVerified: true,
        },
    });

    if (!user) {
        throw new ApiError(401, "User no longer exists");
    }

    if (user.isVerified) {
        throw new ApiError(409, "Email is already verified");
    }

    const otpKey = `email:verification:${user.id}`;
    const attemptsKey = `email:attempts:${user.id}`;
    const cooldownKey = `email:cooldown:${user.id}`;

    const hashedCode = hashVerificationCode(
        String(user.id),
        code
    );

    const status = Number(
        await redis.eval(
            `
            local storedCode = redis.call("GET", KEYS[1])

            if not storedCode then
                return 0
            end

            local attempts = tonumber(
                redis.call("GET", KEYS[2]) or "0"
            )

            if attempts >= 5 then
                redis.call("DEL", KEYS[1], KEYS[2])
                return -1
            end

            if storedCode ~= ARGV[1] then
                local count = redis.call("INCR", KEYS[2])
                local ttl = redis.call("PTTL", KEYS[1])

                if ttl > 0 then
                    redis.call("PEXPIRE", KEYS[2], ttl)
                end

                if count >= 5 then
                    redis.call("DEL", KEYS[1], KEYS[2])
                    return -1
                end

                return 0
            end

            redis.call("DEL", KEYS[1], KEYS[2])

            if redis.call("GET", KEYS[3]) == ARGV[1] then
                redis.call("DEL", KEYS[3])
            end

            return 1
            `,
            3,
            otpKey,
            attemptsKey,
            cooldownKey,
            hashedCode
        )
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
            "Invalid or expired verification code"
        );
    }

    const updatedUser = await prisma.user.update({
        where: { id: user.id },
        data: {
            isVerified: true,
        },
        select: {
            id: true,
            name: true,
            email: true,
            role: true,
            isVerified: true,
        },
    });

    await invalidateUserCache(updatedUser.id);

    const accessToken = await generateAccessToken(
        updatedUser.id,
        updatedUser.role,
        updatedUser.isVerified
    );

    const {
        refreshToken,
        expiresAt,
    } = await generateRefreshToken(updatedUser.id);

    setAuthCookies(
        c,
        accessToken,
        refreshToken,
        expiresAt
    );

    try {
        await sendEmail({
            to: updatedUser.email,
            subject: "Email Verified Successfully | Kyro",
            html: emailVerifiedTemplate(updatedUser.name),
        });
    } catch (error) {
        console.error(
            "Failed to send confirmation email:",
            error
        );
    }

    return c.json(
        {
            success: true,
            message: "Email verified successfully",
            data: {
                isVerified: updatedUser.isVerified,
            },
        },
        200
    );
};

const hashResetCode = (userId: number, code: string) => {
    return createHmac("sha256", env.PASSWORD_RESET_SECRET)
        .update(`${userId}:${code}`)
        .digest("hex");
};

export const sendForgotPassword = async (c: Context) => {
    const {email} = await validateRequest(c,forgotPasswordSchema);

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

    const code = randomInt(100000, 1000000).toString();
    const hashedCode = hashResetCode(user.id, code);

    const status = await redis.eval(
        `
        local allowed = redis.call(
            "SET", KEYS[1], ARGV[1], "EX", 60, "NX"
        )

        if not allowed then
            return 0
        end

        redis.call("SET", KEYS[2], ARGV[1], "EX", 300)
        redis.call("SET", KEYS[3], "0", "EX", 300)

        return 1
        `,
        3,
        cooldownKey,
        otpKey,
        attemptsKey,
        hashedCode
    );

    if (status === 0) {
        console.log("Password reset cooldown active");

        return c.json(response, 200);
    }

    if (status !== 1) {
        throw new ApiError(
            500,
            "Failed to generate password reset code"
        );
    }

    try {
        await sendEmail({
            to: user.email,
            subject: "Reset Your Password | Kyro",
            html: forgotPasswordTemplate(code)
        });
    } catch {
        console.error("Failed to send password reset email");

        await redis.eval(
            `
            if redis.call("GET", KEYS[1]) == ARGV[1] then
                redis.call("DEL", KEYS[1], KEYS[2])
            end

            if redis.call("GET", KEYS[3]) == ARGV[1] then
                redis.call("DEL", KEYS[3])
            end

            return 1
            `,
            3,
            otpKey,
            attemptsKey,
            cooldownKey,
            hashedCode
        );
    }

    return c.json(response, 200);
};

export const changePassword = async (c: Context) => {
    const {email,code,password} = await validateRequest(c,resetPasswordSchema);
    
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
        throw new ApiError(
            400,
            "Invalid or expired reset code"
        );
    }

    const otpKey = `password:reset:${user.id}`;
    const attemptsKey = `password:attempts:${user.id}`;
    const cooldownKey = `password:cooldown:${user.id}`;

    const hashedCode = hashResetCode(user.id, code);

    // Check OTP and count incorrect attempts without consuming it.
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
            local ttl = redis.call("PTTL", KEYS[1])

            if ttl > 0 then
                redis.call("PEXPIRE", KEYS[2], ttl)
            end

            if count >= 5 then
                redis.call("DEL", KEYS[1], KEYS[2])
                return -1
            end

            return 0
        end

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

    const consumed = await redis.eval(
        `
        local storedCode = redis.call("GET", KEYS[1])

        if not storedCode or storedCode ~= ARGV[1] then
            return 0
        end

        redis.call("DEL", KEYS[1], KEYS[2])

        if redis.call("GET", KEYS[3]) == ARGV[1] then
            redis.call("DEL", KEYS[3])
        end

        return 1
        `,
        3,
        otpKey,
        attemptsKey,
        cooldownKey,
        hashedCode
    );

    if (consumed !== 1) {
        throw new ApiError(
            400,
            "Invalid or expired reset code"
        );
    }

    await prisma.user.update({
        where: { id: user.id },
        data: {
            password: hashedPassword
        }
    });

    await revokeAllSessions(user.id);


    try {
        await sendEmail({
            to: user.email,
            subject: "Password Changed Successfully | Kyro",
            html: passwordChangedTemplate()
        });
    } catch {
        console.error(
            "Failed to send password confirmation email"
        );
    }

    return c.json({
        success: true,
        message: "Password changed successfully. Please log in again"
    }, 200);
};

export const logout = async (c: Context) => {

    const refreshToken = getCookie(c, "refreshToken");

    if (refreshToken) {
        let payload: RefreshTokenPayload | undefined;

        try {
            payload = await verifyRefreshToken(refreshToken)
        } catch (error) {
            // Invalid or expired token.
            // Continue logout and clear cookies.
        }

        if (payload) {
            await deleteSession(payload.sid);
        }
    }

    deleteCookie(c, "accessToken", {
        path: "/",
        secure: env.NODE_ENV === "production",
        httpOnly: true,
        sameSite: "Lax"
    });

    deleteCookie(c, "refreshToken", {
        path: "/api/auth",
        secure: env.NODE_ENV === "production",
        httpOnly: true,
        sameSite: "Lax"
    });

    return c.json({
        message: "User logged out successfully",
        success: true
    }, 200);
};