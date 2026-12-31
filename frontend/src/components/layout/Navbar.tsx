import { Link, NavLink, useNavigate } from "react-router-dom";
import {
    Menu,
    PenLine,
    User,
    Settings,
    LayoutDashboard,
    LogOut,
    Bot,
    MailCheck,
    Tag,
} from "lucide-react";

import { Button } from "@/components/ui/button";

import { useMyProfile } from "@/hooks/queries/useProfile";

import {
    Avatar,
    AvatarFallback,
    AvatarImage
} from "@/components/ui/avatar";

import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuGroup,
    DropdownMenuItem,
    DropdownMenuLabel,
    DropdownMenuSeparator,
    DropdownMenuTrigger
} from "@/components/ui/dropdown-menu";

import {
    Sheet,
    SheetContent,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
    SheetClose
} from "@/components/ui/sheet";

import { useAppSelector } from "@/store/hook";
import { useLogout } from "@/hooks/useLogout";

export default function Navbar() {
    const { user, isAuthenticated, isLoading, error } =
        useAppSelector((state) => state.auth);

    const { data: profileData } = useMyProfile(user?.id ?? 0);

    const avatarUrl = profileData?.profile?.avatarUrl;

    const { logout } = useLogout();

    const navigate = useNavigate();

    const initials = user?.name
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => word.charAt(0))
        .join("")
        .toUpperCase() || "U";

    const handleLogout = async () => {
        try {
            await logout();
        } catch {
            // Error handled by Redux.
        }
    };

    const navigation = [
        { label: "Home", path: "/" },
        { label: "About", path: "/about" },
        { label: "Contact", path: "/contact" },
        ...(user?.isVerified
            ? [
                { label: "Messages", path: "/messages" },
                { label: "Calls", path: "/calls" }
            ]
            : [])
    ];

    const accountLinks = [
        {
            label: "My profile",
            path: "/profile/me",
            icon: User
        },
        ...(user?.isVerified
            ? [{
                label: "Dashboard",
                path: "/dashboard",
                icon: LayoutDashboard
            }]
            : [{
                label: "Verify email",
                path: "/verify-email",
                icon: MailCheck
            }]),
        ...(user?.role === "ADMIN"
            ? [{
                label: "Admin Taxonomy",
                path: "/admin/taxonomy",
                icon: Tag
            }]
            : []),
        {
            label: "Settings",
            path: "/settings",
            icon: Settings
        }
    ];

    return (
        <header className="sticky top-0 z-50 border-b bg-background/95 backdrop-blur">

            <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 md:px-6">

                {/* Brand */}
                <Link
                    to="/"
                    className="text-2xl font-bold tracking-tight"
                >
                    Kyro<span className="text-violet-500">.</span>
                </Link>

                {/* Desktop navigation */}
                <nav className="hidden items-center gap-6 md:flex">
                    {navigation.map((item) => (
                        <NavLink
                            key={item.path}
                            to={item.path}
                            end={item.path === "/"}
                            className={({ isActive }) =>
                                `text-sm font-medium transition-colors ${isActive
                                    ? "text-foreground"
                                    : "text-muted-foreground hover:text-foreground"
                                }`
                            }
                        >
                            {item.label}
                        </NavLink>
                    ))}
                </nav>

                <div className="hidden items-center gap-4 md:flex">

                    {isAuthenticated && user ? (
                        <>
                            {user.isVerified && (
                                <>
                                    <Link to={"/ai"} >
                                        <Button nativeButton={false} render={<span />} name="gap-2">
                                            <Bot className="size-4" />
                                            Kryo AI
                                        </Button>
                                    </Link>
                                    <Link to="/blog/create">
                                        <Button
                                            nativeButton={false}
                                            render={<span />}
                                            className="gap-2"
                                        >
                                            <PenLine className="size-4" />
                                            Write
                                        </Button>
                                    </Link>

                                </>
                            )}

                            <DropdownMenu>
                                <DropdownMenuTrigger
                                    className="cursor-pointer rounded-full outline-none focus-visible:ring-2 focus-visible:ring-ring"
                                    aria-label="Account menu"
                                >
                                    <Avatar>
                                        <AvatarImage
                                            src={avatarUrl ?? undefined}
                                            alt={user.name}
                                        />

                                        <AvatarFallback>
                                            {initials}
                                        </AvatarFallback>
                                    </Avatar>
                                </DropdownMenuTrigger>

                                <DropdownMenuContent
                                    align="end"
                                    className="w-56"
                                >
                                    <DropdownMenuGroup>
                                        <DropdownMenuLabel>
                                            <div className="flex flex-col">
                                                <span className="font-semibold">
                                                    {user.name}
                                                </span>

                                                <span className="text-xs text-muted-foreground">
                                                    @{user.username}
                                                </span>
                                            </div>
                                        </DropdownMenuLabel>
                                    </DropdownMenuGroup>

                                    <DropdownMenuSeparator />

                                    <DropdownMenuGroup>
                                        {accountLinks.map((item) => (
                                            <DropdownMenuItem
                                                key={item.path}
                                                onClick={() => navigate(item.path)}
                                                className="cursor-pointer"
                                            >
                                                <item.icon className="size-4" />
                                                {item.label}
                                            </DropdownMenuItem>
                                        ))}
                                    </DropdownMenuGroup>

                                    <DropdownMenuSeparator />

                                    <DropdownMenuItem
                                        onClick={handleLogout}
                                        disabled={isLoading}
                                        className="cursor-pointer text-red-500"
                                    >
                                        <LogOut className="size-4" />
                                        {isLoading ? "Signing out..." : "Sign out"}
                                    </DropdownMenuItem>
                                </DropdownMenuContent>
                            </DropdownMenu>
                        </>
                    ) : (
                        <>
                            <Link
                                to="/login"
                                className="text-sm font-medium hover:underline"
                            >
                                Sign in
                            </Link>

                            <Button
                                nativeButton={false}
                                render={<Link to="/register" />}
                            >
                                Get started
                            </Button>
                        </>
                    )}
                </div>

                {/* Mobile navigation */}
                <div className="md:hidden">
                    <Sheet>
                        <SheetTrigger
                            render={
                                <Button
                                    variant="ghost"
                                    size="icon"
                                    aria-label="Open navigation"
                                />
                            }
                        >
                            <Menu className="size-6" />
                        </SheetTrigger>

                        <SheetContent side="right">
                            <SheetHeader>
                                <SheetTitle>Kyro</SheetTitle>
                            </SheetHeader>

                            <nav className="flex flex-col gap-5 px-5 py-4">

                                {navigation.map((item) => (
                                    <SheetClose
                                        key={item.path}
                                        render={<Link to={item.path} />}
                                        nativeButton={false}
                                        className="text-sm font-medium"
                                    >
                                        {item.label}
                                    </SheetClose>
                                ))}

                                {isAuthenticated && user ? (
                                    <>
                                        <div className="border-t pt-4">
                                            <div className="flex items-center gap-3">
                                                <Avatar>
                                                    <AvatarImage
                                                        src={avatarUrl ?? undefined}
                                                        alt={user.name}
                                                    />

                                                    <AvatarFallback>
                                                        {initials}
                                                    </AvatarFallback>
                                                </Avatar>

                                                <div>
                                                    <p className="font-medium">
                                                        {user.name}
                                                    </p>

                                                    <p className="text-xs text-muted-foreground">
                                                        @{user.username}
                                                    </p>
                                                </div>
                                            </div>
                                        </div>

                                        {user.isVerified && (
                                            <>
                                                <SheetClose render={<Link to={"/ai"}/>} nativeButton={false}
                                                className={"flex items-center gap-2"}
                                                >
                                                    <Bot className="size-4" />
                                                    Kryo AI
                                                </SheetClose>
                                                <SheetClose
                                                    render={<Link to="/blog/create" />}
                                                    nativeButton={false}
                                                    className="flex items-center gap-2"
                                                >
                                                    <PenLine className="size-4" />
                                                    Write a blog
                                                </SheetClose>
                                            </>
                                        )}

                                        {accountLinks.map((item) => (
                                            <SheetClose
                                                key={item.path}
                                                render={<Link to={item.path} />}
                                                nativeButton={false}
                                                className="flex items-center gap-2"
                                            >
                                                <item.icon className="size-4" />
                                                {item.label}
                                            </SheetClose>
                                        ))}

                                        <Button
                                            variant="destructive"
                                            disabled={isLoading}
                                            onClick={handleLogout}
                                        >
                                            <LogOut className="size-4" />
                                            Sign out
                                        </Button>
                                    </>
                                ) : (
                                    <>
                                        <SheetClose
                                            render={<Link to="/login" />}
                                            nativeButton={false}
                                        >
                                            Sign in
                                        </SheetClose>

                                        <SheetClose
                                            render={<Link to="/register" />}
                                            nativeButton={false}
                                        >
                                            Get started
                                        </SheetClose>
                                    </>
                                )}
                            </nav>
                        </SheetContent>
                    </Sheet>
                </div>
            </div>

            {isAuthenticated && error && (
                <p
                    role="alert"
                    className="px-4 pb-2 text-center text-sm text-red-500"
                >
                    {error}
                </p>
            )}
        </header>
    );
}