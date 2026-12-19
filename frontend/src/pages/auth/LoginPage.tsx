import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { Eye, EyeOff, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
    loginSchema,
    type LoginFormData
} from "@/schemas/auth.schemas";

import {
    useAppDispatch,
    useAppSelector
} from "@/store/hook";

import { loginUser } from "@/store/auth/auth.thunk";
import { clearError } from "@/store/auth/auth.slice";

export default function LoginPage() {
    const dispatch = useAppDispatch();
    const navigate = useNavigate();

    const location = useLocation();

    const successMessage = location.state?.message;

    const [showPassword, setShowPassword] = useState(false);

    const { isLoading, error } = useAppSelector(
        (state) => state.auth
    );

    const {
        register,
        handleSubmit,
        formState: { errors, isSubmitting }
    } = useForm<LoginFormData>({
        resolver: zodResolver(loginSchema),
        mode: "onBlur",
        defaultValues: {
            email: "",
            password: ""
        }
    });

    const busy = isLoading || isSubmitting;

    useEffect(() => {
        dispatch(clearError());
    }, [dispatch]);

    const onSubmit = async (data: LoginFormData) => {
        try {
            const user = await dispatch(
                loginUser(data)
            ).unwrap();

            navigate(
                user.isVerified ? "/" : "/verify-email",
                { replace: true }
            );
        } catch {
            // Error is handled by the Redux auth slice.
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
                        New to Kyro?{" "}
                    </span>
                    <Link
                        to="/register"
                        className="font-medium text-foreground underline underline-offset-4"
                    >
                        Create an account
                    </Link>
                </p>
            </header>

            <main className="flex flex-1 items-center justify-center px-6 pb-16">
                <div className="w-full max-w-md">
                    <h1 className="text-4xl font-semibold tracking-tight">
                        Welcome back
                    </h1>
                    <p className="mt-3 text-muted-foreground">
                        Sign in to continue to Kyro.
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

                        {successMessage && (
                            <p
                                role="status"
                                className="rounded-md bg-green-500/10 p-3 text-sm text-green-600"
                            >
                                {successMessage}
                            </p>
                        )}

                        <div className="space-y-1.5">
                            <Label htmlFor="email">Email</Label>
                            <Input
                                id="email"
                                type="email"
                                placeholder="you@example.com"
                                autoComplete="email"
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

                        <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                                <Label htmlFor="password">Password</Label>
                                <Link
                                    to="/forgot-password"
                                    className="text-sm text-muted-foreground underline-offset-4 hover:text-foreground hover:underline"
                                >
                                    Forgot password?
                                </Link>
                            </div>

                            <div className="relative">
                                <Input
                                    id="password"
                                    type={showPassword ? "text" : "password"}
                                    placeholder="Enter your password"
                                    autoComplete="current-password"
                                    className="h-12 pr-12"
                                    aria-invalid={!!errors.password}
                                    aria-describedby={errors.password ? "password-error" : undefined}
                                    {...register("password")}
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword((v) => !v)}
                                    aria-label={showPassword ? "Hide password" : "Show password"}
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

                        <Button
                            type="submit"
                            disabled={busy}
                            className="h-12 w-full"
                        >
                            {busy ? (
                                <>
                                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                    Signing in
                                </>
                            ) : (
                                "Sign in"
                            )}
                        </Button>
                    </form>
                </div>
            </main>
        </div>
    );
}