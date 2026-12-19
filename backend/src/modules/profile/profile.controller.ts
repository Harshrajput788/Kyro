import type { Context } from "hono";
import type { AuthEnv } from "../auth/auth.middleware.js";
import { prisma } from "../../config/db.js"
import { ApiError } from "../../utils/ApiError.js";
import { updateProfileSchema, usernameSchema } from "./profile.schema.js";
import { deleteFromCloudinary, uploadToCloudinary } from "../../utils/cloudinary.js";
import { cloudinary, CLOUDINARY_FOLDERS } from "../../config/cloudinary.js";
import { getCache, setCache } from "../../utils/cache.js";
import { invalidateProfileCache, PROFILE_CACHE_KEYS } from "./profile.cache.js";
import { validateRequest } from "../../utils/validateRequest.js";


export const getMyProfile = async (c: Context<AuthEnv>) => {
    const userId = Number(c.get("user").sub);

    const cacheKey = PROFILE_CACHE_KEYS.PRIVATE(userId);

    c.header("Cache-Control", "private, no-store");

    const cachedProfile = await getCache(cacheKey);

    if (cachedProfile) {
        c.header("X-Cache", "HIT");

        return c.json({
            success: true,
            message: "Profile fetched successfully",
            data: cachedProfile
        }, 200);
    }

    const user = await prisma.user.findUnique({
        where: {
            id: userId
        },
        select: {
            id: true,
            name: true,
            username: true,
            email: true,
            isVerified: true,
            createdAt: true,
            profile: true
        }
    })

    if (!user) {
        throw new ApiError(404, "User not found");
    }

    await setCache(cacheKey, user, 300);

    c.header("X-Cache", "MISS");

    return c.json({
        success: true,
        message: "Profile fetched successfully",
        data: user
    }, 200)
}

export const getPublicProfile = async (c: Context) => {
    const result = usernameSchema.safeParse({ username: c.req.param("username") })

    if (!result.success) {
        throw new ApiError(400, "Invalid username");
    }

    const { username } = result.data;

    const cacheKey = PROFILE_CACHE_KEYS.PUBLIC(username);

    const cachedProfile = await getCache(cacheKey);

    if (cachedProfile) {
        c.header("X-Cache", "HIT");

        return c.json({
            success: true,
            message: "Profile fetched successfully",
            data: cachedProfile
        }, 200);
    }

    const user = await prisma.user.findUnique({
        where: {
            username,
        },
        select: {
            id: true,
            name: true,
            username: true,
            createdAt: true,
            profile: {
                select: {
                    bio: true,
                    avatarUrl: true,
                    coverUrl: true,
                    gender: true
                }
            }
        }
    });

    if (!user) {
        throw new ApiError(404, "User not found");
    }

    await setCache(cacheKey, user, 300);

    c.header("X-Cache", "MISS");

    return c.json({
        success: true,
        message: "Profile fetched successfully",
        data: user
    }, 200)
}

export const updateProfile = async (
    c: Context<AuthEnv>
): Promise<Response> => {
    const userId = Number(c.get("user").sub);

    const data = await validateRequest(c, updateProfileSchema);

    const profile = await prisma.profile.upsert({
        where: { userId },
        update: data,
        create: {
            userId,
            ...data
        },
        select: {
            id: true,
            userId: true,
            bio: true,
            gender: true,
            avatarUrl: true,
            coverUrl: true,
            createdAt: true,
            updatedAt: true,
            user: {
                select: {
                    username: true
                }
            }
        }
    });

    await invalidateProfileCache(userId, profile.user.username);

    const { user, ...profileData } = profile;

    return c.json({
        success: true,
        message: "Profile updated successfully",
        data: profileData
    }, 200);
};

