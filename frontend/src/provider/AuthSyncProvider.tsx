import { useEffect, type ReactNode } from "react";
import { useQueryClient } from "@tanstack/react-query";

import { useAppDispatch } from "@/store/hook";
import { clearAuth } from "@/store/auth/auth.slice";

import {
    AUTH_SESSION_EXPIRED
} from "@/utils/authEvents";

interface AuthSyncProviderProps {
    children: ReactNode;
}

export default function AuthSyncProvider({
    children
}: AuthSyncProviderProps) {
    const dispatch = useAppDispatch();
    const queryClient = useQueryClient();

    useEffect(() => {
        const clearSession = () => {
            dispatch(clearAuth());

            void queryClient.cancelQueries();
            queryClient.clear();
        };

        const handleStorage = (event: StorageEvent) => {
            if (event.key === "kyro:logout") {
                clearSession();
            }
        };

        window.addEventListener(
            AUTH_SESSION_EXPIRED,
            clearSession
        );

        window.addEventListener(
            "storage",
            handleStorage
        );

        return () => {
            window.removeEventListener(
                AUTH_SESSION_EXPIRED,
                clearSession
            );

            window.removeEventListener(
                "storage",
                handleStorage
            );
        };
    }, [dispatch, queryClient]);

    return <>{children}</>;
}