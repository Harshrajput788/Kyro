import { useNavigate } from "react-router-dom";
import { useQueryClient } from "@tanstack/react-query";

import { useAppDispatch } from "@/store/hook";
import { logoutUser } from "@/store/auth/auth.thunk";

export function useLogout() {
    const dispatch = useAppDispatch();
    const navigate = useNavigate();
    const queryClient = useQueryClient();

    const logout = async () => {
        await dispatch(logoutUser()).unwrap();

        await queryClient.cancelQueries();
        queryClient.clear();

        localStorage.setItem(
            "kyro:logout",
            crypto.randomUUID()
        );

        navigate("/login", { replace: true });
    };

    return { logout };
}