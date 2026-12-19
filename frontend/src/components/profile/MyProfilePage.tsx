import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";

import ProfileHeader from "@/components/profile/ProfileHeader";
import EditProfileForm from "@/components/profile/EditProfileForm";

import { useAppSelector } from "@/store/hook";
import { useMyProfile } from "@/hooks/queries/useProfile";
import { useProfileMutations } from "@/hooks/mutations/useProfileMutations";

import { compressImage } from "@/utils/compressImage";
import { getApiError } from "@/utils/getApiError";

export default function MyProfilePage() {
    const user = useAppSelector((state) => state.auth.user);

    const {
        data,
        isPending,
        isError,
        error,
        refetch
    } = useMyProfile(user?.id ?? 0);

    const mutations = useProfileMutations(
        user?.id ?? 0,
        user?.username ?? ""
    );

    const [isProcessing, setIsProcessing] = useState(false);
    const [imageError, setImageError] = useState("");
    const [imageMessage, setImageMessage] = useState("");

    const isImageBusy =
        isProcessing ||
        mutations.uploadAvatar.isPending ||
        mutations.uploadCover.isPending ||
        mutations.deleteAvatar.isPending ||
        mutations.deleteCover.isPending;

    const handleUpload = async (
        file: File,
        type: "avatar" | "cover"
    ) => {
        setImageError("");
        setImageMessage("");
        setIsProcessing(true);

        try {
            const compressed = await compressImage(file, type);

            if (type === "avatar") {
                await mutations.uploadAvatar.mutateAsync(compressed);
            } else {
                await mutations.uploadCover.mutateAsync(compressed)
            }

            setImageMessage("Image updated successfully");
        } catch (error) {
            setImageError(getApiError(error));
        } finally {
            setIsProcessing(false);
        }
    };

    const handleDelete = async (
        type: "avatar" | "cover"
    ) => {
        setImageError("");
        setImageMessage("");

        try {
            if (type === "avatar") {
                await mutations.deleteAvatar.mutateAsync();
            } else {
                await mutations.deleteCover.mutateAsync();
            }

            setImageMessage("Image removed successfully");
        } catch (error) {
            setImageError(getApiError(error));
        }
    };

    if (isPending) {
        return (
            <div className="mx-auto max-w-5xl p-4">
                <Skeleton className="h-96 w-full" />
            </div>
        );
    }

    if (isError) {
        return (
            <div className="py-20 text-center">
                <p className="mb-4 text-red-500">
                    {getApiError(error)}
                </p>

                <Button onClick={() => refetch()}>
                    Try again
                </Button>
            </div>
        );
    }

    if (!data) return null;

    return (
        <div className="mx-auto max-w-5xl space-y-6 px-4 py-8">

            <ProfileHeader user={data} />

            <section className="space-y-5 rounded-xl border p-6">

                <h2 className="text-xl font-semibold">
                    Profile images
                </h2>

                <div className="space-y-2">
                    <Label htmlFor="avatar">
                        Profile picture
                    </Label>

                    <Input
                        id="avatar"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={isImageBusy}
                        onChange={(event) => {
                            const file = event.target.files?.[0];

                            if (file) {
                                void handleUpload(file, "avatar");
                            }

                            event.target.value = "";
                        }}
                    />

                    {data.profile?.avatarUrl && (
                        <Button
                            variant="outline"
                            disabled={isImageBusy}
                            onClick={() => handleDelete("avatar")}
                        >
                            Remove avatar
                        </Button>
                    )}
                </div>

                <div className="space-y-2">
                    <Label htmlFor="cover">
                        Cover image
                    </Label>

                    <Input
                        id="cover"
                        type="file"
                        accept="image/jpeg,image/png,image/webp"
                        disabled={isImageBusy}
                        onChange={(event) => {
                            const file = event.target.files?.[0];

                            if (file) {
                                void handleUpload(file, "cover");
                            }

                            event.target.value = "";
                        }}
                    />

                    {data.profile?.coverUrl && (
                        <Button
                            variant="outline"
                            disabled={isImageBusy}
                            onClick={() => handleDelete("cover")}
                        >
                            Remove cover
                        </Button>
                    )}
                </div>

                {isImageBusy && (
                    <p className="text-sm text-muted-foreground">
                        Processing image...
                    </p>
                )}

                {imageError && (
                    <p role="alert" className="text-sm text-red-500">
                        {imageError}
                    </p>
                )}

                {imageMessage && (
                    <p role="status" className="text-sm text-green-600">
                        {imageMessage}
                    </p>
                )}

            </section>

            <section className="space-y-5 rounded-xl border p-6">
                <h2 className="text-xl font-semibold">
                    Edit profile
                </h2>

                <EditProfileForm
                    key={data.id}
                    user={data}
                    onSave={mutations.updateProfile.mutateAsync}
                />
            </section>

        </div>
    );
}