import { useRef, useState } from "react";
import { Camera, ImagePlus, Loader2, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

import EditProfileForm from "@/components/profile/EditProfileForm";

import { useAppSelector } from "@/store/hook";
import { useMyProfile } from "@/hooks/queries/useProfile";
import { useProfileMutations } from "@/hooks/mutations/useProfileMutations";

import { compressImage } from "@/utils/compressImage";
import { getApiError } from "@/utils/getApiError";

type ImageType = "avatar" | "cover";

export default function MyProfilePage() {
    const user = useAppSelector((state) => state.auth.user);

    const { data, isPending, isError, error, refetch } =
        useMyProfile(user?.id ?? 0);

    const mutations = useProfileMutations(
        user?.id ?? 0,
        user?.username ?? ""
    );

    const avatarInput = useRef<HTMLInputElement>(null);
    const coverInput = useRef<HTMLInputElement>(null);

    const [busy, setBusy] = useState<ImageType | null>(null);
    const [notice, setNotice] = useState<{ text: string; failed: boolean } | null>(null);

    const runImageTask = async (
        type: ImageType,
        task: () => Promise<unknown>,
        success: string
    ) => {
        setNotice(null);
        setBusy(type);

        try {
            await task();
            setNotice({ text: success, failed: false });
        } catch (err) {
            setNotice({ text: getApiError(err), failed: true });
        } finally {
            setBusy(null);
        }
    };

    const handleFile = (
        event: React.ChangeEvent<HTMLInputElement>,
        type: ImageType
    ) => {
        const file = event.target.files?.[0];
        event.target.value = "";
        if (!file) return;

        void runImageTask(
            type,
            async () => {
                const compressed = await compressImage(file, type);
                const upload =
                    type === "avatar" ? mutations.uploadAvatar : mutations.uploadCover;
                await upload.mutateAsync(compressed);
            },
            type === "avatar" ? "Profile picture updated" : "Cover image updated"
        );
    };

    const handleDelete = (type: ImageType) => {
        const remove =
            type === "avatar" ? mutations.deleteAvatar : mutations.deleteCover;

        void runImageTask(
            type,
            () => remove.mutateAsync(),
            type === "avatar" ? "Profile picture removed" : "Cover image removed"
        );
    };

    if (isPending) {
        return (
            <div className="mx-auto max-w-4xl px-4 py-8">
                <Skeleton className="h-48 w-full rounded-2xl sm:h-64" />
                <Skeleton className="-mt-14 ml-6 size-28 rounded-full border-4 border-background" />
                <Skeleton className="mt-8 h-72 w-full rounded-2xl" />
            </div>
        );
    }

    if (isError) {
        return (
            <div className="py-20 text-center">
                <p role="alert" className="mb-4 text-destructive">
                    {getApiError(error)}
                </p>
                <Button onClick={() => refetch()}>Try again</Button>
            </div>
        );
    }

    if (!data) return null;

    const { avatarUrl, coverUrl } = data.profile ?? {};
    const username = user?.username ?? "";
    const disabled = busy !== null;
    const fileTypes = "image/jpeg,image/png,image/webp";

    return (
        <div className="mx-auto max-w-4xl px-4 py-8">
            <header>
                {/* Cover: edited directly where it appears */}
                <div className="relative h-48 overflow-hidden rounded-2xl bg-muted sm:h-64">
                    {coverUrl && (
                        <img src={coverUrl} alt="" className="size-full object-cover" />
                    )}

                    {busy === "cover" && (
                        <div className="absolute inset-0 grid place-items-center bg-background/70">
                            <Loader2 className="size-8 animate-spin" />
                        </div>
                    )}

                    <div className="absolute bottom-3 right-3 flex gap-2">
                        <Button
                            variant="secondary"
                            size="sm"
                            disabled={disabled}
                            onClick={() => coverInput.current?.click()}
                        >
                            <ImagePlus className="mr-2 size-4" />
                            {coverUrl ? "Change cover" : "Add cover"}
                        </Button>

                        {coverUrl && (
                            <Button
                                variant="secondary"
                                size="sm"
                                disabled={disabled}
                                aria-label="Remove cover"
                                onClick={() => handleDelete("cover")}
                            >
                                <Trash2 className="size-4" />
                            </Button>
                        )}
                    </div>
                </div>

                <div className="flex flex-wrap items-end gap-4 px-4 sm:px-6">
                    <div className="relative -mt-14 shrink-0">
                        <div className="grid size-28 place-items-center overflow-hidden rounded-full border-4 border-background bg-muted text-4xl font-semibold sm:size-32">
                            {busy === "avatar" ? (
                                <Loader2 className="size-7 animate-spin" />
                            ) : avatarUrl ? (
                                <img
                                    src={avatarUrl}
                                    alt="Your profile picture"
                                    className="size-full object-cover"
                                />
                            ) : (
                                username.charAt(0).toUpperCase()
                            )}
                        </div>

                        <Button
                            size="icon"
                            className="absolute bottom-0 right-0 rounded-full border-2 border-background"
                            disabled={disabled}
                            aria-label="Change profile picture"
                            onClick={() => avatarInput.current?.click()}
                        >
                            <Camera className="size-4" />
                        </Button>
                    </div>

                    <div className="min-w-0 flex-1 pb-2">
                        <h1 className="truncate text-2xl font-bold tracking-tight sm:text-3xl">
                            {username}
                        </h1>
                    </div>

                    {avatarUrl && (
                        <Button
                            variant="ghost"
                            size="sm"
                            className="mb-2 text-muted-foreground"
                            disabled={disabled}
                            onClick={() => handleDelete("avatar")}
                        >
                            Remove picture
                        </Button>
                    )}
                </div>

                <input
                    ref={avatarInput}
                    type="file"
                    accept={fileTypes}
                    className="hidden"
                    onChange={(event) => handleFile(event, "avatar")}
                />
                <input
                    ref={coverInput}
                    type="file"
                    accept={fileTypes}
                    className="hidden"
                    onChange={(event) => handleFile(event, "cover")}
                />

                <p
                    role={notice?.failed ? "alert" : "status"}
                    className={`mt-3 min-h-5 px-4 text-sm sm:px-6 ${
                        notice?.failed ? "text-destructive" : "text-muted-foreground"
                    }`}
                >
                    {busy ? "Saving image…" : notice?.text}
                </p>
            </header>

            <section className="mt-6 grid gap-6 border-t pt-8 md:grid-cols-[14rem_1fr] md:gap-10">
                <div>
                    <h2 className="text-lg font-semibold">Edit profile</h2>
                    <p className="mt-1 text-sm text-muted-foreground">
                        Update the details on your profile.
                    </p>
                </div>

                <div className="min-w-0">
                    <EditProfileForm
                        key={data.id}
                        user={data}
                        onSave={mutations.updateProfile.mutateAsync}
                    />
                </div>
            </section>
        </div>
    );
}