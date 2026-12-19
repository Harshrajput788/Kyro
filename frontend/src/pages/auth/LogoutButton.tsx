import { LogOut } from "lucide-react";

import { Button } from "@/components/ui/button";
import { useLogout } from "@/hooks/useLogout";
import { useAppSelector } from "@/store/hook";

export default function LogoutButton() {
    const { logout } = useLogout();

    const { isLoading, error } = useAppSelector(
        (state) => state.auth
    );

    const handleLogout = async () => {
        try {
            await logout();
        } catch {
            // Error is handled by Redux.
        }
    };

    return (
        <div>
            <Button
                variant="destructive"
                disabled={isLoading}
                onClick={handleLogout}
            >
                <LogOut className="mr-2 h-4 w-4" />

                {isLoading ? "Signing out..." : "Sign out"}
            </Button>

            {error && (
                <p role="alert" className="mt-2 text-sm text-red-500">
                    {error}
                </p>
            )}
        </div>
    );
}