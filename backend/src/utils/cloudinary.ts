import type { UploadApiResponse } from "cloudinary";
import { cloudinary } from "../config/cloudinary.js";
import { ApiError } from "./ApiError.js";

export const uploadToCloudinary = async (file: File, folder: string): Promise<UploadApiResponse> => {
    const buffer = Buffer.from(await file.arrayBuffer());

    return new Promise((resolve, reject) => {
        const steam = cloudinary.uploader.upload_stream({
            assess_folder: folder,
            resource_type: "image",
            allowed_formats: ["jpg", "jpeg", "png", "webp"]
        }, (error, result) => {
            if (error || !result) {
                console.error("Cloudinary upload failed:", error);

                reject(new ApiError(502, "Image upload failed"));
                return;
            }

            resolve(result);
        });

        steam.on("error",() =>{
            reject(new ApiError(502,"Image upload failed"));
        });

        steam.end(buffer);
    })
}

export const deleteFromCloudinary = async (
    publicId: string
): Promise<void> => {
    const result = await cloudinary.uploader.destroy(
        publicId,
        {
            resource_type: "image",
            invalidate: true
        }
    );

    if (
        result.result !== "ok" &&
        result.result !== "not found"
    ) {
        throw new ApiError(502, "Image deletion failed");
    }
};