export const forgotPasswordTemplate = (code) => {
    return `
        <div style="background:#18181b;padding:30px;
                    border-radius:12px;color:#ffffff;
                    font-family:Arial,sans-serif;">

            <h1 style="color:#a78bfa;">Kyro</h1>

            <h2>Reset Your Password</h2>

            <p>We received a request to reset your Kyro password.</p>

            <p>Use the following verification code:</p>

            <div style="background:#27272a;padding:20px;
                        text-align:center;border-radius:8px;
                        font-size:32px;font-weight:bold;
                        letter-spacing:8px;color:#a78bfa;">
                ${code}
            </div>

            <p>This code will expire in 5 minutes.</p>

            <p>Do not share this code with anyone.</p>

            <p>If you did not request a password reset,
               you can safely ignore this email.</p>

            <hr style="border:1px solid #3f3f46;">

            <p style="color:#a1a1aa;font-size:12px;">
                Kyro | Account Security
            </p>
        </div>
    `;
};
//# sourceMappingURL=forgotPassword.js.map