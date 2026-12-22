import { Hono } from "hono";
import { deleteAvatar, deleteCover, getMyProfile, getPublicProfile, updateProfile, uploadAvatar, uploadCover } from "./profile.controller.js";
import { authenticate } from "../auth/auth.middleware.js";
import { rateLimiting } from "../../middleware/rateLimiting.middleware.js";
import { uploadImage } from "../../middleware/upload.middleware.js";
import { bodyLimit } from "hono/body-limit";
import { ApiError } from "../../utils/ApiError.js";
const profile = new Hono();
profile.get("/me", authenticate, rateLimiting({ prefix: "my-profile", maxRequest: 60, windowsSec: 60, type: "user" }), getMyProfile);
profile.get("/:username", rateLimiting({ prefix: "public-profile", maxRequest: 60, windowsSec: 60, type: "ip" }), getPublicProfile);
profile.patch("/me", authenticate, rateLimiting({ prefix: "update-profile", maxRequest: 10, windowsSec: 60, type: "user" }), updateProfile);
profile.post("/avatar", authenticate, rateLimiting({ prefix: "upload-avater", maxRequest: 5, windowsSec: 60, type: "user" }), bodyLimit({ maxSize: 6 * 1024 * 1024, onError: () => { throw new ApiError(413, "Request body to large"); } }), uploadImage(5), uploadAvatar);
profile.post("/cover", authenticate, rateLimiting({ prefix: "upload-cover", maxRequest: 5, windowsSec: 60, type: "user" }), bodyLimit({ maxSize: 6 * 1024 * 1024 }), uploadImage(5), uploadCover);
profile.delete("/avatar", authenticate, rateLimiting({ prefix: "delete-avatar", maxRequest: 5, windowsSec: 60, type: "user" }), deleteAvatar);
profile.delete("/cover", authenticate, rateLimiting({ prefix: "delete-cover", maxRequest: 5, windowsSec: 60, type: "user" }), deleteCover);
export default profile;
//# sourceMappingURL=profile.routes.js.map