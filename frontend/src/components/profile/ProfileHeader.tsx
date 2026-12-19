import { CalendarDays } from "lucide-react";

import {
    Avatar,
    AvatarImage,
    AvatarFallback
} from "@/components/ui/avatar";

import type { PublicProfile } from "@/types/profile.types";

interface ProfileHeaderProps {
    user: PublicProfile;
}

export default function ProfileHeader({
    user
}: ProfileHeaderProps) {
    return (
        <section className="overflow-hidden rounded-xl border bg-card">

            <div className="h-40 bg-muted md:h-64">
                {user.profile?.coverUrl && (
                    <img
                        src={user.profile.coverUrl}
                        alt={`${user.name}'s cover`}
                        className="h-full w-full object-cover"
                    />
                )}
            </div>

            <div className="px-6 pb-6">

                <Avatar className="-mt-12 size-24 border-4 border-background md:-mt-16 md:size-32">
                    <AvatarImage
                        src={user.profile?.avatarUrl ?? undefined}
                        alt={user.name}
                    />

                    <AvatarFallback className="text-3xl">
                        {user.name.charAt(0).toUpperCase()}
                    </AvatarFallback>
                </Avatar>

                <div className="mt-4 space-y-2">

                    <h1 className="text-3xl font-bold">
                        {user.name}
                    </h1>

                    <p className="text-muted-foreground">
                        @{user.username}
                    </p>

                    <p className="whitespace-pre-wrap">
                        {user.profile?.bio || "No bio added yet."}
                    </p>

                    <div className="flex items-center gap-2 text-sm text-muted-foreground">
                        <CalendarDays className="size-4" />

                        Joined{" "}
                        {new Date(user.createdAt).toLocaleDateString(
                            "en-IN",
                            {
                                month: "long",
                                year: "numeric"
                            }
                        )}
                    </div>
                </div>
            </div>
        </section>
    );
}