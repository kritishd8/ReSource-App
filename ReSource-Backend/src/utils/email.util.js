import { Resend } from 'resend';

const resend = new Resend(process.env.RESEND_API_KEY);

/**
 * Send email using Resend API
 * @param {string} to - Recipient email address
 * @param {string} subject - Email subject
 * @param {string} html - Email HTML content
 * @param {string} from - Sender email (optional, defaults to RESEND_FROM_EMAIL)
 * @returns {Promise} - Resend API response
 */
export const sendEmail = async (to, subject, html, from = null) => {
    try {
        const fromEmail = from || process.env.RESEND_FROM_EMAIL;

        if (!fromEmail) {
            throw new Error("RESEND_FROM_EMAIL is not configured");
        }
        
        const response = await resend.emails.send({
            from: fromEmail,
            to: [to],
            subject: subject,
            html: html
        });

        console.log('Email sent successfully:', response);
        return response;
    } catch (error) {
        console.error('Error sending email via Resend:', error);
        throw error;
    }
};

/**
 * Send verification email
 * @param {string} email - Recipient email
 * @param {string} token - Verification token
 */
export const sendVerificationEmail = async (email, token) => {
    const verifyUrl = `${process.env.BACKEND_URL}/api/auth/verify-email?token=${token}`;
    
    const html = `
        <!DOCTYPE html>
        <html>
            <body style="
                margin:0;
                padding:0;
                background-color:#eef7f6;
                font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                color:#2f3e46;
            ">
                <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px;">
                <tr>
                    <td align="center">
                    <table width="100%" cellpadding="0" cellspacing="0" style="
                        max-width:560px;
                        background:#ffffff;
                        border-radius:12px;
                        padding:32px;
                    ">

                        <!-- Header -->
                        <tr>
                        <td style="padding-bottom:24px;">
                            <h2 style="
                            margin:0;
                            font-size:28px;
                            font-weight:600;
                            color:#006b61;
                            ">
                            Verify your email
                            </h2>
                        </td>
                        </tr>

                        <!-- Body -->
                        <tr>
                        <td style="
                            font-size:16px;
                            line-height:1.5;
                            padding-bottom:24px;
                        ">
                            <p style="margin:0 0 16px 0;">
                            Thanks for signing up for <strong>ReSource</strong>.
                            </p>
                            <p style="margin:0;">
                            Please confirm your email address to complete your registration and continue setting up your account.
                            </p>
                        </td>
                        </tr>

                        <!-- CTA -->
                        <tr>
                        <td align="center" style="padding-bottom:24px;">
                            <a href="${verifyUrl}" style="
                            display:inline-block;
                            padding:14px 32px;
                            background:#009688;
                            color:#ffffff;
                            text-decoration:none;
                            font-weight:600;
                            font-size:16px;
                            border-radius:12px;
                            width: 450px;
                            ">
                            Verify Email
                            </a>
                        </td>
                        </tr>

                        <!-- Helper text -->
                        <tr>
                        <td style="
                            font-size:14px;
                            color:#6b7a80;
                            line-height:1.5;
                            padding-bottom:16px;
                        ">
                            This link will expire in <strong>24 hours</strong>.
                            If you did not create a ReSource account, you can safely ignore this email.
                        </td>
                        </tr>

                        <!-- Divider -->
                        <tr>
                        <td style="padding:16px 0;">
                            <div style="
                            height:1px;
                            background:#dceeed;
                            width:100%;
                            "></div>
                        </td>
                        </tr>

                        <!-- Footer -->
                        <tr>
                        <td style="
                            font-size:14px;
                            color:#6b7a80;
                        ">
                            The ReSource Team
                        </td>
                        </tr>

                    </table>
                    </td>
                </tr>
                </table>
            </body>
        </html>
    `;

    return await sendEmail(email, "Verify your email for ReSource", html);
};

