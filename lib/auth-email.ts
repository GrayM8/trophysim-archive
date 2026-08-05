import { Resend } from "resend";
import { site } from "@/lib/site";
import { renderEmail } from "@/lib/email";

type OTPType =
  | "sign-in"
  | "email-verification"
  | "forget-password"
  | "change-email";

const SUBJECTS: Record<OTPType, (otp: string) => string> = {
  "email-verification": (otp) => `${otp} is your TrophySim verification code`,
  "forget-password": (otp) => `${otp} is your TrophySim password reset code`,
  "sign-in": (otp) => `${otp} is your TrophySim sign-in code`,
  "change-email": (otp) => `${otp} is your TrophySim email change code`,
};

const HEADINGS: Record<OTPType, string> = {
  "email-verification": "Verify your email",
  "forget-password": "Reset your password",
  "sign-in": "Your sign-in code",
  "change-email": "Confirm your new email",
};

const INTROS: Record<OTPType, string> = {
  "email-verification":
    "Enter this code on TrophySim to verify your email address:",
  "forget-password": "Enter this code on TrophySim to reset your password:",
  "sign-in": "Enter this code on TrophySim to sign in:",
  "change-email":
    "Enter this code on TrophySim to confirm your new email address:",
};

/**
 * 6-digit OTP delivery (no magic links, per Gray). Without RESEND_API_KEY
 * the code is logged to the server console for local dev.
 */
export async function sendOTPEmail(
  email: string,
  otp: string,
  type: OTPType,
): Promise<void> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) {
    console.info(`[auth] (resend disabled) OTP for ${email} (${type}): ${otp}`);
    return;
  }
  const resend = new Resend(apiKey);
  const { html, text } = renderEmail({
    preheader: `${otp} — expires in 10 minutes`,
    heading: HEADINGS[type],
    intro: [INTROS[type]],
    code: otp,
    footerNote:
      "The code expires in 10 minutes. If you didn't request it, you can safely ignore this email.",
  });
  await resend.emails.send({
    from: `${site.name} <noreply@${site.domains.sending}>`,
    to: email,
    subject: SUBJECTS[type](otp),
    html,
    text,
  });
}
