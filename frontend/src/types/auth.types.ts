export interface User {
    id: number;
    name: string;
    email: string;
    username: string;
    role: "USER" | "ADMIN";
    isVerified: boolean;
    createdAt: string;
}

export interface LoginCredentials {
    email: string;
    password: string;
}

export interface RegisterCredentials {
    name: string;
    username: string;
    email: string;
    password: string;
}

export interface AuthState {
    user: User | null;
    isAuthenticated: boolean;
    isLoading: boolean;
    isInitialized: boolean;
    error: string | null;
}