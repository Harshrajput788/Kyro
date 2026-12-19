import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import { env } from "./env";
import { emitSessionExpired } from "@/utils/authEvents";

interface RetryConfig extends InternalAxiosRequestConfig {
    _retry?: boolean;
}

export const api = axios.create({
    baseURL: env.API_URL,
    withCredentials: true,
    timeout: 15000,
    headers: {
        Accept: "application/json"
    }
})

const refreshApi = axios.create({
    baseURL: env.API_URL,
    withCredentials: true,
    timeout: 15000
})

let refreshPromise: Promise<void> | null = null;

const excludeRoutes = [
    "auth/login",
    "auth/register",
    "auth/refresh-token",
    "auth/logout",
    "auth/fogot-password",
    "auth/reset-password"
]

const refreshAccessToken = (): Promise<void> => {
    if (!refreshPromise) {
        refreshPromise = refreshApi.post("/auth/refresh-token").then(() => undefined).finally(() => {
            refreshPromise = null;
        })
    }

    return refreshPromise;
}

api.interceptors.response.use(
    (response) => response,

    async (error: AxiosError) => {
        console.log("Interceptor triggered:", error.config?.url);
        console.log("Status:", error.response?.status);

        const originalRequest = error.config as RetryConfig | undefined;

        if (!originalRequest) {
            return Promise.reject(error);
        }

        const url = (originalRequest.url ?? "").split("?")[0];

        const isExcluded = excludeRoutes.some(
            (route) => url?.endsWith(route)
        );

        console.log("Excluded:", isExcluded);
        console.log("Already retried:", originalRequest._retry);

        if (
            error.response?.status !== 401 ||
            originalRequest._retry ||
            isExcluded
        ) {
            return Promise.reject(error);
        }

        originalRequest._retry = true;

        try {
            console.log("Refreshing access token...");

            await refreshAccessToken();

            console.log("Refresh successful");
        } catch (refreshError) {
            if (
                axios.isAxiosError(refreshError) &&
                refreshError.response?.status === 401
            ) {
                emitSessionExpired();
            }
            return Promise.reject(refreshError);
        }

        return api(originalRequest);
    }
);