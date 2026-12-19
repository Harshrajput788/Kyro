import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate } from "react-router-dom";
import { Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
    forgotPasswordSchema,
    type ForgotPasswordFormData
} from "@/schemas/auth.schemas";

import { authService } from "@/services/auth.service";
import { getApiError } from "@/utils/getApiError";

export default function ForgotPasswordPage() {
    const navigate = useNavigate();
    const [error, setError] = useState("");

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting }
    } = useForm<ForgotPasswordFormData>({
        resolver: zodResolver(forgotPasswordSchema),
        defaultValues: {
            email: ""
        }
    });

    const onSubmit = async (
        data: ForgotPasswordFormData
    ) => {
        setError("");

        try {
            await authService.forgotPassword(data.email);

            navigate("/reset-password", {
                state: {
                    email: data.email,
                    // eslint-disable-next-line react-hooks/purity
                    cooldownUntil: Date.now() + 60_000
                }
            });
        } catch (err) {
            setError(getApiError(err));
        }
    };

    return (
        <div className="flex min-h-screen flex-col bg-background">
            <header className="flex items-center justify-between px-6 py-5 sm:px-10">
                <Link to="/" className="text-lg font-bold tracking-tight">
                    Kyro
                </Link>

                <p className="text-sm text-muted-foreground">
                    <span className="hidden sm:inline">
                        Remembered it?{" "}
                    </span>
                    <Link
                        to="/login"
                        className="font-medium text-foreground underline underline-offset-4"
                    >
                        Back to sign in
                    </Link>
                </p>
            </header>

            <main className="flex flex-1 items-center justify-center px-6 pb-16">
                <div className="w-full max-w-md">
                    <h1 className="text-4xl font-semibold tracking-tight">
                        Forgot your password?
                    </h1>
                    <p className="mt-3 text-muted-foreground">
                        Enter the email you registered with and we&rsquo;ll
                        send you a code to reset it.
                    </p>

                    <form
                        onSubmit={handleSubmit(onSubmit)}
                        className="mt-10 space-y-6"
                        noValidate
                    >
                        {error && (
                            <div
                                role="alert"
                                className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
                            >
                                {error}
                            </div>
                        )}

                        <div className="space-y-1.5">
                            <Label htmlFor="email">Email</Label>
                            <Input
                                id="email"
                                type="email"
                                autoComplete="email"
                                placeholder="you@example.com"
                                className="h-12"
                                aria-invalid={!!errors.email}
                                aria-describedby={errors.email ? "email-error" : undefined}
                                {...register("email")}
                            />
                            {errors.email && (
                                <p id="email-error" className="text-sm text-destructive">
                                    {errors.email.message}
                                </p>
                            )}
                        </div>

                        <Button
                            type="submit"
                            className="h-12 w-full"
                            disabled={isSubmitting}
                        >
                            {isSubmitting ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Sending
                                </>
                            ) : (
                                "Send reset code"
                            )}
                        </Button>
                    </form>
                </div>
            </main>
        </div>
    );
}