import { useState } from "react";
import { Link } from "react-router-dom";
import {
    User,
    Bell,
    ShieldCheck,
    Lock,
    ChevronRight,
    Mail,
    MessageCircle,
    Eye,
} from "lucide-react";

import { useAppSelector } from "@/store/hook";

export default function SettingsPage() {
    const user = useAppSelector((state) => state.auth.user);

    const [emailNotifications, setEmailNotifications] = useState(true);
    const [messageNotifications, setMessageNotifications] = useState(true);
    const [profileVisibility, setProfileVisibility] = useState(true);

    return (
        <main className="min-h-screen bg-background text-foreground">
            <div className="mx-auto max-w-4xl space-y-8 px-4 py-10">

                {/* Header */}
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">
                        Settings
                    </h1>

                    <p className="mt-2 text-muted-foreground">
                        Manage your account preferences and settings.
                    </p>
                </div>

                {/* Account */}
                <section className="space-y-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <User size={20} />
                        </div>

                        <div>
                            <h2 className="font-semibold">Account</h2>
                            <p className="text-sm text-muted-foreground">
                                Your personal account information.
                            </p>
                        </div>
                    </div>

                    <div className="rounded-xl border border-border">
                        <div className="flex items-center justify-between gap-4 border-b border-border p-5">
                            <div>
                                <p className="text-sm text-muted-foreground">
                                    Username
                                </p>
                                <p className="mt-1 font-medium">
                                    @{user?.username ?? "Unknown"}
                                </p>
                            </div>

                            <User size={19} className="text-muted-foreground" />
                        </div>

                        <div className="flex items-center justify-between gap-4 border-b border-border p-5">
                            <div>
                                <p className="text-sm text-muted-foreground">
                                    Email Address
                                </p>
                                <p className="mt-1 font-medium">
                                    {user?.email ?? "Not available"}
                                </p>
                            </div>

                            <Mail size={19} className="text-muted-foreground" />
                        </div>

                        <Link
                            to="/profile/me"
                            className="flex items-center justify-between p-5 transition hover:bg-muted/50"
                        >
                            <div>
                                <p className="font-medium">
                                    Edit Profile
                                </p>
                                <p className="mt-1 text-sm text-muted-foreground">
                                    Update your name, bio, and profile images.
                                </p>
                            </div>

                            <ChevronRight size={20} className="text-muted-foreground" />
                        </Link>
                    </div>
                </section>

                {/* Notifications */}
                <section className="space-y-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <Bell size={20} />
                        </div>

                        <div>
                            <h2 className="font-semibold">Notifications</h2>
                            <p className="text-sm text-muted-foreground">
                                Manage your notification preferences.
                            </p>
                        </div>
                    </div>

                    <div className="divide-y divide-border rounded-xl border border-border">
                        <SettingToggle
                            icon={<Mail size={19} />}
                            title="Email Notifications"
                            description="Receive updates and notifications through email."
                            checked={emailNotifications}
                            onChange={setEmailNotifications}
                        />

                        <SettingToggle
                            icon={<MessageCircle size={19} />}
                            title="Message Notifications"
                            description="Receive notifications when someone messages you."
                            checked={messageNotifications}
                            onChange={setMessageNotifications}
                        />
                    </div>
                </section>

                {/* Privacy */}
                <section className="space-y-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <ShieldCheck size={20} />
                        </div>

                        <div>
                            <h2 className="font-semibold">Privacy</h2>
                            <p className="text-sm text-muted-foreground">
                                Control your profile visibility.
                            </p>
                        </div>
                    </div>

                    <div className="rounded-xl border border-border">
                        <SettingToggle
                            icon={<Eye size={19} />}
                            title="Public Profile"
                            description="Allow other users to view your public profile."
                            checked={profileVisibility}
                            onChange={setProfileVisibility}
                        />
                    </div>
                </section>

                {/* Security */}
                <section className="space-y-4">
                    <div className="flex items-center gap-3">
                        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                            <Lock size={20} />
                        </div>

                        <div>
                            <h2 className="font-semibold">Security</h2>
                            <p className="text-sm text-muted-foreground">
                                Manage your account security.
                            </p>
                        </div>
                    </div>

                    <div className="rounded-xl border border-border">
                        <Link
                            to="/forgot-password"
                            className="flex items-center justify-between gap-4 p-5 transition hover:bg-muted/50"
                        >
                            <div>
                                <p className="font-medium">
                                    Change Password
                                </p>

                                <p className="mt-1 text-sm text-muted-foreground">
                                    Reset your account password.
                                </p>
                            </div>

                            <ChevronRight size={20} className="text-muted-foreground" />
                        </Link>
                    </div>
                </section>

                {/* Footer */}
                <div className="border-t border-border pt-6 text-center text-sm text-muted-foreground">
                    Kyro Settings
                </div>

            </div>
        </main>
    );
}

interface SettingToggleProps {
    icon: React.ReactNode;
    title: string;
    description: string;
    checked: boolean;
    onChange: (checked: boolean) => void;
}

function SettingToggle({
    icon,
    title,
    description,
    checked,
    onChange,
}: SettingToggleProps) {
    return (
        <div className="flex items-center justify-between gap-4 p-5">
            <div className="flex items-center gap-4">
                <div className="text-muted-foreground">
                    {icon}
                </div>

                <div>
                    <p className="font-medium">{title}</p>
                    <p className="mt-1 text-sm text-muted-foreground">
                        {description}
                    </p>
                </div>
            </div>

            <button
                type="button"
                role="switch"
                aria-checked={checked}
                aria-label={title}
                onClick={() => onChange(!checked)}
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                    checked ? "bg-primary" : "bg-muted"
                }`}
            >
                <span
                    className={`absolute top-1 h-4 w-4 rounded-full bg-white transition-transform ${
                        checked ? "translate-x-6" : "translate-x-1"
                    }`}
                />
            </button>
        </div>
    );
}