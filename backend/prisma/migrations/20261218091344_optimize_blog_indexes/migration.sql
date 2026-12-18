-- DropIndex
DROP INDEX "Blog_authorId_idx";

-- CreateIndex
CREATE INDEX "Blog_authorId_isDeleted_updatedAt_idx" ON "Blog"("authorId", "isDeleted", "updatedAt");

-- CreateIndex
CREATE INDEX "Blog_status_visibility_isDeleted_views_publishedAt_idx" ON "Blog"("status", "visibility", "isDeleted", "views", "publishedAt");
