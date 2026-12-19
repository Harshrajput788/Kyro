import {
    Navigate,
    Outlet,
    useLocation
} from "react-router-dom";

import { useAppSelector } from "@/store/hook";

export default function ProtectedRoute() {
    const location = useLocation();

    const { isAuthenticated } = useAppSelector(
        (state) => state.auth
    );

    if (!isAuthenticated) {
        return (
            <Navigate
                to="/login"
                state={{ from: location }}
                replace
            />
        );
    }

    return <Outlet />;
}