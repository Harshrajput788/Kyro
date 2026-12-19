import {
    createSlice,
    isAnyOf,
    type PayloadAction
} from "@reduxjs/toolkit";

import type { AuthState, User } from "../../types/auth.types";

import {
    loginUser,
    registerUser,
    fetchCurrentUser,
    logoutUser
} from "./auth.thunk";

const initialState: AuthState = {
    user: null,
    isAuthenticated: false,
    isLoading: false,
    isInitialized: false,
    error: null
};

const authSlice = createSlice({
    name: "auth",

    initialState,

    reducers: {
        setUser: (state, action: PayloadAction<User>) => {
            state.user = action.payload;
            state.isAuthenticated = true;
            state.isInitialized = true;
            state.isLoading = false;
            state.error = null;
        },

        clearAuth: () => ({
            ...initialState,
            isInitialized: true
        }),

        clearError: (state) => {
            state.error = null;
        }
    },

    extraReducers: (builder) => {
        builder
            .addCase(fetchCurrentUser.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })

            .addCase(fetchCurrentUser.fulfilled, (state, action) => {
                state.user = action.payload;
                state.isAuthenticated = action.payload !== null;
                state.isLoading = false;
                state.isInitialized = true;
                state.error = null;
            })

            .addCase(fetchCurrentUser.rejected, (state, action) => {
                state.isLoading = false;
                state.isInitialized = false;

                state.error =
                    action.payload ??
                    action.error.message ??
                    "Unable to restore session";
            })

            .addCase(logoutUser.pending, (state) => {
                state.isLoading = true;
                state.error = null;
            })

            .addCase(logoutUser.fulfilled, () => ({
                ...initialState,
                isInitialized: true
            }))

            .addCase(logoutUser.rejected, (state, action) => {
                state.isLoading = false;
                state.error =
                    action.payload ??
                    action.error.message ??
                    "Logout failed";
            })
            .addMatcher(
                isAnyOf(
                    loginUser.pending,
                    registerUser.pending
                ),
                (state) => {
                    state.isLoading = true;
                    state.error = null;
                }
            )

            .addMatcher(
                isAnyOf(
                    loginUser.fulfilled,
                    registerUser.fulfilled
                ),
                (state, action) => {
                    state.user = action.payload;
                    state.isAuthenticated = true;
                    state.isLoading = false;
                    state.isInitialized = true;
                    state.error = null;
                }
            )

            .addMatcher(
                isAnyOf(
                    loginUser.rejected,
                    registerUser.rejected
                ),
                (state, action) => {
                    state.isLoading = false;
                    state.isInitialized = true;
                    state.error = typeof action.payload === "string" ? action.payload : "Authentication failed";
                }
            );
    }
});

export const {
    setUser,
    clearAuth,
    clearError
} = authSlice.actions;

export default authSlice.reducer;