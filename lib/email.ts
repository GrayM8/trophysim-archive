import { site } from "@/lib/site";
import { siteUrl } from "@/lib/seo";

/**
 * The one branded email template — every email the site sends goes through
 * this so branding never drifts. Table-based, inline-styled, 600px, works
 * in the usual clients. Produces both HTML and a plain-text fallback.
 */

const GOLD = "#ba7517";
const CARBON = "#111111";
const IVORY = "#faf7ef";
const INK = "#26241f";
const MUTED = "#6f6a60";
const BORDER = "#e6e2d8";

export type EmailContent = {
  /** Hidden inbox-preview line. Defaults to the heading. */
  preheader?: string;
  heading: string;
  /** Paragraphs above the structured content. */
  intro?: string[];
  /** Big 6-digit-code treatment. */
  code?: string;
  /** Label/value rows (internal notifications, order-like summaries). */
  rows?: [string, string][];
  /** Paragraphs below rows (e.g. a message body). */
  body?: string[];
  cta?: { label: string; url: string };
  /** Small print above the footer (e.g. unsubscribe line — pass HTML-free text). */
  footerNote?: string;
  /** Optional link rendered inside the footer note area. */
  footerLink?: { label: string; url: string };
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function renderEmail(content: EmailContent): {
  html: string;
  text: string;
} {
  const preheader = content.preheader ?? content.heading;
  const paragraphs = (lines?: string[]) =>
    (lines ?? [])
      .map(
        (line) =>
          `<p style="margin:0 0 14px;font-size:15px;line-height:1.6;color:${INK};">${escapeHtml(line)}</p>`,
      )
      .join("");

  const codeBlock = content.code
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:22px 0;"><tr><td align="center">
         <div style="display:inline-block;background:${CARBON};border-radius:3px;padding:16px 28px;">
           <span style="font-family:'Courier New',Courier,monospace;font-size:32px;letter-spacing:12px;color:${GOLD};font-weight:bold;">${escapeHtml(content.code)}</span>
         </div>
       </td></tr></table>`
    : "";

  const rowsBlock = content.rows?.length
    ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="margin:18px 0;border:1px solid ${BORDER};border-radius:3px;">
        ${content.rows
          .map(
            ([label, value], i) =>
              `<tr>
                 <td style="padding:10px 14px;font-size:12px;text-transform:uppercase;letter-spacing:1px;color:${MUTED};white-space:nowrap;${i > 0 ? `border-top:1px solid ${BORDER};` : ""}">${escapeHtml(label)}</td>
                 <td style="padding:10px 14px;font-size:14px;color:${INK};${i > 0 ? `border-top:1px solid ${BORDER};` : ""}">${escapeHtml(value)}</td>
               </tr>`,
          )
          .join("")}
       </table>`
    : "";

  const ctaBlock = content.cta
    ? `<table role="presentation" cellpadding="0" cellspacing="0" style="margin:24px 0 10px;"><tr><td style="background:${GOLD};border-radius:3px;">
         <a href="${content.cta.url}" style="display:inline-block;padding:13px 30px;font-size:13px;font-weight:bold;letter-spacing:2px;text-transform:uppercase;color:#ffffff;text-decoration:none;">${escapeHtml(content.cta.label)}</a>
       </td></tr></table>`
    : "";

  const footerNoteBlock =
    content.footerNote || content.footerLink
      ? `<p style="margin:18px 0 0;font-size:12px;line-height:1.6;color:${MUTED};">
           ${content.footerNote ? escapeHtml(content.footerNote) : ""}
           ${content.footerLink ? ` <a href="${content.footerLink.url}" style="color:${GOLD};">${escapeHtml(content.footerLink.label)}</a>` : ""}
         </p>`
      : "";

  const html = `<!doctype html>
<html>
<body style="margin:0;padding:0;background:${IVORY};">
  <span style="display:none;max-height:0;overflow:hidden;">${escapeHtml(preheader)}</span>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${IVORY};padding:28px 12px;">
    <tr><td align="center">
      <table role="presentation" width="600" cellpadding="0" cellspacing="0" style="max-width:600px;width:100%;">
        <tr>
          <td style="background:${CARBON};border-radius:3px 3px 0 0;padding:20px 32px;">
            <table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr>
              <td><img src="${siteUrl}/logo_ch.png" width="34" height="34" alt="" style="display:block;border:0;" /></td>
              <td style="padding-left:12px;">
                <span style="font-family:Arial Black,Arial,sans-serif;font-size:19px;letter-spacing:2px;color:#ffffff;">TROPHY<span style="color:${GOLD};">SIM</span></span>
              </td>
            </tr></table>
          </td>
        </tr>
        <tr><td style="height:3px;background:${GOLD};font-size:0;">&nbsp;</td></tr>
        <tr>
          <td style="background:#ffffff;border:1px solid ${BORDER};border-top:0;padding:30px 32px;">
            <h1 style="margin:0 0 16px;font-family:Arial,Helvetica,sans-serif;font-size:22px;line-height:1.3;color:${INK};">${escapeHtml(content.heading)}</h1>
            ${paragraphs(content.intro)}
            ${codeBlock}
            ${rowsBlock}
            ${paragraphs(content.body)}
            ${ctaBlock}
            ${footerNoteBlock}
          </td>
        </tr>
        <tr>
          <td style="padding:18px 32px;text-align:center;">
            <p style="margin:0;font-size:12px;color:${MUTED};">${escapeHtml(site.legalName)} · Austin, TX</p>
            <p style="margin:4px 0 0;font-size:12px;color:${MUTED};font-style:italic;">${escapeHtml(site.tagline)}</p>
          </td>
        </tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;

  const text = [
    content.heading,
    "",
    ...(content.intro ?? []),
    ...(content.code ? ["", content.code, ""] : []),
    ...(content.rows ?? []).map(([label, value]) => `${label}: ${value}`),
    ...(content.body?.length ? ["", ...content.body] : []),
    ...(content.cta ? ["", `${content.cta.label}: ${content.cta.url}`] : []),
    ...(content.footerNote ? ["", content.footerNote] : []),
    ...(content.footerLink
      ? [`${content.footerLink.label}: ${content.footerLink.url}`]
      : []),
    "",
    `— ${site.name}`,
    site.tagline,
  ].join("\n");

  return { html, text };
}
