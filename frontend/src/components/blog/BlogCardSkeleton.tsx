import { Skeleton } from "@/components/ui/skeleton";

export default function BlogCardSkeleton() {
    return (
        <div className="overflow-hidden rounded-xl border">
            <Skeleton className="aspect-video w-full rounded-none" />

            <div className="space-y-4 p-5">
                <Skeleton className="h-5 w-20" />
                <Skeleton className="h-6 w-full" />
                <Skeleton className="h-4 w-full" />
                <Skeleton className="h-4 w-3/4" />

                <div className="flex items-center gap-3">
                    <Skeleton className="size-9 rounded-full" />

                    <div className="space-y-2">
                        <Skeleton className="h-4 w-24" />
                        <Skeleton className="h-3 w-16" />
                    </div>
                </div>
            </div>
        </div>
    );
}