import { useEffect, useRef, type ReactNode } from "react";
import {useAppDispatch,useAppSelector} from "../store/hook";
import {fetchCurrentUser} from "../store/auth/auth.thunk";

interface AuthProviderProps {children: ReactNode;}

export default function AuthProvider({children}: AuthProviderProps) {

    const dispatch = useAppDispatch();

    const { isInitialized, error } = useAppSelector(
        (state) => state.auth
    );

    const hasInitialized = useRef(false);

    useEffect(() => {
        if (hasInitialized.current) return;

        hasInitialized.current = true;

        void dispatch(fetchCurrentUser());
    }, [dispatch]);

    if (!isInitialized && error) {
        return (
            <div className="flex min-h-screen flex-col items-center justify-center gap-4">
                <p>{error}</p>

                <button
                    onClick={() => dispatch(fetchCurrentUser())}
                    className="rounded-md bg-black px-4 py-2 text-white"
                >
                    Try Again
                </button>
            </div>
        );
    }

    if (!isInitialized) {
        return (
            <div className="flex min-h-screen items-center justify-center">
                <div className="h-8 w-8 animate-spin rounded-full border-4 border-gray-300 border-t-black" />
            </div>
        );
    }

    return <>{children}</>;
}