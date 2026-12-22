import { v2 as cloudinary } from "cloudinary";
import { env } from "./env.js";
cloudinary.config({
    cloud_name: env.CLOUDINARY_CLOUD_NAME,
    api_key: env.CLOUDINARY_API_KEY,
    api_secret: env.CLOUDINARY_API_SECRET,
    secure: true
});
export const CLOUDINARY_FOLDERS = {
    AVATAR: "kyro/profile/avatars",
    COVER: "kyro/profile/cover",
    BLOG_THUMBNAIL: "kyro/blog/thumbnail",
    BLOG_IMAGE: "kyro/blog/images",
    MESSAGE_IMAGE: "kyro/message/images",
    MESSAGE_VIDEO: "kyro/message/videos",
    MESSAGE_ATTACHMENT: "kyro/message/attachments"
};
export { cloudinary };
//# sourceMappingURL=cloudinary.js.map