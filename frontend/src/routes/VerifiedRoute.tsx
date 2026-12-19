import {
    Navigate,
    Outlet,
    useLocation
} from "react-router-dom";

import { useAppSelector } from "@/store/hook";

export default function VerifiedRoute() {
    const location = useLocation();

    const { isAuthenticated, user } = useAppSelector(
        (state) => state.auth
    );

    if (!isAuthenticated || !user) {
        return (
            <Navigate
                to="/login"
                state={{ from: location }}
                replace
            />
        );
    }

    if (!user.isVerified) {
        return (
            <Navigate
                to="/verify-email"
                state={{ from: location }}
                replace
            />
        );
    }

    return <Outlet />;
}