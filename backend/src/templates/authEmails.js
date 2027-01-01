const escapeHtml = (value) =>
  String(value ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");

const layout = (title, body) => `
  <div style="font-family:Arial,sans-serif;max-width:520px;margin:auto;padding:20px;color:#222">
    <h2 style="margin-top:0">${title}</h2>
    ${body}
    <p style="color:#888;font-size:12px;margin-top:24px">This is an automated message from FoodExpress.</p>
  </div>`;

const formatExpiryText = (ttlSeconds) => {
  const minutes = Math.max(1, Math.round(Number(ttlSeconds || 600) / 60));
  return `${minutes} minute${minutes === 1 ? "" : "s"}`;
};

export const authTemplates = {
  REGISTRATION_OTP: ({ name, otp, ttlSeconds }) => {
    const expiry = formatExpiryText(ttlSeconds);
    return {
      subject: "Verify your FoodExpress email",
      html: layout(
        "Verify your email address",
        `<p>Hi ${escapeHtml(name || "there")},</p>
         <p>Use the verification code below to complete your FoodExpress registration:</p>
         <div style="margin:20px 0;padding:14px 20px;background:#fff7ed;border:1px solid #fed7aa;border-radius:8px;text-align:center">
           <span style="font-size:28px;font-weight:bold;letter-spacing:6px;color:#dc5318">${escapeHtml(otp)}</span>
         </div>
         <p>This code expires in <b>${escapeHtml(expiry)}</b>. If you did not request this, you can safely ignore this email.</p>`
      ),
    };
  },

  PASSWORD_RESET_OTP: ({ name, otp, ttlSeconds }) => {
    const expiry = formatExpiryText(ttlSeconds);
    return {
      subject: "Reset your FoodExpress password",
      html: layout(
        "Password reset code",
        `<p>Hi ${escapeHtml(name || "there")},</p>
         <p>Use the OTP below to reset your FoodExpress password:</p>
         <div style="margin:20px 0;padding:14px 20px;background:#fff7ed;border:1px solid #fed7aa;border-radius:8px;text-align:center">
           <span style="font-size:28px;font-weight:bold;letter-spacing:6px;color:#dc5318">${escapeHtml(otp)}</span>
         </div>
         <p>This code expires in <b>${escapeHtml(expiry)}</b>. If you did not request a password reset, please ignore this email.</p>`
      ),
    };
  },
};
