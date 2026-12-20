import { useState } from "react";
import { useBlogMutations } from "@/hooks/mutations/useBlogMutations";

interface BlogPublishActionProps {
  blogId: number;
  status: "DRAFT" | "PUBLISHED";
}

export default function BlogPublishAction({
  blogId,
  status,
}: BlogPublishActionProps) {
  const { publishBlog, unpublishBlog } = useBlogMutations();
  const [error, setError] = useState("");

  const isPublished = status === "PUBLISHED";
  const isPending = publishBlog.isPending || unpublishBlog.isPending;

  const handleStatusChange = async () => {
    try {
      setError("");

      if (isPublished) {
        await unpublishBlog.mutateAsync(blogId);
      } else {
        await publishBlog.mutateAsync(blogId);
      }
    } catch {
      setError(
        `Failed to ${isPublished ? "unpublish" : "publish"} blog. Please try again.`
      );
    }
  };

  return (
    <div className="space-y-2">
      <button
        type="button"
        onClick={handleStatusChange}
        disabled={isPending}
        className={`rounded-lg px-5 py-2.5 text-sm font-medium transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${
          isPublished
            ? "border border-destructive text-destructive hover:bg-destructive/10"
            : "bg-primary text-primary-foreground hover:opacity-90"
        }`}
      >
        {isPending
          ? "Please wait..."
          : isPublished
            ? "Unpublish"
            : "Publish"}
      </button>

      {error && (
        <p className="text-sm text-destructive">{error}</p>
      )}
    </div>
  );
}