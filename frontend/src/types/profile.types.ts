export type Gender = "MALE" | "FEMALE" | "OTHER";

export interface Profile {
    bio: string | null;
    gender: Gender | null;
    avatarUrl: string | null;
    coverUrl: string | null;
}

export interface PublicProfile {
    id: number;
    name: string;
    username: string;
    createdAt: string;
    profile: Profile | null;
}

export interface PrivateProfile extends PublicProfile {
    email: string;
    isVerified: boolean;
}

export interface UpdateProfilePayload {
    bio?: string | null;
    gender?: Gender | null;
}