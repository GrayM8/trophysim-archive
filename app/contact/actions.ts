"use server";

import { Resend } from "resend";
import {
  contactSchema,
  budgetLabels,
  type ContactInput,
} from "@/lib/schemas";
import { site } from "@/lib/site";
import { siteUrl } from "@/lib/seo";
import { renderEmail } from "@/lib/email";
import { reportError } from "@/lib/error-tracking";
import { createLead, markLeadEmail } from "@/lib/ops/queries";

export type ContactFailureReason = "turnstile" | "validation" | "resend";

export type ContactSuccessEvent = {
  email: string;
  name: string;
  phone?: string;
  audience: ContactInput["audience"];
  budget: ContactInput["budget"];
  company?: string;
  source: string;
};

export type ContactState = {
  status: "idle" | "success" | "error";
  message?: string;
  fieldErrors?: Record<string, string>;
  values?: Record<string, string>;
  event?: ContactSuccessEvent;
  failureReason?: ContactFailureReason;
};

export async function submitContact(
  _prev: ContactState,
  formData: FormData,
): Promise<ContactState> {
  const raw = {
    name: formData.get("name"),
    email: formData.get("email"),
    phone: formData.get("phone"),
    audience: formData.get("audience"),
    // Conditionally-rendered fields are absent (null) for individual leads —
    // coerce to "" or zod's optional-string union rejects the submission.
    company: formData.get("company") ?? "",
    address: formData.get("address") ?? "",
    budget: formData.get("budget"),
    message: formData.get("message"),
  };
  const source = String(formData.get("source") ?? "")
    .trim()
    .slice(0, 64);
  const buildRaw = String(formData.get("build") ?? "").trim();
  const buildSlug = /^[a-z0-9]{4,20}$/.test(buildRaw) ? buildRaw : "";
  const listRaw = String(formData.get("list") ?? "")
    .trim()
    .slice(0, 512);
  // List codes are opaque base62 tokens (lib/configurator/list-code.ts).
  const listCode = /^[0-9a-zA-Z]{2,512}$/.test(listRaw) ? listRaw : "";

  const turnstileToken = String(formData.get("cf-turnstile-response") ?? "");
  const turnstileSecret = process.env.TURNSTILE_SECRET_KEY;
  if (turnstileSecret) {
    const ok = await verifyTurnstile(turnstileToken, turnstileSecret);
    if (!ok) {
      return {
        status: "error",
        message:
          "We couldn't verify you aren't a bot. Please refresh and try again.",
        failureReason: "turnstile",
        values: {
          name: String(raw.name ?? ""),
          email: String(raw.email ?? ""),
          phone: String(raw.phone ?? ""),
          audience: String(raw.audience ?? ""),
          company: String(raw.company ?? ""),
          address: String(raw.address ?? ""),
          budget: String(raw.budget ?? ""),
          message: String(raw.message ?? ""),
        },
      };
    }
  }

  const parsed = contactSchema.safeParse(raw);
  if (!parsed.success) {
    const fieldErrors: Record<string, string> = {};
    for (const issue of parsed.error.issues) {
      const key = issue.path[0]?.toString() ?? "form";
      if (!fieldErrors[key]) fieldErrors[key] = issue.message;
    }
    return {
      status: "error",
      message: "Please fix the highlighted fields.",
      failureReason: "validation",
      fieldErrors,
      values: {
        name: String(raw.name ?? ""),
        email: String(raw.email ?? ""),
        phone: String(raw.phone ?? ""),
        audience: String(raw.audience ?? ""),
        company: String(raw.company ?? ""),
        address: String(raw.address ?? ""),
        budget: String(raw.budget ?? ""),
        message: String(raw.message ?? ""),
      },
    };
  }

  const data = parsed.data;
  const successEvent: ContactSuccessEvent = {
    email: data.email,
    name: data.name,
    ...(data.phone ? { phone: data.phone } : {}),
    audience: data.audience,
    budget: data.budget,
    ...(data.company ? { company: data.company } : {}),
    source,
  };

  // Persist before sending. Email is a lossy store — a Resend outage or a
  // deleted thread loses the lead outright — so the row lands first and the
  // send is best-effort on top. The reverse is also true: a DB failure must
  // never cost us a lead or surface to the user, so this is reported and
  // swallowed, and the email remains the fallback path.
  let leadId: string | null = null;
  try {
    const lead = await createLead({
      name: data.name,
      email: data.email,
      phone: data.phone,
      company: data.company,
      companyAddress: data.address,
      audience: data.audience,
      budget: data.budget,
      message: data.message,
      source,
      buildSlug,
      listCode,
    });
    leadId = lead.id;
  } catch (err) {
    await reportError(err, {
      scope: "contact",
      action: "persist-lead",
      extra: { audience: data.audience, source: source || "(none)" },
    });
  }

  const apiKey = process.env.RESEND_API_KEY;

  // Resend not provisioned yet — log and confirm. See NOTES.md.
  if (!apiKey) {
    console.info("[contact] (resend disabled) submission received:", data);
    return {
      status: "success",
      message:
        "Got it. We'll be in touch within 24 hours.",
      event: successEvent,
    };
  }

  try {
    const resend = new Resend(apiKey);
    const fromAddress = `${site.name} <noreply@${site.domains.sending}>`;
    const subjectTag = source ? `[${source}] ` : "";
    const subject = `${subjectTag}New ${data.audience} inquiry — ${data.name}`;

    const internal = renderEmail({
      heading: `New ${data.audience} inquiry`,
      rows: [
        ["Name", data.name],
        ["Email", data.email],
        ["Phone", data.phone || "(not provided)"],
        ["Audience", data.audience],
        ...(data.audience === "enterprise"
          ? [
              ["Company", data.company || "(not provided)"] as [string, string],
              ...(data.address
                ? [["Address", data.address] as [string, string]]
                : []),
            ]
          : []),
        ["Budget", budgetLabels[data.budget]],
        ...(source ? [["Source", source] as [string, string]] : []),
        ...(buildSlug
          ? [["Build", `${siteUrl}/builds/${buildSlug}`] as [string, string]]
          : []),
        ...(listCode
          ? [["Parts list", `${siteUrl}/list/${listCode}`] as [string, string]]
          : []),
      ],
      body: [data.message],
      // Build pages carry more context than raw lists — prefer their CTA.
      ...(buildSlug
        ? {
            cta: {
              label: "View their build",
              url: `${siteUrl}/builds/${buildSlug}`,
            },
          }
        : listCode
          ? {
              cta: {
                label: "View their parts list",
                url: `${siteUrl}/list/${listCode}`,
              },
            }
          : {}),
      footerNote: "Reply directly — Reply-To is set to the lead.",
    });

    const confirmation = renderEmail({
      heading: `Thanks, ${data.name.split(" ")[0]} — we got your message.`,
      intro: [
        "We'll review your inquiry and get back to you within 24 hours with a clear next step.",
        "Here's what you sent us:",
      ],
      rows: [
        ["Name", data.name],
        ["Email", data.email],
        ["Phone", data.phone || "(not provided)"],
        ["Budget", budgetLabels[data.budget]],
      ],
      body: [data.message],
      cta: { label: "Explore our services", url: `${siteUrl}/services` },
    });

    await resend.emails.send({
      from: fromAddress,
      to: site.email.notifyTo,
      cc: site.email.notifyCc as unknown as string[],
      replyTo: data.email,
      subject,
      html: internal.html,
      text: internal.text,
    });

    await resend.emails.send({
      from: fromAddress,
      to: data.email,
      subject: `Thanks — we got your message, ${data.name.split(" ")[0]}`,
      html: confirmation.html,
      text: confirmation.text,
    });

    await recordEmailOutcome(leadId, { sent: true });

    return {
      status: "success",
      message: "Got it. We'll be in touch within 24 hours.",
      event: successEvent,
    };
  } catch (err) {
    await recordEmailOutcome(leadId, {
      sent: false,
      error: err instanceof Error ? err.message : String(err),
    });
    // A dropped lead is the most expensive failure on the site.
    await reportError(err, {
      scope: "contact",
      action: "resend-send",
      extra: { audience: data.audience, source: source || "(none)" },
    });
    return {
      status: "error",
      message:
        "Something went wrong sending your message. Please email us directly.",
      failureReason: "resend",
    };
  }
}

/**
 * Stamp the send result onto the persisted lead. Bookkeeping only — it never
 * throws into the submit path, so a DB hiccup can't turn a delivered email
 * into a user-facing error.
 */
async function recordEmailOutcome(
  leadId: string | null,
  outcome: { sent: boolean; error?: string },
): Promise<void> {
  if (!leadId) return;
  try {
    await markLeadEmail(leadId, outcome);
  } catch (err) {
    await reportError(err, {
      scope: "contact",
      action: "persist-lead-email",
      extra: { leadId, emailSent: outcome.sent },
    });
  }
}

async function verifyTurnstile(token: string, secret: string): Promise<boolean> {
  if (!token) return false;
  try {
    const res = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams({ secret, response: token }),
      },
    );
    const json = (await res.json()) as { success: boolean };
    return json.success === true;
  } catch (err) {
    console.error("[contact] turnstile verify failed:", err);
    return false;
  }
}
