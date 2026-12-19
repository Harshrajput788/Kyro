import { useQuery } from "@tanstack/react-query";
import { profileService } from "@/services/profile.service";

export const profileKeys = {
    all: ["profiles"] as const,

    me: (userId: number) =>
        [...profileKeys.all, "me", userId] as const,

    public: (username: string) =>
        [...profileKeys.all, "public", username] as const
};

export function useMyProfile(userId: number) {
    return useQuery({
        queryKey: profileKeys.me(userId),
        queryFn: profileService.getMyProfile,
        enabled: userId > 0,
        staleTime: 5 * 60 * 1000
    });
}

export function usePublicProfile(username: string) {
    return useQuery({
        queryKey: profileKeys.public(username),

        queryFn: () =>
            profileService.getPublicProfile(username),

        enabled: Boolean(username),

        staleTime: 5 * 60 * 1000
    });
}