export const uploadAvatar = async (
    c: Context<AuthEnv>
): Promise<Response> => {
    const userId = Number(c.get("user").sub);
    const file = c.get("file");

    if (!file) {
        throw new ApiError(400, "Image is required");
    }

    const existingProfile = await prisma.profile.findUnique({
        where: { userId },
        select: {
            avatarPublicId: true,
        }
    });

    const uploadedImage = await uploadToCloudinary(
        file,
        CLOUDINARY_FOLDERS.AVATAR
    );

    const profile = await prisma.profile.upsert({
        where: { userId },
        update: {
            avatarUrl: uploadedImage.secure_url,
            avatarPublicId: uploadedImage.public_id
        },
        create: {
            userId,
            avatarUrl: uploadedImage.secure_url,
            avatarPublicId: uploadedImage.public_id
        },
        select: {
            avatarUrl: true,
            user: {
                select: {
                    username: true,
                }
            }
        }
    }).catch(async (error) => {
        try {
            await deleteFromCloudinary(uploadedImage.public_id);
            await invalidateProfileCache(
                userId,
                profile.user.username
            );
        } catch (cleanupError) {
            console.error("Image cleanup failed:", cleanupError);
        }

        throw error;
    });

    if (existingProfile?.avatarPublicId) {
        try {
            await deleteFromCloudinary(
                existingProfile.avatarPublicId
            );
        } catch (error) {
            console.error("Old avatar deletion failed:", error);
        }
    }
    
    await invalidateProfileCache(userId, profile.user.username);

    return c.json({
        success: true,
        message: "Profile picture saved successfully",
        data: {avatarUrl:profile.avatarUrl}
    }, 200);
};

export const uploadCover = async (
    c: Context<AuthEnv>
): Promise<Response> => {
    const userId = Number(c.get("user").sub);
    const file = c.get("file");

    if (!file) {
        throw new ApiError(400, "Cover image is required");
    }

    const existingProfile = await prisma.profile.findUnique({
        where: { userId },
        select: {
            coverPublic: true
        }
    });

    if (existingProfile?.coverPublic) {
        throw new ApiError(409, "Cover image already exists");
    }

    const uploadedImage = await uploadToCloudinary(
        file,
        CLOUDINARY_FOLDERS.COVER
    );

    try {
        const profile = await prisma.profile.upsert({
            where: { userId },
            update: {
                coverUrl: uploadedImage.secure_url,
                coverPublic: uploadedImage.public_id
            },
            create: {
                userId,
                coverUrl: uploadedImage.secure_url,
                coverPublic: uploadedImage.public_id
            },
            select: {
                coverUrl: true,
                user:{
                    select:{
                        username:true
                    }
                }
            }
        });

        await invalidateProfileCache(userId, profile.user.username);

        return c.json({
            success: true,
            message: "Cover image uploaded successfully",
            data: profile
        }, 200);

    } catch (error) {
        try {
            await cloudinary.uploader.destroy(
                uploadedImage.public_id
            );
        } catch (cleanupError) {
            console.error("Cover image cleanup failed:", cleanupError);
        }

        throw error;
    }
};

export const deleteAvatar = async (
    c: Context<AuthEnv>
): Promise<Response> => {
    const userId = Number(c.get("user").sub);

    const profile = await prisma.profile.findUnique({
        where: { userId },
        select: {
            avatarPublicId: true,
            user:{
                select:{
                    username:true
                }
            }
        }
    });

    if (!profile?.avatarPublicId) {
        throw new ApiError(404, "Profile picture not found");
    }

    await prisma.profile.update({
        where: { userId },
        data: {
            avatarUrl: null,
            avatarPublicId: null
        },
        select:{
            user:{
                select:{
                    username:true
                }
            }
        }
    });

    try {
        await deleteFromCloudinary(profile.avatarPublicId);
    } catch (error) {
        console.error("Avatar deletion failed:", error);
    }

    await invalidateProfileCache(userId, profile.user.username);

    return c.json({
        success: true,
        message: "Profile picture removed successfully"
    }, 200);
};

export const deleteCover = async (
    c: Context<AuthEnv>
): Promise<Response> => {
    const userId = Number(c.get("user").sub);

    const profile = await prisma.profile.findUnique({
        where: { userId },
        select: {
            coverPublic: true,
            user:{
                select:{
                    username:true
                }
            }
        }
    });

    if (!profile?.coverPublic) {
        throw new ApiError(404, "Cover image not found");
    }

    await prisma.profile.update({
        where: { userId },
        data: {
            coverUrl: null,
            coverPublic: null
        }
    });

    try {
        await deleteFromCloudinary(profile.coverPublic);
    } catch (error) {
        console.error("Cover deletion failed:", error);
    }

    await invalidateProfileCache(userId, profile.user.username);

    return c.json({
        success: true,
        message: "Cover image removed successfully"
    }, 200);
};