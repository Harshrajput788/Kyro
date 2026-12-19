import { api } from "@/config/axios";

import type {
    PublicProfile,
    PrivateProfile,
    UpdateProfilePayload
} from "@/types/profile.types";

import type { ApiResponse } from "@/types/api.types";

export const profileService = {
    getMyProfile: async () => {
        const { data } = await api.get<ApiResponse<PrivateProfile>>(
            "/profile/me"
        );

        if (!data.data) {
            throw new Error("Profile data unavailable");
        }

        return data.data;
    },

    getPublicProfile: async (username: string) => {
        const { data } = await api.get<ApiResponse<PublicProfile>>(
            `/profile/${encodeURIComponent(username)}`
        );

        if (!data.data) {
            throw new Error("Profile data unavailable");
        }

        return data.data;
    },

    updateProfile: async (payload: UpdateProfilePayload) => {
        const { data } = await api.patch<ApiResponse>(
            "/profile/me",
            payload
        );

        return data;
    },

    uploadAvatar: async (file: File) => {
        const formData = new FormData();

        formData.append("image", file);

        const { data } = await api.post<ApiResponse>(
            "/profile/avatar",
            formData
        );

        return data;
    },

    uploadCover: async (file: File) => {
        const formData = new FormData();

        formData.append("image", file);

        const { data } = await api.post<ApiResponse>(
            "/profile/cover",
            formData
        );

        return data;
    },

    deleteAvatar: async () => {
        const { data } = await api.delete<ApiResponse>(
            "/profile/avatar"
        );

        return data;
    },

    deleteCover: async () => {
        const { data } = await api.delete<ApiResponse>(
            "/profile/cover"
        );

        return data;
    }
};