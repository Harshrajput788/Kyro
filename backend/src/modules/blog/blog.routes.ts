import { Hono } from "hono";
import { createBlog, deleteBlog, deleteBlogThumbnail, getBlog, publishBlog, unpublishBlog, updateBlog, uploadBlogThumbnail } from "./blog.controller.js";
import { authenticate,type AuthEnv } from "../auth/auth.middleware.js";
import { requiredVerified } from "../../middleware/verified.middleware.js";
import { rateLimiting } from "../../middleware/rateLimiting.middleware.js";
import { bodyLimit } from "hono/body-limit";
import { ApiError } from "../../utils/ApiError.js";
import { uploadImage } from "../../middleware/upload.middleware.js";
import { requireBlogOwnership } from "../../middleware/blogOwnership.middleware.js";

const blog = new Hono<AuthEnv>();

blog.get("/:slug",rateLimiting({prefix:"get-blog",maxRequest:60,windowsSec:60,type:"ip"}),getBlog);

blog.post("/",authenticate,requiredVerified,rateLimiting({prefix:"create-blog",maxRequest:10,windowsSec:60,type:"user"}),createBlog);

blog.post("/:id/thumbnail",authenticate,requiredVerified,rateLimiting({prefix:"upload-blog-thumbnail",maxRequest:5,windowsSec:60,type:"user"}),requireBlogOwnership,bodyLimit({maxSize:6*1024*1024,onError:() => {throw new ApiError(413, "Request body is too large")}}),uploadImage(5),uploadBlogThumbnail);

blog.patch("/:id",authenticate,requiredVerified,rateLimiting({prefix:"update-blog",maxRequest:20,windowsSec:60,type:"user"}),requireBlogOwnership,updateBlog);

blog.patch("/:id/publish",authenticate,requiredVerified,rateLimiting({prefix:"published-blog",maxRequest:10,windowsSec:60,type:"user"}),requireBlogOwnership,publishBlog);

blog.patch("/:id/unpublish",authenticate,requiredVerified,rateLimiting({prefix:"unpublished-blog",maxRequest:10,windowsSec:60,type:"user"}),unpublishBlog);

blog.delete("/:id",authenticate,requiredVerified,rateLimiting({prefix:"delete-blog",maxRequest:10,windowsSec:60,type:"user"}),requireBlogOwnership,deleteBlog)

blog.delete("/:id/thumbnail",authenticate,requiredVerified,rateLimiting({prefix:"delete-blog-thumbnail",maxRequest:5,windowsSec:60,type:"user"}),requireBlogOwnership,deleteBlogThumbnail)

export default blog;