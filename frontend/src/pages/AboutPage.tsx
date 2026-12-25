import {
    BookOpen,
    Users,
    MessageCircle,
    Video,
    ShieldCheck,
    Zap,
    ArrowRight,
    Code2,
    Globe,
} from "lucide-react";
import { Link } from "react-router-dom";

const features = [
    {
        icon: BookOpen,
        title: "Share Your Knowledge",
        description:
            "Create blogs, share your experiences, and publish ideas that can help others learn and grow.",
    },
    {
        icon: MessageCircle,
        title: "Real-Time Messaging",
        description:
            "Connect with other members through private conversations and real-time messaging.",
    },
    {
        icon: Video,
        title: "Audio & Video Calls",
        description:
            "Go beyond text conversations with built-in audio and video calling.",
    },
    {
        icon: Users,
        title: "Community",
        description:
            "Discover people, explore their profiles, and build meaningful connections.",
    },
];

const values = [
    {
        icon: ShieldCheck,
        title: "Privacy Matters",
        description:
            "Your conversations and account security should always be treated seriously.",
    },
    {
        icon: Zap,
        title: "Simple Experience",
        description:
            "We focus on making communication and content sharing straightforward.",
    },
    {
        icon: Globe,
        title: "Open Knowledge",
        description:
            "We believe ideas become more valuable when people share what they know.",
    },
];

export default function AboutPage() {
    return (
        <main className="min-h-screen bg-background text-foreground">
            {/* Hero */}
            <section className="relative overflow-hidden border-b border-border">
                <div className="pointer-events-none absolute -top-40 left-1/2 h-96 w-96 -translate-x-1/2 rounded-full bg-primary/10 blur-3xl" />

                <div className="relative mx-auto max-w-7xl px-4 py-24 text-center sm:px-6 lg:px-8">
                    <span className="inline-flex items-center gap-2 rounded-full border border-primary/20 bg-primary/10 px-4 py-2 text-sm font-medium text-primary">
                        <Code2 size={16} />
                        About Kyro
                    </span>

                    <h1 className="mx-auto mt-8 max-w-4xl text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
                        A place to{" "}
                        <span className="text-primary">
                            connect, create,
                        </span>{" "}
                        and share ideas.
                    </h1>

                    <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-muted-foreground sm:text-lg">
                        Kyro brings blogging, real-time messaging, and
                        communication together in one platform. Share what
                        you know, discover new perspectives, and connect
                        with people.
                    </p>

                    <div className="mt-10 flex flex-wrap justify-center gap-4">
                        <Link
                            to="/"
                            className="inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
                        >
                            Explore Kyro
                            <ArrowRight size={17} />
                        </Link>

                        <Link
                            to="/contact"
                            className="rounded-lg border border-border px-6 py-3 text-sm font-semibold transition hover:bg-muted"
                        >
                            Contact Us
                        </Link>
                    </div>
                </div>
            </section>

            {/* Introduction */}
            <section className="mx-auto grid max-w-7xl gap-12 px-4 py-20 sm:px-6 lg:grid-cols-2 lg:px-8">
                <div>
                    <p className="text-sm font-semibold uppercase tracking-widest text-primary">
                        Who We Are
                    </p>

                    <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">
                        More than just a blogging platform.
                    </h2>
                </div>

                <div className="space-y-5 text-base leading-8 text-muted-foreground">
                    <p>
                        Kyro is a platform designed to bring content
                        creation and communication closer together.
                        It gives people a space to publish their thoughts,
                        explore blogs, and connect with others.
                    </p>

                    <p>
                        Whether you want to share an idea, start a
                        conversation, or connect through an audio or
                        video call, Kyro brings these experiences
                        together in one place.
                    </p>
                </div>
            </section>

            {/* Features */}
            <section className="border-y border-border bg-muted/30">
                <div className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
                    <div className="mx-auto max-w-2xl text-center">
                        <p className="text-sm font-semibold uppercase tracking-widest text-primary">
                            What You Can Do
                        </p>

                        <h2 className="mt-4 text-3xl font-bold sm:text-4xl">
                            Everything starts with a connection.
                        </h2>

                        <p className="mt-4 leading-7 text-muted-foreground">
                            Tools that make sharing knowledge and
                            communicating with people easier.
                        </p>
                    </div>

                    <div className="mt-14 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
                        {features.map((feature) => {
                            const Icon = feature.icon;

                            return (
                                <div
                                    key={feature.title}
                                    className="rounded-2xl border border-border bg-background p-6 transition duration-300 hover:-translate-y-1 hover:border-primary/40"
                                >
                                    <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-primary/10 text-primary">
                                        <Icon size={23} />
                                    </div>

                                    <h3 className="mt-6 text-lg font-semibold">
                                        {feature.title}
                                    </h3>

                                    <p className="mt-3 text-sm leading-7 text-muted-foreground">
                                        {feature.description}
                                    </p>
                                </div>
                            );
                        })}
                    </div>
                </div>
            </section>

            {/* Values */}
            <section className="mx-auto max-w-7xl px-4 py-20 sm:px-6 lg:px-8">
                <div className="mx-auto max-w-2xl text-center">
                    <p className="text-sm font-semibold uppercase tracking-widest text-primary">
                        Our Principles
                    </p>

                    <h2 className="mt-4 text-3xl font-bold sm:text-4xl">
                        What guides Kyro
                    </h2>
                </div>

                <div className="mt-14 grid gap-10 md:grid-cols-3">
                    {values.map((value) => {
                        const Icon = value.icon;

                        return (
                            <div
                                key={value.title}
                                className="text-center"
                            >
                                <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
                                    <Icon size={26} />
                                </div>

                                <h3 className="mt-5 text-xl font-semibold">
                                    {value.title}
                                </h3>

                                <p className="mx-auto mt-3 max-w-sm text-sm leading-7 text-muted-foreground">
                                    {value.description}
                                </p>
                            </div>
                        );
                    })}
                </div>
            </section>

            {/* CTA */}
            <section className="border-t border-border">
                <div className="mx-auto max-w-4xl px-4 py-20 text-center">
                    <h2 className="text-3xl font-bold sm:text-4xl">
                        Ready to explore Kyro?
                    </h2>

                    <p className="mx-auto mt-4 max-w-xl leading-7 text-muted-foreground">
                        Discover blogs, connect with people, and
                        become part of the conversation.
                    </p>

                    <Link
                        to="/"
                        className="mt-8 inline-flex items-center gap-2 rounded-lg bg-primary px-6 py-3 text-sm font-semibold text-primary-foreground transition hover:opacity-90"
                    >
                        Get Started
                        <ArrowRight size={17} />
                    </Link>
                </div>
            </section>
        </main>
    );
}