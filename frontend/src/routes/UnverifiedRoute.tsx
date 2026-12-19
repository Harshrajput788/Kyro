import { Navigate, Outlet } from "react-router-dom";
import { useAppSelector } from "@/store/hook";

export default function UnverifiedRoute() {
    const { isAuthenticated, user } = useAppSelector(
        (state) => state.auth
    );

    if (!isAuthenticated || !user) {
        return <Navigate to="/login" replace />;
    }

    if (user.isVerified) {
        return <Navigate to="/" replace />;
    }

    return <Outlet />;
}