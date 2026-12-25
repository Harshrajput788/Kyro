import { Link } from "react-router-dom";
import {  Mail, ArrowUpRight, Link2 } from "lucide-react";

const currentYear = new Date().getFullYear();

export default function Footer() {
    return (
        <footer className="border-t border-border bg-background">
            <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">

                <div className="grid gap-10 sm:grid-cols-2 lg:grid-cols-4">

                    {/* Brand */}
                    <div className="lg:col-span-2">
                        <Link
                            to="/"
                            className="text-2xl font-bold tracking-tight"
                        >
                            Kyro<span className="text-violet-500">.</span>
                        </Link>

                        <p className="mt-4 max-w-sm text-sm leading-7 text-muted-foreground">
                            A place to connect, create, and share ideas.
                            Discover blogs, communicate with people, and
                            become part of the conversation.
                        </p>

                        <div className="mt-6 flex items-center gap-3">
                            <a
                                href="https://github.com"
                                target="_blank"
                                rel="noreferrer"
                                aria-label="GitHub"
                                className="rounded-lg border border-border p-2.5 text-muted-foreground transition hover:border-primary hover:text-primary"
                            >
                                <Link2 size={18} />
                            </a>

                            <a
                                href="https://linkedin.com"
                                target="_blank"
                                rel="noreferrer"
                                aria-label="LinkedIn"
                                className="rounded-lg border border-border p-2.5 text-muted-foreground transition hover:border-primary hover:text-primary"
                            >
                                <Link2 size={18} />
                            </a>

                            <Link
                                to="/contact"
                                aria-label="Contact"
                                className="rounded-lg border border-border p-2.5 text-muted-foreground transition hover:border-primary hover:text-primary"
                            >
                                <Mail size={18} />
                            </Link>
                        </div>
                    </div>

                    {/* Navigation */}
                    <div>
                        <h3 className="font-semibold">Explore</h3>

                        <ul className="mt-5 space-y-3 text-sm text-muted-foreground">
                            <li>
                                <Link
                                    to="/"
                                    className="transition hover:text-foreground"
                                >
                                    Home
                                </Link>
                            </li>

                            <li>
                                <Link
                                    to="/about"
                                    className="transition hover:text-foreground"
                                >
                                    About Us
                                </Link>
                            </li>

                            <li>
                                <Link
                                    to="/contact"
                                    className="transition hover:text-foreground"
                                >
                                    Contact
                                </Link>
                            </li>
                        </ul>
                    </div>

                    {/* Account */}
                    <div>
                        <h3 className="font-semibold">Account</h3>

                        <ul className="mt-5 space-y-3 text-sm text-muted-foreground">
                            <li>
                                <Link
                                    to="/login"
                                    className="transition hover:text-foreground"
                                >
                                    Sign In
                                </Link>
                            </li>

                            <li>
                                <Link
                                    to="/register"
                                    className="transition hover:text-foreground"
                                >
                                    Create Account
                                </Link>
                            </li>

                            <li>
                                <Link
                                    to="/forgot-password"
                                    className="transition hover:text-foreground"
                                >
                                    Forgot Password
                                </Link>
                            </li>
                        </ul>
                    </div>
                </div>

                {/* Bottom */}
                <div className="mt-12 flex flex-col items-center justify-between gap-4 border-t border-border pt-6 text-center sm:flex-row sm:text-left">
                    <p className="text-sm text-muted-foreground">
                        © {currentYear} Kyro. All rights reserved.
                    </p>

                    <Link
                        to="/"
                        className="inline-flex items-center gap-1 text-sm text-muted-foreground transition hover:text-foreground"
                    >
                        Back to Home
                        <ArrowUpRight size={15} />
                    </Link>
                </div>

            </div>
        </footer>
    );
}