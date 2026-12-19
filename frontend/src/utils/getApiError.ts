import axios from "axios";
import type { ApiErrorResponse } from "../types/api.types";

export const getApiError = (error:unknown):string =>{
    if (axios.isAxiosError<ApiErrorResponse>(error)) {
        return error.response?.data?.message
            ?? error.message;
    }

    if (error instanceof Error) {
        return error.message;
    }

    return "Something went wrong";
}

