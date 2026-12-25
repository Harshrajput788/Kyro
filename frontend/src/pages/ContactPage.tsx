import { useState } from "react";
import {
    Mail,
    MessageCircle,
    Send,
    CheckCircle2,
    Link,
} from "lucide-react";

import { z } from "zod";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

const contactSchema = z.object({
    name: z.string().trim().min(2, "Name must contain at least 2 characters."),
    email: z.string().trim().email("Enter a valid email address."),
    subject: z.string().trim().min(3, "Subject is required."),
    message: z
        .string()
        .trim()
        .min(10, "Message must contain at least 10 characters.")
        .max(2000, "Message cannot exceed 2000 characters."),
});

type ContactFormData = z.infer<typeof contactSchema>;

export default function ContactPage() {
    const [submitted, setSubmitted] = useState(false);

    const {
        register,
        handleSubmit,
        reset,
        formState: { errors, isSubmitting },
    } = useForm<ContactFormData>({
        resolver: zodResolver(contactSchema),
    });

    const onSubmit = async (data: ContactFormData) => {
        // UI-only for now. Connect this to the backend later.
        console.log("Contact form data:", data);

        setSubmitted(true);
        reset();
    };

    return (
        <main className="min-h-screen bg-background text-foreground">
            {/* Hero */}
            <section className="border-b border-border">
                <div className="mx-auto max-w-7xl px-4 py-20 text-center sm:px-6 lg:px-8">
                    <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-4 py-2 text-sm font-medium text-primary">
                        <MessageCircle size={16} />
                        Contact Kyro
                    </span>

                    <h1 className="mt-7 text-4xl font-bold tracking-tight sm:text-5xl">
                        Let's start a{" "}
                        <span className="text-primary">conversation.</span>
                    </h1>

                    <p className="mx-auto mt-5 max-w-2xl leading-8 text-muted-foreground">
                        Have a question, suggestion, or feedback?
                        Send us a message. We'd like to hear from you.
                    </p>
                </div>
            </section>

            {/* Contact Content */}
            <section className="mx-auto grid max-w-7xl gap-12 px-4 py-16 sm:px-6 lg:grid-cols-5 lg:px-8">
                {/* Information */}
                <div className="space-y-8 lg:col-span-2">
                    <div>
                        <p className="text-sm font-semibold uppercase tracking-widest text-primary">
                            Get In Touch
                        </p>

                        <h2 className="mt-3 text-3xl font-bold">
                            We'd love to hear from you.
                        </h2>

                        <p className="mt-4 leading-8 text-muted-foreground">
                            Whether you're experiencing an issue,
                            have an idea for Kyro, or simply want
                            to share your thoughts, use the form
                            to get in touch.
                        </p>
                    </div>

                    <div className="space-y-5">
                        <div className="flex items-start gap-4 rounded-xl border border-border p-5">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <Mail size={21} />
                            </div>

                            <div>
                                <h3 className="font-semibold">
                                    Email Support
                                </h3>

                                <p className="mt-1 text-sm text-muted-foreground">
                                    For questions and general enquiries.
                                </p>
                            </div>
                        </div>

                        <div className="flex items-start gap-4 rounded-xl border border-border p-5">
                            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                                <MessageCircle size={21} />
                            </div>

                            <div>
                                <h3 className="font-semibold">
                                    Feedback & Suggestions
                                </h3>

                                <p className="mt-1 text-sm text-muted-foreground">
                                    Help us identify improvements and
                                    new features.
                                </p>
                            </div>
                        </div>
                    </div>

                    <div>
                        <h3 className="font-semibold">
                            Find us online
                        </h3>

                        <div className="mt-4 flex gap-3">
                            <a
                                href="https://github.com"
                                target="_blank"
                                rel="noreferrer"
                                aria-label="GitHub"
                                className="flex h-11 w-11 items-center justify-center rounded-lg border border-border transition hover:border-primary hover:bg-primary/10"
                            >
                                <Link size={20} />
                            </a>

                            <a
                                href="https://linkedin.com"
                                target="_blank"
                                rel="noreferrer"
                                aria-label="LinkedIn"
                                className="flex h-11 w-11 items-center justify-center rounded-lg border border-border transition hover:border-primary hover:bg-primary/10"
                            >
                                <Link size={20} />
                            </a>
                        </div>
                    </div>
                </div>

                {/* Contact Form */}
                <div className="lg:col-span-3">
                    <div className="rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
                        <div className="mb-8">
                            <h2 className="text-2xl font-bold">
                                Send us a message
                            </h2>

                            <p className="mt-2 text-sm text-muted-foreground">
                                Fill in the details below.
                            </p>
                        </div>

                        {submitted && (
                            <div className="mb-6 flex items-center gap-3 rounded-lg border border-green-500/30 bg-green-500/10 p-4 text-sm text-green-600">
                                <CheckCircle2 size={20} />
                                Form validated successfully. Backend
                                submission is not connected yet.
                            </div>
                        )}

                        <form
                            onSubmit={handleSubmit(onSubmit)}
                            className="space-y-6"
                        >
                            <div className="grid gap-6 sm:grid-cols-2">
                                <div>
                                    <label className="mb-2 block text-sm font-medium">
                                        Your Name
                                    </label>

                                    <input
                                        {...register("name")}
                                        placeholder="Enter your name"
                                        className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm outline-none transition placeholder:text-muted-foreground focus:border-primary"
                                    />

                                    {errors.name && (
                                        <p className="mt-2 text-xs text-destructive">
                                            {errors.name.message}
                                        </p>
                                    )}
                                </div>

                                <div>
                                    <label className="mb-2 block text-sm font-medium">
                                        Email Address
                                    </label>

                                    <input
                                        {...register("email")}
                                        type="email"
                                        placeholder="you@example.com"
                                        className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm outline-none transition placeholder:text-muted-foreground focus:border-primary"
                                    />

                                    {errors.email && (
                                        <p className="mt-2 text-xs text-destructive">
                                            {errors.email.message}
                                        </p>
                                    )}
                                </div>
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium">
                                    Subject
                                </label>

                                <input
                                    {...register("subject")}
                                    placeholder="What is this about?"
                                    className="w-full rounded-lg border border-border bg-background px-4 py-3 text-sm outline-none transition placeholder:text-muted-foreground focus:border-primary"
                                />

                                {errors.subject && (
                                    <p className="mt-2 text-xs text-destructive">
                                        {errors.subject.message}
                                    </p>
                                )}
                            </div>

                            <div>
                                <label className="mb-2 block text-sm font-medium">
                                    Message
                                </label>

                                <textarea
                                    {...register("message")}
                                    rows={6}
                                    placeholder="Write your message here..."
                                    className="w-full resize-none rounded-lg border border-border bg-background px-4 py-3 text-sm outline-none transition placeholder:text-muted-foreground focus:border-primary"
                                />

                                {errors.message && (
                                    <p className="mt-2 text-xs text-destructive">
                                        {errors.message.message}
                                    </p>
                                )}
                            </div>

                            <button
                                type="submit"
                                disabled={isSubmitting}
                                className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-6 py-3 font-semibold text-primary-foreground transition hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                            >
                                Send Message
                                <Send size={17} />
                            </button>
                        </form>
                    </div>
                </div>
            </section>
        </main>
    );
}