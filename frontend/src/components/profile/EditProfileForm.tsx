import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";

import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";

import {
    updateProfileSchema,
    type UpdateProfileFormData
} from "@/schemas/profile.schema";

import type {
    PrivateProfile,
    UpdateProfilePayload
} from "@/types/profile.types";

import { getApiError } from "@/utils/getApiError";

interface EditProfileFormProps {
    user: PrivateProfile;
    onSave: (payload: UpdateProfilePayload) => Promise<unknown>;
}

export default function EditProfileForm({
    user,
    onSave
}: EditProfileFormProps) {
    const [error, setError] = useState("");
    const [message, setMessage] = useState("");

    const {
        register,
        handleSubmit,
        reset,
        control,
        formState: { errors, isSubmitting, isDirty }
    } = useForm<UpdateProfileFormData>({
        resolver: zodResolver(updateProfileSchema),

        defaultValues: {
            bio: user.profile?.bio ?? "",
            gender: user.profile?.gender ?? ""
        }
    });

    const bio = useWatch({
        control,
        name: "bio",
        defaultValue: ""
    });

    const onSubmit = async (data: UpdateProfileFormData) => {
        setError("");
        setMessage("");

        try {
            await onSave({
                bio: data.bio || null,
                gender: data.gender || null
            });

            reset(data);
            setMessage("Profile updated successfully");
        } catch (error) {
            setError(getApiError(error));
        }
    };

    return (
        <form
            onSubmit={handleSubmit(onSubmit)}
            className="space-y-5"
        >
            <div className="space-y-2">
                <Label htmlFor="bio">Bio</Label>

                <Textarea
                    id="bio"
                    placeholder="Tell us about yourself..."
                    rows={5}
                    maxLength={500}
                    {...register("bio")}
                />

                <p className="text-right text-xs text-muted-foreground">
                    {bio.length}/500
                </p>

                {errors.bio && (
                    <p className="text-sm text-red-500">
                        {errors.bio.message}
                    </p>
                )}
            </div>

            <div className="space-y-2">
                <Label htmlFor="gender">Gender</Label>

                <select
                    id="gender"
                    className="w-full rounded-md border bg-background p-2"
                    {...register("gender")}
                >
                    <option value="">Not specified</option>
                    <option value="MALE">Male</option>
                    <option value="FEMALE">Female</option>
                    <option value="OTHER">Other</option>
                </select>
            </div>

            {error && (
                <p role="alert" className="text-sm text-red-500">
                    {error}
                </p>
            )}

            {message && (
                <p role="status" className="text-sm text-green-600">
                    {message}
                </p>
            )}

            <Button
                type="submit"
                disabled={isSubmitting || !isDirty}
            >
                {isSubmitting ? "Saving..." : "Save changes"}
            </Button>
        </form>
    );
}