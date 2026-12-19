import { Navigate, Outlet } from "react-router-dom";
import { useAppSelector } from "@/store/hook";

export default function GuestRoute() {
    const { isAuthenticated, user } = useAppSelector(
        (state) => state.auth
    );

    if (isAuthenticated) {
        return (
            <Navigate
                to={user?.isVerified ? "/" : "/verify-email"}
                replace
            />
        );
    }

    return <Outlet />;
}