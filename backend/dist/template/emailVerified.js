export const emailVerifiedTemplate = (name) => {
    const safeName = name.replace(/[&<>"']/g, char => ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        '"': "&quot;",
        "'": "&#39;"
    }[char] ?? char));
    return `
        <div style="background:#18181b;padding:30px;border-radius:12px;
                    color:#ffffff;font-family:Arial,sans-serif;">

            <h1 style="color:#a78bfa;">Kyro</h1>

            <h2>Email Verified Successfully!</h2>

            <p>Hello ${safeName},</p>

            <p>Your email address has been successfully verified.</p>

            <p>You can now explore Kyro, publish blogs, connect
               with other users and enjoy our platform.</p>

            <p>Thank you for joining Kyro.</p>

            <hr style="border:1px solid #3f3f46;">

            <p style="color:#a1a1aa;font-size:12px;">
                This is an automated email. Please do not reply.
            </p>
        </div>
    `;
};
//# sourceMappingURL=emailVerified.js.map