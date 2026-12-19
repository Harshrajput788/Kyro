import { useState, type FormEvent } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Eye, EyeOff, Loader2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

import {
    registerSchema,
    type RegisterFormData
} from "@/schemas/auth.schemas";

import {
    useAppDispatch,
    useAppSelector
} from "@/store/hook";

import { registerUser } from "@/store/auth/auth.thunk";

const STEP_ONE_FIELDS = ["name", "username", "email"] as const;

export default function RegisterPage() {
    const dispatch = useAppDispatch();
    const navigate = useNavigate();

    const [step, setStep] = useState<1 | 2>(1);
    const [showPassword, setShowPassword] = useState(false);

    const { isLoading, error } = useAppSelector(
        (state) => state.auth
    );

    const {
        register,
        handleSubmit,
        trigger,
        setFocus,
        formState: { errors }
    } = useForm<RegisterFormData>({
        resolver: zodResolver(registerSchema),
        mode: "onBlur"
    });

    const onSubmit = async (data: RegisterFormData) => {
        try {
            const user = await dispatch(
                registerUser({
                    name: data.name,
                    username: data.username,
                    email: data.email,
                    password: data.password
                })
            ).unwrap();

            navigate(
                user.isVerified ? "/" : "/verify-email",
                { replace: true }
            );
        } catch (err) {
            console.error("Registration failed:", err);
        }
    };

    const goNext = async () => {
        const valid = await trigger([...STEP_ONE_FIELDS]);
        if (!valid) return;
        setStep(2);
        setTimeout(() => setFocus("password"), 0);
    };

    const goBack = () => {
        setStep(1);
        setTimeout(() => setFocus("name"), 0);
    };

    // Enter on step 1 moves forward instead of submitting the whole form.
    const handleFormSubmit = (e: FormEvent<HTMLFormElement>) => {
        if (step === 1) {
            e.preventDefault();
            void goNext();
            return;
        }
        return handleSubmit(onSubmit)(e);
    };

    return (
        <div className="flex min-h-screen flex-col bg-background">
            <header className="flex items-center justify-between px-6 py-5 sm:px-10">
                <Link to="/" className="text-lg font-bold tracking-tight">
                    Kyro
                </Link>

                <p className="text-sm text-muted-foreground">
                    <span className="hidden sm:inline">
                        Already have an account?{" "}
                    </span>
                    <Link
                        to="/login"
                        className="font-medium text-foreground underline underline-offset-4"
                    >
                        Sign in
                    </Link>
                </p>
            </header>

            <main className="flex flex-1 items-center justify-center px-6 pb-16">
                <div className="w-full max-w-md">
                    <div
                        role="progressbar"
                        aria-label="Sign-up progress"
                        aria-valuemin={1}
                        aria-valuemax={2}
                        aria-valuenow={step}
                        aria-valuetext={`Step ${step} of 2`}
                        className="flex gap-2"
                    >
                        <div className="h-1 flex-1 rounded-full bg-foreground" />
                        <div
                            className={`h-1 flex-1 rounded-full transition-colors ${
                                step === 2 ? "bg-foreground" : "bg-muted"
                            }`}
                        />
                    </div>

                    <h1 className="mt-10 text-4xl font-semibold tracking-tight">
                        {step === 1 ? "Create your account" : "Set a password"}
                    </h1>
                    <p className="mt-3 text-muted-foreground">
                        {step === 1
                            ? "Create, connect and share your ideas."
                            : "Last step. Pick one you don't use anywhere else."}
                    </p>

                    <form
                        onSubmit={handleFormSubmit}
                        className="mt-10 space-y-6"
                        noValidate
                    >
                        {/* Step 1: kept mounted so values and errors persist */}
                        <div hidden={step !== 1} className="space-y-5">
                            <div className="space-y-1.5">
                                <Label htmlFor="name">Full name</Label>
                                <Input
                                    id="name"
                                    placeholder="Enter your name"
                                    autoComplete="name"
                                    className="h-12"
                                    aria-invalid={!!errors.name}
                                    aria-describedby={errors.name ? "name-error" : undefined}
                                    {...register("name")}
                                />
                                {errors.name && (
                                    <p id="name-error" className="text-sm text-destructive">
                                        {errors.name.message}
                                    </p>
                                )}
                            </div>

                            <div className="space-y-1.5">
                                <Label htmlFor="username">Username</Label>
                                <Input
                                    id="username"
                                    placeholder="Choose a username"
                                    autoComplete="username"
                                    className="h-12"
                                    aria-invalid={!!errors.username}
                                    aria-describedby={errors.username ? "username-error" : undefined}
                                    {...register("username")}
                                />
                                {errors.username && (
                                    <p id="username-error" className="text-sm text-destructive">
                                        {errors.username.message}
                                    </p>
                                )}
                            </div>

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
                        </div>

                        {/* Step 2 */}
                        <div hidden={step !== 2} className="space-y-5">
                            {error && step === 2 && (
                                <div
                                    role="alert"
                                    className="rounded-md border border-destructive/30 bg-destructive/10 px-3 py-2.5 text-sm text-destructive"
                                >
                                    {error}
                                </div>
                            )}

                            <div className="space-y-1.5">
                                <Label htmlFor="password">Password</Label>
                                <div className="relative">
                                    <Input
                                        id="password"
                                        type={showPassword ? "text" : "password"}
                                        placeholder="Create a password"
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
                                    placeholder="Confirm your password"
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
                        </div>

                        <div className="flex gap-3">
                            {step === 2 && (
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={goBack}
                                    disabled={isLoading}
                                    className="h-12 px-4"
                                    aria-label="Back to your details"
                                >
                                    <ArrowLeft className="h-4 w-4" />
                                </Button>
                            )}

                            {step === 1 ? (
                                <Button
                                    type="button"
                                    onClick={goNext}
                                    className="h-12 flex-1"
                                >
                                    Continue
                                </Button>
                            ) : (
                                <Button
                                    type="submit"
                                    disabled={isLoading}
                                    className="h-12 flex-1"
                                >
                                    {isLoading ? (
                                        <>
                                            <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                                            Creating account
                                        </>
                                    ) : (
                                        "Create account"
                                    )}
                                </Button>
                            )}
                        </div>
                    </form>
                </div>
            </main>
        </div>
    );
}