import { resend } from "../config/resend.js";
import { env } from "../config/env.js";
import { ApiError } from "./ApiError.js";

interface SendEmailOptions {
    to: string;
    subject: string;
    html: string;
}

export const sendEmail = async ({
    to,
    subject,
    html
}: SendEmailOptions) => {

    const { data, error } = await resend.emails.send({
        from: `Kyro <${env.RESEND_FROM_EMAIL}>`,
        to,
        subject,
        html
    });

    if (error || !data) {
        console.error("Resend error:", error?.message);

        throw new ApiError(502, "Failed to send email");
    }

    return data;
};