import { useParams } from "react-router-dom";

import ProfileHeader from "@/components/profile/ProfileHeader";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";

import { usePublicProfile } from "@/hooks/queries/useProfile";
import { getApiError } from "@/utils/getApiError";

export default function PublicProfilePage() {
    const { username = "" } = useParams();

    const {
        data,
        isPending,
        isError,
        error,
        refetch
    } = usePublicProfile(username);

    return (
        <div className="mx-auto max-w-5xl px-4 py-8">

            {isPending ? (
                <Skeleton className="h-96 w-full rounded-xl" />
            ) : isError ? (
                <div className="py-20 text-center">
                    <p className="mb-4 text-red-500">
                        {getApiError(error)}
                    </p>

                    <Button onClick={() => refetch()}>
                        Try again
                    </Button>
                </div>
            ) : data ? (
                <ProfileHeader user={data} />
            ) : null}

        </div>
    );
}