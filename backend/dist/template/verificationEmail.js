export const verificationEmailTemplate = (code) => {
    return `
        <div style="
            background-color: #f4f4f5;
            padding: 40px 20px;
            font-family: Arial, sans-serif;
        ">
            <div style="
                max-width: 480px;
                margin: 0 auto;
                background-color: #18181b;
                color: #ffffff;
                padding: 40px 30px;
                border-radius: 16px;
            ">
                <h1 style="
                    font-size: 32px;
                    text-align: center;
                    letter-spacing: 4px;
                ">
                    KYRO
                </h1>

                <h2 style="font-size: 22px;">
                    Verify your email address
                </h2>

                <p style="color: #a1a1aa; line-height: 1.6;">
                    Welcome to Kyro! Use the verification code
                    below to verify your email address and
                    complete your account setup.
                </p>

                <div style="
                    background-color: #27272a;
                    border: 1px solid #3f3f46;
                    border-radius: 12px;
                    padding: 24px;
                    margin: 30px 0;
                    text-align: center;
                    font-size: 36px;
                    font-weight: bold;
                    letter-spacing: 10px;
                    color: #a78bfa;
                ">
                    ${code}
                </div>

                <p style="color: #a1a1aa; font-size: 14px;">
                    This code will expire in <strong>5 minutes</strong>.
                    Do not share this code with anyone.
                </p>

                <p style="color: #a1a1aa; font-size: 14px;">
                    If you did not request this verification,
                    you can safely ignore this email.
                </p>

                <hr style="
                    border: none;
                    border-top: 1px solid #3f3f46;
                    margin: 30px 0;
                " />

                <p style="
                    text-align: center;
                    color: #71717a;
                    font-size: 12px;
                ">
                    &copy; ${new Date().getFullYear()} Kyro.
                    All rights reserved.
                    <br />
                    This is an automated email. Please do not reply.
                </p>
            </div>
        </div>
    `;
};
//# sourceMappingURL=verificationEmail.js.map