import { Navigate, Outlet, useLocation } from "react-router-dom";
import { useAppSelector } from "@/store/hook";

export default function AdminRoute() {
    const location = useLocation();

    const { isAuthenticated, user } = useAppSelector(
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

    if (user?.role !== "ADMIN") {
        return <Navigate to="/" replace />;
    }

    return <Outlet />;
}