/**
 * Send password reset email
 * @param {string} email - Recipient email
 * @param {string} token - Reset token
 */
export const sendPasswordResetEmail = async (email, token) => {
    const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${token}`;
    
    const html = `
        <!DOCTYPE html>
        <html>
            <body style="
                margin:0;
                padding:0;
                background-color:#eef7f6;
                font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                color:#2f3e46;
            ">
                <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px;">
                    <tr>
                        <td align="center">
                            <table width="100%" cellpadding="0" cellspacing="0" style="
                                max-width:560px;
                                background:#ffffff;
                                border-radius:12px;
                                padding:32px;
                            ">

                                <tr>
                                    <td style="padding-bottom:24px;">
                                        <h2 style="
                                            margin:0;
                                            font-size:28px;
                                            font-weight:600;
                                            color:#006b61;
                                        ">
                                            Reset your password
                                        </h2>
                                    </td>
                                </tr>

                                <tr>
                                    <td style="font-size:16px; line-height:1.5; padding-bottom:24px;">
                                        <p style="margin:0 0 16px 0;">
                                            You requested a password reset for your <strong>ReSource</strong> account.
                                        </p>
                                        <p style="margin:0;">
                                            Click the link below to reset your password:
                                        </p>
                                    </td>
                                </tr>

                                <tr>
                                    <td align="center" style="padding-bottom:24px;">
                                        <a href="${resetUrl}" style="
                                            display:inline-block;
                                            padding:14px 32px;
                                            background:#009688;
                                            color:#ffffff;
                                            text-decoration:none;
                                            font-weight:600;
                                            font-size:16px;
                                            border-radius:12px;
                                        ">
                                            Reset Password
                                        </a>
                                    </td>
                                </tr>

                                <tr>
                                    <td style="font-size:14px; color:#6b7a80;">
                                        This link expires in <strong>1 hour</strong>.
                                        If you did not request this, ignore this email.
                                    </td>
                                </tr>

                            </table>
                        </td>
                    </tr>
                </table>
            </body>
        </html>
    `;

    return await sendEmail(email, "Reset your password", html);
};

/**
 * Send listing removal notification
 * @param {string} email - Recipient email
 * @param {string} userName - User's name
 */
export const sendListingRemovedEmail = async (email, userName) => {
    const html = `
        <!DOCTYPE html>
        <html>
            <body style="
                margin:0;
                padding:0;
                background-color:#eef7f6;
                font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                color:#2f3e46;
            ">
                <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px;">
                    <tr>
                        <td align="center">
                            <table width="100%" cellpadding="0" cellspacing="0" style="
                                max-width:560px;
                                background:#ffffff;
                                border-radius:12px;
                                padding:32px;
                            ">

                                <tr>
                                    <td style="padding-bottom:24px;">
                                        <h2 style="
                                            margin:0;
                                            font-size:28px;
                                            font-weight:600;
                                            color:#006b61;
                                        ">
                                            Listing Removed
                                        </h2>
                                    </td>
                                </tr>

                                <tr>
                                    <td style="font-size:16px; line-height:1.5; padding-bottom:24px;">
                                        <p style="margin:0 0 16px 0;">
                                            Hello <strong>${userName}</strong>,
                                        </p>
                                        <p style="margin:0;">
                                            One of your waste listings on <strong>ReSource</strong> has been removed by our moderation team.
                                            <br /><br />
                                            After review, the listing was found to be in violation of our platform guidelines.
                                            This action helps us maintain a safe, reliable, and trustworthy experience for all users.
                                            <br /><br />
                                            If you believe this action was taken in error or would like clarification, please feel free to contact our support team.
                                        </p>
                                    </td>
                                </tr>

                                <tr>
                                    <td style="font-size:14px; color:#6b7a80;">
                                        — The ReSource Team
                                    </td>
                                </tr>

                            </table>
                        </td>
                    </tr>
                </table>
            </body>
        </html>
    `;

    return await sendEmail(email, "Listing Removed – ReSource", html);
};

/**
 * Send account suspension email
 * @param {string} email - Recipient email
 * @param {string} userName - User's name
 * @param {string} suspensionReason - Reason for suspension
 */
export const sendSuspensionEmail = async (email, userName, suspensionReason) => {
    const html = `
        <!DOCTYPE html>
        <html>
            <body style="
                margin:0;
                padding:0;
                background-color:#eef7f6;
                font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                color:#2f3e46;
            ">
                <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px;">
                    <tr>
                        <td align="center">
                            <table width="100%" cellpadding="0" cellspacing="0" style="
                                max-width:560px;
                                background:#ffffff;
                                border-radius:12px;
                                padding:32px;
                            ">

                                <tr>
                                    <td style="padding-bottom:24px;">
                                        <h2 style="
                                            margin:0;
                                            font-size:28px;
                                            font-weight:600;
                                            color:#006b61;
                                        ">
                                            Account Suspended
                                        </h2>
                                    </td>
                                </tr>

                                <tr>
                                    <td style="font-size:16px; line-height:1.5; padding-bottom:24px;">
                                        <p style="margin:0 0 16px 0;">
                                            Hello <strong>${userName}</strong>,
                                        </p>
                                        <p style="margin:0;">
                                            Your account on <strong>ReSource</strong> has been suspended by our team for the following reason:
                                            <br />
                                            ${suspensionReason}
                                            <br />
                                            Please contact support if you believe this is a mistake or to understand the next steps.
                                        </p>
                                    </td>
                                </tr>

                                <tr>
                                    <td style="font-size:14px; color:#6b7a80;">
                                        — The ReSource Team
                                    </td>
                                </tr>

                            </table>
                        </td>
                    </tr>
                </table>
            </body>
        </html>
    `;

    return await sendEmail(email, "Account Suspended - ReSource", html);
};

/**
 * Send suspension lifted email
 * @param {string} email - Recipient email
 * @param {string} userName - User's name
 */
export const sendSuspensionLiftedEmail = async (email, userName) => {
    const html = `
        <!DOCTYPE html>
        <html>
            <body style="
                margin:0;
                padding:0;
                background-color:#eef7f6;
                font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                color:#2f3e46;
            ">
                <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px;">
                    <tr>
                        <td align="center">
                            <table width="100%" cellpadding="0" cellspacing="0" style="
                                max-width:560px;
                                background:#ffffff;
                                border-radius:12px;
                                padding:32px;
                            ">

                                <tr>
                                    <td style="padding-bottom:24px;">
                                        <h2 style="
                                            margin:0;
                                            font-size:28px;
                                            font-weight:600;
                                            color:#006b61;
                                        ">
                                            Suspension Lifted
                                        </h2>
                                    </td>
                                </tr>

                                <tr>
                                    <td style="font-size:16px; line-height:1.5; padding-bottom:24px;">
                                        <p style="margin:0 0 16px 0;">
                                            Hello <strong>${userName}</strong>,
                                        </p>
                                        <p style="margin:0;">
                                            After a careful review of your account, we found that the previous suspension was unnecessary. 
                                            We sincerely apologize for any inconvenience caused. Your account on <strong>ReSource</strong> has now been reinstated and you can continue using our platform without restrictions.
                                            <br /><br />
                                            If you have any questions or concerns, please do not hesitate to contact our support team.
                                        </p>
                                    </td>
                                </tr>

                                <tr>
                                    <td style="font-size:14px; color:#6b7a80;">
                                        — The ReSource Team
                                    </td>
                                </tr>

                            </table>
                        </td>
                    </tr>
                </table>
            </body>
        </html>
    `;

    return await sendEmail(email, "Suspension Lifted - ReSource", html);
};

/**
 * Send moderator account creation email
 * @param {string} email - Recipient email
 * @param {string} name - Moderator's name
 * @param {string} resetToken - Password reset token
 */
export const sendModeratorInvitationEmail = async (email, name, resetToken) => {
    const resetUrl = `${process.env.FRONTEND_URL}/reset-password?token=${resetToken}`;
    
    const html = `
        <!DOCTYPE html>
        <html>
            <body style="
                margin:0;
                padding:0;
                background-color:#eef7f6;
                font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                color:#2f3e46;
            ">
                <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px;">
                    <tr>
                        <td align="center">
                            <table width="100%" cellpadding="0" cellspacing="0" style="
                                max-width:560px;
                                background:#ffffff;
                                border-radius:12px;
                                padding:32px;
                            ">

                                <tr>
                                    <td style="padding-bottom:24px;">
                                        <h2 style="
                                            margin:0;
                                            font-size:28px;
                                            font-weight:600;
                                            color:#006b61;
                                        ">
                                            Moderator Access Granted
                                        </h2>
                                    </td>
                                </tr>

                                <tr>
                                    <td style="font-size:16px; line-height:1.5; padding-bottom:24px;">
                                        <p>Hello <strong>${name}</strong>,</p>
                                        <p>
                                            An administrator has created a moderator account for you on <strong>ReSource</strong>.
                                            Please set your password using the link below.
                                        </p>
                                    </td>
                                </tr>

                                <tr>
                                    <td align="center" style="padding-bottom:24px;">
                                        <a href="${resetUrl}" style="
                                            display:inline-block;
                                            padding:14px 32px;
                                            background:#009688;
                                            color:#ffffff;
                                            text-decoration:none;
                                            font-weight:600;
                                            font-size:16px;
                                            border-radius:12px;
                                        ">
                                            Set Password
                                        </a>
                                    </td>
                                </tr>

                                <tr>
                                    <td style="font-size:14px; color:#6b7a80;">
                                        This link expires in 24 hours.
                                    </td>
                                </tr>

                            </table>
                        </td>
                    </tr>
                </table>
            </body>
        </html>
    `;

    return await sendEmail(email, "Moderator Account Created – ReSource", html);
};

/**
 * Send recycler approval email
 * @param {string} email - Recipient email
 * @param {string} userName - User's name
 */
export const sendRecyclerApprovalEmail = async (email, userName) => {
    const html = `
        <!DOCTYPE html>
        <html>
            <body style="
                margin:0;
                padding:0;
                background-color:#eef7f6;
                font-family: system-ui, -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
                color:#2f3e46;
            ">
                <table width="100%" cellpadding="0" cellspacing="0" style="padding:40px 16px;">
                    <tr>
                        <td align="center">
                            <table width="100%" cellpadding="0" cellspacing="0" style="
                                max-width:560px;
                                background:#ffffff;
                                border-radius:12px;
                                padding:32px;
                            ">

                                <tr>
                                    <td style="padding-bottom:24px;">
                                        <h2 style="
                                            margin:0;
                                            font-size:28px;
                                            font-weight:600;
                                            color:#006b61;
                                        ">
                                            Recycler Approved
                                        </h2>
                                    </td>
                                </tr>

                                <tr>
                                    <td style="font-size:16px; line-height:1.5; padding-bottom:24px;">
                                        <p style="margin:0 0 16px 0;">
                                            Hello <strong>${userName}</strong>,
                                        </p>
                                        <p style="margin:0;">
                                            Your recycler account on <strong>ReSource</strong> has been successfully approved.
                                            You can now start exploring waste listings of your liking on ReSource.
                                        </p>
                                    </td>
                                </tr>

                                <tr>
                                    <td style="font-size:14px; color:#6b7a80;">
                                        — The ReSource Team
                                    </td>
                                </tr>

                            </table>
                        </td>
                    </tr>
                </table>
            </body>
        </html>
    `;

    return await sendEmail(email, "Recycler Account Approved – ReSource", html);
};
