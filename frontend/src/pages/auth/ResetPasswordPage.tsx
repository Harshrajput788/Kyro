import { useEffect, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, Loader2 } from "lucide-react";

import {
    Navigate,
    Link,
    useLocation,
    useNavigate
} from "react-router-dom";

import { REGEXP_ONLY_DIGITS } from "input-otp";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
    InputOTP,
    InputOTPGroup,
    InputOTPSlot
} from "@/components/ui/input-otp";

import {
    resetPasswordSchema,
    type ResetPasswordFormData
} from "@/schemas/auth.schemas";

import { authService } from "@/services/auth.service";
import { getApiError } from "@/utils/getApiError";
import { useAppDispatch } from "@/store/hook";
import { clearAuth } from "@/store/auth/auth.slice";

const SLOT_CLASS = "h-14 w-11 text-xl sm:w-14";

export default function ResetPasswordPage() {
    const location = useLocation();
    const navigate = useNavigate();
    const dispatch = useAppDispatch();

    const email = location.state?.email ?? "";

    const [error, setError] = useState("");
    const [message, setMessage] = useState("");
    const [isSending, setIsSending] = useState(false);
    const [showPassword, setShowPassword] = useState(false);

    const [cooldownUntil, setCooldownUntil] = useState<number>(
        location.state?.cooldownUntil ?? 0
    );

    const [remainingTime, setRemainingTime] = useState(0);

    const {
        register,
        control,
        handleSubmit,
        formState: { errors, isSubmitting }
    } = useForm<ResetPasswordFormData>({
        resolver: zodResolver(resetPasswordSchema),
        defaultValues: {
            email,
            code: "",
            password: "",
            confirmPassword: ""
        }
    });

    useEffect(() => {
        const updateTimer = () => {
            setRemainingTime(
                Math.max(
                    0,
                    Math.ceil(
                        (cooldownUntil - Date.now()) / 1000
                    )
                )
            );
        };

        updateTimer();

        const timer = setInterval(updateTimer, 1000);

        return () => clearInterval(timer);
    }, [cooldownUntil]);

    const handleResend = async () => {
        if (
            isSending ||
            isSubmitting ||
            Date.now() < cooldownUntil
        ) return;

        setIsSending(true);
        setError("");
        setMessage("");

        try {
            const response =
                await authService.forgotPassword(email);

            setMessage(response.message);
            setCooldownUntil(Date.now() + 60_000);
            setRemainingTime(60);
        } catch (err) {
            setError(getApiError(err));
        } finally {
            setIsSending(false);
        }
    };

    const onSubmit = async (
        data: ResetPasswordFormData
    ) => {
        setError("");
        setMessage("");

        try {
            await authService.resetPassword(data);

            // Clear browser cookies through the backend.
            try {
                await authService.logout();
            } catch {
                // Password reset has already succeeded.
            }

            dispatch(clearAuth());

            navigate("/login", {
                replace: true,
                state: {
                    message: "Password reset successfully. Please sign in."
                }
            });
        } catch (err) {
            setError(getApiError(err));
        }
    };

    if (!email) {
        return <Navigate to="/forgot-password" replace />;
    }

    return (
        <div className="flex min-h-screen flex-col bg-background">
            <header className="flex items-center justify-between px-6 py-5 sm:px-10">
                <Link to="/" className="text-lg font-bold tracking-tight">
                    Kyro
                </Link>

                <p className="text-sm text-muted-foreground">
                    <span className="hidden sm:inline">
                        Wrong email?{" "}
                    </span>
                    <Link
                        to="/forgot-password"
                        className="font-medium text-foreground underline underline-offset-4"
                    >
                        Change email address
                    </Link>
                </p>
            </header>

            <main className="flex flex-1 items-center justify-center px-6 py-8">
                <div className="w-full max-w-md">
                    <h1 className="text-4xl font-semibold tracking-tight">
                        Reset your password
                    </h1>
                    <p className="mt-3 text-muted-foreground">
                        If an eligible account exists, we&rsquo;ve sent a
                        6-digit code to{" "}
                        <span className="break-all font-medium text-foreground">
                            {email}
                        </span>
                        .
                    </p>

                    <form
                        onSubmit={handleSubmit(onSubmit)}
                        className="mt-10 space-y-6"
                        noValidate
                    >
                        <input
                            type="hidden"
                            {...register("email")}
                        />

                        {error && (
                            <div
                                role="alert"
                                className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
                            >
                                {error}
                            </div>
                        )}

                        {message && (
                            <div
                                role="status"
                                className="rounded-md bg-muted px-3 py-2.5 text-sm text-foreground"
                            >
                                {message}
                            </div>
                        )}

                        <div className="space-y-2">
                            <Label htmlFor="code">Reset code</Label>

                            <Controller
                                name="code"
                                control={control}
                                render={({ field }) => (
                                    <InputOTP
                                        id="code"
                                        maxLength={6}
                                        pattern={REGEXP_ONLY_DIGITS}
                                        value={field.value}
                                        onChange={field.onChange}
                                        onBlur={field.onBlur}
                                        aria-label="Password reset code"
                                        aria-invalid={!!errors.code}
                                        aria-describedby={errors.code ? "code-error" : undefined}
                                    >
                                        <InputOTPGroup>
                                            {[0, 1, 2].map((index) => (
                                                <InputOTPSlot
                                                    key={index}
                                                    index={index}
                                                    className={SLOT_CLASS}
                                                />
                                            ))}
                                        </InputOTPGroup>

                                        <InputOTPGroup>
                                            {[3, 4, 5].map((index) => (
                                                <InputOTPSlot
                                                    key={index}
                                                    index={index}
                                                    className={SLOT_CLASS}
                                                />
                                            ))}
                                        </InputOTPGroup>
                                    </InputOTP>
                                )}
                            />

                            {errors.code && (
                                <p id="code-error" className="text-sm text-destructive">
                                    {errors.code.message}
                                </p>
                            )}

                            <div className="flex items-center justify-between gap-4 pt-1 text-sm">
                                <p className="text-muted-foreground">
                                    Didn&rsquo;t get a code?
                                </p>

                                <Button
                                    type="button"
                                    variant="ghost"
                                    size="sm"
                                    onClick={handleResend}
                                    disabled={
                                        isSending ||
                                        isSubmitting ||
                                        remainingTime > 0
                                    }
                                >
                                    {isSending
                                        ? "Sending..."
                                        : remainingTime > 0
                                            ? `Resend in ${remainingTime}s`
                                            : "Resend code"}
                                </Button>
                            </div>
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="password">New password</Label>
                            <div className="relative">
                                <Input
                                    id="password"
                                    type={showPassword ? "text" : "password"}
                                    autoComplete="new-password"
                                    className="h-12 pr-12"
                                    aria-invalid={!!errors.password}
                                    aria-describedby={errors.password ? "password-error" : undefined}
                                    {...register("password")}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((v) => !v)}
                                    aria-label={showPassword ? "Hide passwords" : "Show passwords"}
                                    aria-pressed={showPassword}
                                    className="absolute inset-y-0 right-0 flex w-12 items-center justify-center rounded-r-md text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                >
                                    {showPassword ? (
                                        <EyeOff className="h-4 w-4" />
                                    ) : (
                                        <Eye className="h-4 w-4" />
                                    )}
                                </button>
                            </div>
                            {errors.password && (
                                <p id="password-error" className="text-sm text-destructive">
                                    {errors.password.message}
                                </p>
                            )}
                        </div>

                        <div className="space-y-1.5">
                            <Label htmlFor="confirmPassword">Confirm password</Label>
                            <Input
                                id="confirmPassword"
                                type={showPassword ? "text" : "password"}
                                autoComplete="new-password"
                                className="h-12"
                                aria-invalid={!!errors.confirmPassword}
                                aria-describedby={
                                    errors.confirmPassword ? "confirm-password-error" : undefined
                                }
                                {...register("confirmPassword")}
                            />
                            {errors.confirmPassword && (
                                <p
                                    id="confirm-password-error"
                                    className="text-sm text-destructive"
                                >
                                    {errors.confirmPassword.message}
                                </p>
                            )}
                        </div>

                        <Button
                            type="submit"
                            className="h-12 w-full"
                            disabled={isSubmitting || isSending}
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Resetting password
                                </>
                            ) : (
                                "Reset password"
                            )}
                        </Button>
                    </form>
                </div>
            </main>
        </div>
    );
}