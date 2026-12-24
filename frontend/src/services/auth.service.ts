import { api } from "../config/axios";
import type { ApiResponse } from "../types/api.types";
import type { User, LoginCredentials, RegisterCredentials } from "../types/auth.types";

export const authService = {
    login: async (credentials: LoginCredentials) => {
        const { data } = await api.post<ApiResponse>("/auth/login", credentials);

        return data;
    },
    register: async (credentials: RegisterCredentials) => {
        const { data } = await api.post<ApiResponse>("/auth/register", credentials);

        return data;
    },
    getMe: async (): Promise<User> => {
        const response = await api.get("/auth/me");

        console.log()

        if (response.status !== 200) {
            throw new Error("User data unavailable");
        }

        return response.data.user;
    },
    logout: async () => {
        const { data } = await api.post("/auth/logout");

        return data;
    },
    sendVerificationCode: async () => {
        const { data } = await api.post<ApiResponse>(
            "/auth/send-verifiction-code"
        );

        return data;
    },

    verifyEmail: async (code: string) => {
        const { data } = await api.post<ApiResponse>(
            "/auth/verify-email",
            { code }
        );

        return data;
    },

    forgotPassword: async (email: string) => {
        const { data } = await api.post<ApiResponse>(
            "/auth/forgot-password",
            { email }
        );

        return data;
    },

    resetPassword: async (payload: {
        email: string;
        code: string;
        password: string;
        confirmPassword: string;
    }) => {
        const { data } = await api.post<ApiResponse>(
            "/auth/reset-password",
            payload
        );

        return data;
    },
}