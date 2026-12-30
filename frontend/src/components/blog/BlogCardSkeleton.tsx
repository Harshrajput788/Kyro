import { Skeleton } from "@/components/ui/skeleton";

export default function BlogCardSkeleton() {
    return (
        <div aria-hidden="true">
            <Skeleton className="aspect-[4/3] w-full rounded-lg" />
            <Skeleton className="mt-4 h-4 w-20" />
            <Skeleton className="mt-2 h-6 w-full" />
            <Skeleton className="mt-3 h-4 w-full" />
            <Skeleton className="mt-2 h-4 w-3/4" />

            <div className="mt-5 flex items-center gap-2.5">
                <Skeleton className="size-9 rounded-full" />
                <div className="space-y-2">
                    <Skeleton className="h-4 w-24" />
                    <Skeleton className="h-3 w-16" />
                </div>
            </div>
        </div>
    );
}