import { createAsyncThunk } from "@reduxjs/toolkit";
import { authService } from "../../services/auth.service";
import { getApiError } from "../../utils/getApiError";
import axios from "axios";

import type { User, LoginCredentials, RegisterCredentials } from "../../types/auth.types";

export const loginUser = createAsyncThunk<User, LoginCredentials>("auth/login",
    async (credentials, { rejectWithValue }) => {
        try {
            await authService.login(credentials);
            return await authService.getMe();
        } catch (error) {
            return rejectWithValue(getApiError(error));
        }
    })

export const registerUser = createAsyncThunk<User, RegisterCredentials, { rejectValue: string }>("auth/register",
    async (credentials, { rejectWithValue }) => {
        try {
            await authService.register(credentials);

            return await authService.getMe();
        } catch (error) {
            return rejectWithValue(getApiError(error));

        }
    })

export const fetchCurrentUser = createAsyncThunk<
    User | null,
    void,
    { rejectValue: string }
>(
    "auth/getMe",
    async (_, { rejectWithValue }) => {
        try {
            return await authService.getMe();
        } catch (error) {
            if (
                axios.isAxiosError(error) &&
                error.response?.status === 401
            ) {
                return null;
            }

            return rejectWithValue(getApiError(error));
        }
    }
);

export const logoutUser = createAsyncThunk<void, void, { rejectValue: string }>("auth/logout",
    async (_, { rejectWithValue }) => {
        try {
            await authService.logout();
        } catch (error) {
            return rejectWithValue(getApiError(error));
        }
    }
);