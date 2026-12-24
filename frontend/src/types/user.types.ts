export interface SearchUser {
    id: number;
    name: string;
    username: string;
    avatarUrl: string | null;
}

export interface UserSearchResponse {
    success: boolean;
    message: string;
    data: SearchUser[];
    pagination: {
        page: number;
        limit: number;
        total: number;
        totalPages: number;
        hasNextPage: boolean;
        hasPreviousPage: boolean;
    };
}