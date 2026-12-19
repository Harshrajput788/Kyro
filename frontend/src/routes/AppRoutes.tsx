import { Routes, Route } from "react-router-dom";

import ProtectedRoute from "./ProtectedRoute";
import GuestRoute from "./GuestRoute";
import VerifiedRoute from "./VerifiedRoute";
import UnverifiedRoute from "./UnverifiedRoute";
import LogoutButton from "@/pages/auth/LogoutButton";

import { LoginPage, RegisterPage, ForgotPasswordPage, ResetPasswordPage, VerifyEmailPage } from "@/pages/auth";
import MainLayout from "@/components/layout/MainLayout";
import HomePage from "@/pages/HomePage";
import MyProfilePage from "@/components/profile/MyProfilePage";
import PublicProfilePage from "@/components/profile/PublicProfilePage";

export default function AppRoutes() {
    return (
        <Routes>

            <Route element={<MainLayout />} >
                <Route path="/" element={<HomePage/>} />

                <Route path="/blog/:slug" element={<div>Blog Details</div>} />

                <Route path="/profile/:username" element={<PublicProfilePage/>} />

                <Route element={<ProtectedRoute />}>

                    <Route path="/profile/me" element={<MyProfilePage/>} />

                    <Route path="/settings" element={<div>Account Settings</div>} />

                </Route>

                <Route element={<VerifiedRoute />}>

                    <Route path="/dashboard" element={
                        <div className="p-10">
                            <h1>Dashboard</h1>
                            <LogoutButton />
                        </div>
                    } />

                    <Route path="/blog/create" element={<div>Create Blog</div>} />

                    <Route path="/blog/edit/:id" element={<div>Edit Blog</div>} />

                    <Route path="/messages" element={<div>Messages</div>} />

                    <Route path="/calls" element={<div>Video Calls</div>} />

                </Route>

            </Route>

            <Route element={<GuestRoute />}>

                <Route path="/login" element={<LoginPage />} />

                <Route path="/register" element={<RegisterPage />} />

                <Route path="/forgot-password" element={<ForgotPasswordPage />} />

                <Route path="/reset-password" element={<ResetPasswordPage />} />

            </Route>

            <Route element={<UnverifiedRoute />}>

                <Route path="/verify-email" element={<VerifyEmailPage />} />

            </Route>



            <Route path="*" element={<div>404 - Page not found</div>} />

        </Routes>
    );
}