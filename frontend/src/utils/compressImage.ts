import imageCompression from "browser-image-compression";

export async function compressImage(
    file: File,
    type: "avatar" | "cover"
): Promise<File> {
    const allowedTypes = [
        "image/jpeg",
        "image/png",
        "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {
        throw new Error("Only JPEG, PNG and WebP are allowed");
    }

    if (file.size === 0) {
        throw new Error("Image is empty");
    }

    if (file.size > 10 * 1024 * 1024) {
        throw new Error("Image must not exceed 10 MB");
    }

    const compressed = await imageCompression(file, {
        maxSizeMB: type === "avatar" ? 0.2 : 0.5,
        maxWidthOrHeight: type === "avatar" ? 800 : 1600,
        useWebWorker: true,
        initialQuality: 0.8,
        fileType: "image/webp"
    });

    if (compressed.size > 5 * 1024 * 1024) {
        throw new Error("Compressed image exceeds upload limit");
    }

    return new File(
        [compressed],
        `${type}.webp`,
        { type: compressed.type }
    );
}