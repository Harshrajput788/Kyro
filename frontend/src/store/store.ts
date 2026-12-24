import { configureStore } from "@reduxjs/toolkit";
import authReducer from "./auth/auth.slice";
import callReducter from "./call/call.slice"

export const store = configureStore({
    reducer: {
        auth: authReducer,
        call:callReducter
    }
});

export type RootState = ReturnType<typeof store.getState>;

export type AppDispatch = typeof store.dispatch;