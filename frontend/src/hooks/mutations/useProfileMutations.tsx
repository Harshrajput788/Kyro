import {
    useMutation,
    useQueryClient
} from "@tanstack/react-query";

import { profileService } from "@/services/profile.service";
import { profileKeys } from "@/hooks/queries/useProfile";
import { blogKeys } from "@/hooks/queries/useBlogs";

export function useProfileMutations(
    userId: number,
    username: string
) {
    const queryClient = useQueryClient();

    const invalidateProfile = async () => {
        await Promise.all([
            queryClient.invalidateQueries({
                queryKey: profileKeys.me(userId)
            }),

            queryClient.invalidateQueries({
                queryKey: profileKeys.public(username)
            }),

            queryClient.invalidateQueries({
                queryKey: blogKeys.all
            })
        ]);
    };

    const updateProfile = useMutation({
        mutationFn: profileService.updateProfile,
        onSuccess: invalidateProfile
    });

    const uploadAvatar = useMutation({
        mutationFn: profileService.uploadAvatar,
        onSuccess: invalidateProfile
    });

    const uploadCover = useMutation({
        mutationFn: profileService.uploadCover,
        onSuccess: invalidateProfile
    });

    const deleteAvatar = useMutation({
        mutationFn: profileService.deleteAvatar,
        onSuccess: invalidateProfile
    });

    const deleteCover = useMutation({
        mutationFn: profileService.deleteCover,
        onSuccess: invalidateProfile
    });

    return {
        updateProfile,
        uploadAvatar,
        uploadCover,
        deleteAvatar,
        deleteCover
    };
}