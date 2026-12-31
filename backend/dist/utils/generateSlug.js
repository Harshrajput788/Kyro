import slugify from "slugify";
import { randomBytes } from "node:crypto";
import { prisma } from "../config/db.js";
export const generateSlug = async (title) => {
    const baseSlug = slugify(title, {
        lower: true,
        strict: true,
        trim: true
    });
    const exitsBlog = await prisma.blog.findUnique({
        where: {
            slug: baseSlug
        },
        select: {
            id: true
        }
    });
    if (!exitsBlog) {
        return baseSlug;
    }
    const suffix = randomBytes(4).toString("hex");
    return `${baseSlug}-${suffix}+${Date.now()}`;
};
//# sourceMappingURL=generateSlug.js.map