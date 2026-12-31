import { Routes, Route } from "react-router-dom";

import ProtectedRoute from "./ProtectedRoute";
import GuestRoute from "./GuestRoute";
import VerifiedRoute from "./VerifiedRoute";
import UnverifiedRoute from "./UnverifiedRoute";

import { LoginPage, RegisterPage, ForgotPasswordPage, ResetPasswordPage, VerifyEmailPage } from "@/pages/auth";
import MainLayout from "@/components/layout/MainLayout";
import HomePage from "@/pages/HomePage";
import MyProfilePage from "@/pages/MyProfilePage";
import PublicProfilePage from "@/pages/PublicProfilePage";
import CreateBlogPage from "@/pages/CreateBlogPage";
import BlogDetailsPage from "@/pages/BlogDetailsPage";
import DashboardPage from "@/pages/DashboardPage";
import EditBlogPage from "@/pages/EditBlogPage";
import AboutPage from "@/pages/AboutPage";
import MessagesPage from "@/pages/MessagesPage";
import ContactPage from "@/pages/ContactPage";
import SettingsPage from "@/pages/SettingPage";
import AIChatPage from "@/pages/AIChatPage";
import CallHistoryPage from "@/pages/CallHistoryPage";
import AdminTaxonomyPage from "@/pages/AdminTaxonomyPage";
import AdminRoute from "./AdminRouter";

export default function AppRoutes() {
    return (
        <Routes>

            <Route element={<MainLayout />} >
                <Route path="/" element={<HomePage />} />

                <Route path="/about" element={<AboutPage />} />

                <Route element={<AdminRoute />}>
                    <Route
                        path="/admin/taxonomy"
                        element={<AdminTaxonomyPage />}
                    />
                </Route>

                <Route path="/contact" element={<ContactPage />} />

                <Route path="/blog/:slug" element={<BlogDetailsPage />} />

                <Route path="/profile/:username" element={<PublicProfilePage />} />

                <Route element={<ProtectedRoute />}>

                    <Route path="/profile/me" element={<MyProfilePage />} />

                    <Route path="/settings" element={<SettingsPage />} />

                </Route>

                <Route element={<VerifiedRoute />}>

                    <Route path="/dashboard" element={<DashboardPage />} />

                    <Route path="/blog/create" element={<CreateBlogPage />} />

                    <Route path="/blog/edit/:id" element={<EditBlogPage />} />

                    <Route path="/messages" element={<MessagesPage />} />

                    <Route path="/ai" element={<AIChatPage />} />

                    <Route path="/calls" element={<CallHistoryPage />} />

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