import { useEffect, useState } from "react";
import { Link, Navigate, useNavigate } from "react-router-dom";
import { REGEXP_ONLY_DIGITS } from "input-otp";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";

import {
    InputOTP,
    InputOTPGroup,
    InputOTPSlot
} from "@/components/ui/input-otp";

import {
    useAppDispatch,
    useAppSelector
} from "@/store/hook";

import { authService } from "@/services/auth.service";
import { fetchCurrentUser } from "@/store/auth/auth.thunk";
import { verifyEmailSchema } from "@/schemas/auth.schemas";
import { getApiError } from "@/utils/getApiError";

const SLOT_CLASS = "h-14 w-11 text-xl sm:w-14";

export default function VerifyEmailPage() {
    const dispatch = useAppDispatch();
    const navigate = useNavigate();

    const { user, isAuthenticated } = useAppSelector(
        (state) => state.auth
    );

    const [code, setCode] = useState("");
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const [isSending, setIsSending] = useState(false);
    const [isVerifying, setIsVerifying] = useState(false);

    const [cooldownUntil, setCooldownUntil] = useState(0);
    const [remainingTime, setRemainingTime] = useState(0);

    useEffect(() => {
        const updateTimer = () => {
            setRemainingTime(
                Math.max(
                    0,
                    Math.ceil((cooldownUntil - Date.now()) / 1000)
                )
            );
        };

        updateTimer();

        const timer = setInterval(updateTimer, 1000);

        return () => clearInterval(timer);
    }, [cooldownUntil]);

    const handleSendCode = async () => {
        if (
            isSending ||
            isVerifying ||
            Date.now() < cooldownUntil
        ) return;

        setIsSending(true);
        setError("");
        setMessage("");

        try {
            const response =
                await authService.sendVerificationCode();

            setMessage(response.message);
            setCooldownUntil(Date.now() + 60_000);
            setRemainingTime(60);
        } catch (err) {
            setError(getApiError(err));
        } finally {
            setIsSending(false);
        }
    };

    const handleVerify = async () => {
        if (isVerifying || isSending) return;

        setError("");
        setMessage("");

        const result = verifyEmailSchema.safeParse({
            code
        });

        if (!result.success) {
            setError(
                result.error.issues[0]?.message ??
                "Invalid verification code"
            );

            return;
        }

        setIsVerifying(true);

        try {
            await authService.verifyEmail(code);

            const updatedUser = await dispatch(
                fetchCurrentUser()
            ).unwrap();

            if (!updatedUser?.isVerified) {
                throw new Error(
                    "Unable to confirm verification status"
                );
            }

            navigate("/", { replace: true });
        } catch (err) {
            setError(
                typeof err === "string"
                    ? err
                    : getApiError(err)
            );
        } finally {
            setIsVerifying(false);
        }
    };

    if (!isAuthenticated || !user) {
        return <Navigate to="/login" replace />;
    }

    if (user.isVerified) {
        return <Navigate to="/" replace />;
    }

    return (
        <div className="flex min-h-screen flex-col bg-background">
            <header className="flex items-center px-6 py-5 sm:px-10">
                <Link to="/" className="text-lg font-bold tracking-tight">
                    Kyro
                </Link>
            </header>

            <main className="flex flex-1 items-center justify-center px-6 pb-16">
                <div className="w-full max-w-md">
                    <h1 className="text-4xl font-semibold tracking-tight">
                        Verify your email
                    </h1>
                    <p className="mt-3 text-muted-foreground">
                        Enter the 6-digit code for{" "}
                        <span className="break-all font-medium text-foreground">
                            {user.email}
                        </span>
                        .
                    </p>

                    <form
                        className="mt-10 space-y-6"
                        onSubmit={(event) => {
                            event.preventDefault();
                            void handleVerify();
                        }}
                    >
                        <InputOTP
                            maxLength={6}
                            pattern={REGEXP_ONLY_DIGITS}
                            value={code}
                            onChange={setCode}
                            aria-label="Verification code"
                            disabled={isVerifying}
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

                        <Button
                            type="submit"
                            className="h-12 w-full"
                            disabled={
                                code.length !== 6 ||
                                isVerifying ||
                                isSending
                            }
                        >
                            {isVerifying ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Verifying
                                </>
                            ) : (
                                "Verify email"
                            )}
                        </Button>
                    </form>

                    <div className="mt-6 flex items-center justify-between gap-4 text-sm">
                        <p className="text-muted-foreground">
                            Codes expire after 5 minutes.
                        </p>

                        <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            onClick={handleSendCode}
                            disabled={
                                isSending ||
                                isVerifying ||
                                remainingTime > 0
                            }
                        >
                            {isSending
                                ? "Sending..."
                                : remainingTime > 0
                                    ? `Resend in ${remainingTime}s`
                                    : "Send verification code"}
                        </Button>
                    </div>
                </div>
            </main>
        </div>
    );
}