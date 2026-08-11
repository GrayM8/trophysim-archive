import type { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/sections/page-header";
import { Reveal } from "@/components/motion/reveal";
import { canonical, ogImage } from "@/lib/seo";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How TrophySim collects, uses, and protects your information when you visit our website or contact us through our quote form.",
  alternates: { canonical: canonical("/privacy") },
  robots: { index: true, follow: true },
  openGraph: {
    ...ogImage,
    title: "Privacy Policy",
    description:
      "How TrophySim collects, uses, and protects your information when you visit our website or contact us through our quote form.",
    url: canonical("/privacy"),
  },
};

const LAST_UPDATED = "August 4, 2026";

export default function PrivacyPage() {
  return (
    <>
      <PageHeader
        eyebrow="Privacy"
        title="Privacy Policy"
        intro={`Last updated ${LAST_UPDATED}. This policy explains what TrophySim collects, why, and what your rights are.`}
      />

      <section className="border-b border-border/60">
        <div className="mx-auto max-w-3xl px-6 py-20">
          <Reveal>
            <div className="prose-trophysim space-y-12">
              <Section title="1. Who we are">
                <p>
                  This site (<code>{site.domains.primary}</code>) is operated
                  by <strong>{site.legalName}</strong>, a Texas-based business
                  doing business as &ldquo;TrophySim.&rdquo; In this policy,
                  &ldquo;we,&rdquo; &ldquo;us,&rdquo; and &ldquo;our&rdquo;
                  refer to {site.legalName}.
                </p>
                <p>
                  If you have questions about this policy or how your data is
                  handled, contact us at{" "}
                  <a href={`mailto:${site.email.contact}`} className="link">
                    {site.email.contact}
                  </a>
                  .
                </p>
              </Section>

              <Section title="2. What we collect">
                <p>We collect two categories of information.</p>

                <h3>a. Information you give us directly</h3>
                <p>
                  When you submit our quote form, we collect: your{" "}
                  <strong>name</strong>, <strong>email address</strong>,{" "}
                  <strong>phone number</strong> (optional), the{" "}
                  <strong>type of inquiry</strong> (individual or commercial),
                  your <strong>budget range</strong>, and the{" "}
                  <strong>message</strong> you send. For team and enterprise
                  inquiries we also ask for your <strong>company name</strong>{" "}
                  and, optionally, your <strong>company address</strong>. We
                  collect this so we can respond to your inquiry. We do not
                  collect this information for any other purpose.
                </p>
                <p>
                  If you create an account, we store your{" "}
                  <strong>email address</strong>, <strong>name</strong>, a
                  hashed password (or, if you sign in with Google, the name
                  and email address Google shares with us), your chosen{" "}
                  <strong>public handle</strong>, and the content you post —
                  saved builds, part reviews, comments, and build photos.
                  Content you publish (builds, reviews, comments, photos) and
                  your handle are <strong>publicly visible</strong> on the
                  site alongside your display name.
                </p>
                <p>
                  If you set a <strong>price watch</strong> on a part, we
                  store the <strong>email address</strong> you provide (or
                  your account email) and your <strong>target price</strong>,
                  used only to send you an alert when the price drops. Every
                  alert email includes a one-click unsubscribe link, and
                  signed-in users can remove watches on the Watchlist page at
                  any time.
                </p>
                <p>
                  If you email us directly at{" "}
                  <a href={`mailto:${site.email.contact}`} className="link">
                    {site.email.contact}
                  </a>
                  , we receive whatever information you choose to include.
                </p>

                <h3>b. Information collected automatically</h3>
                <p>
                  When you visit any page on this site, our hosting provider
                  (Vercel) and analytics services (Vercel Analytics and
                  PostHog) automatically receive: your{" "}
                  <strong>IP address</strong>,{" "}
                  <strong>browser type and version</strong>, the{" "}
                  <strong>page you requested</strong>, the{" "}
                  <strong>page that referred you</strong>, the{" "}
                  <strong>time of the request</strong>, and your{" "}
                  <strong>approximate geographic region</strong> (typically
                  city or country level, derived from IP).
                </p>
                <p>
                  Both are configured without cookies: neither fingerprints
                  your device or tracks you across other websites. PostHog
                  records which pages and configurator features are used; if
                  you are signed in, those events are associated with your
                  account (user id, email, and name) so we can understand how
                  the product is used. See Vercel&rsquo;s and PostHog&rsquo;s
                  privacy documentation for technical details.
                </p>
              </Section>

              <Section title="3. How we use your information">
                <p>We use the information you give us only to:</p>
                <ul>
                  <li>
                    Respond to your inquiry and provide a quote or
                    consultation.
                  </li>
                  <li>
                    Schedule, scope, and execute work you have engaged us to
                    perform.
                  </li>
                  <li>
                    Follow up on past inquiries or projects, where relevant.
                  </li>
                  <li>
                    Comply with legal obligations (for example, tax records
                    for paid engagements).
                  </li>
                </ul>
                <p>
                  We use the information collected automatically only to
                  understand how the site is used in aggregate (which pages
                  are popular, where traffic comes from) and to keep the site
                  running and secure.
                </p>
                <p>
                  We do <strong>not</strong> use your information for
                  advertising or automated decision-making. We do{" "}
                  <strong>not</strong> sell, rent, or trade your personal
                  information to anyone, ever.
                </p>
              </Section>

              <Section title="4. Who we share it with">
                <p>
                  We share your information only with service providers we
                  rely on to run the business, and only to the extent
                  necessary for them to do their job:
                </p>
                <ul>
                  <li>
                    <strong>Vercel</strong> — hosts this website and provides
                    analytics. They process IP addresses and request metadata
                    on our behalf. See{" "}
                    <a
                      href="https://vercel.com/legal/privacy-policy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="link"
                    >
                      Vercel&rsquo;s privacy policy
                    </a>
                    .
                  </li>
                  <li>
                    <strong>Resend</strong> — delivers transactional emails
                    (quote form submissions, confirmation messages). They
                    process the contents of the form submission solely to
                    deliver the email. See{" "}
                    <a
                      href="https://resend.com/legal/privacy-policy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="link"
                    >
                      Resend&rsquo;s privacy policy
                    </a>
                    .
                  </li>
                  <li>
                    <strong>PostHog</strong> — provides product analytics
                    (which pages and configurator features are used). Hosted
                    in the US; configured without cookies. See{" "}
                    <a
                      href="https://posthog.com/privacy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="link"
                    >
                      PostHog&rsquo;s privacy policy
                    </a>
                    .
                  </li>
                  <li>
                    <strong>Neon</strong> — hosts the Postgres database that
                    stores account, catalog, and configurator data (builds,
                    reviews, comments, price watches) on our behalf. See{" "}
                    <a
                      href="https://neon.tech/privacy-policy"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="link"
                    >
                      Neon&rsquo;s privacy policy
                    </a>
                    .
                  </li>
                  <li>
                    <strong>Cloudflare Turnstile</strong> — protects our forms
                    from bots. When you submit a protected form, Cloudflare
                    processes technical signals (such as your IP address and
                    browser characteristics) to distinguish humans from
                    automation. See{" "}
                    <a
                      href="https://www.cloudflare.com/privacypolicy/"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="link"
                    >
                      Cloudflare&rsquo;s privacy policy
                    </a>
                    .
                  </li>
                  <li>
                    <strong>Zoho Mail</strong> — hosts our{" "}
                    <code>@{site.domains.primary}</code> email accounts. If
                    you email us, your message and attachments are stored on
                    Zoho&rsquo;s servers under our account. See{" "}
                    <a
                      href="https://www.zoho.com/privacy.html"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="link"
                    >
                      Zoho&rsquo;s privacy policy
                    </a>
                    .
                  </li>
                </ul>
                <p>
                  We may also disclose information when required by law,
                  court order, or other valid legal process; or to protect our
                  rights, property, or safety, or those of others.
                </p>
                <p>
                  In the event {site.legalName} is acquired by, merged with,
                  or sells substantially all of its assets to another entity,
                  your information may be transferred to that entity, subject
                  to the terms of this policy.
                </p>
              </Section>

              <Section title="5. How long we keep your information">
                <p>
                  We keep quote inquiries and related correspondence for as
                  long as the relationship is active and for a reasonable
                  period afterward — typically up to <strong>three years</strong>{" "}
                  — so we can follow up, honor warranties, and maintain
                  records of our work. Records associated with paid
                  engagements are kept for at least{" "}
                  <strong>seven years</strong> for tax and legal purposes,
                  consistent with U.S. and Texas requirements.
                </p>
                <p>
                  Server logs and analytics data are retained for shorter
                  windows by our service providers; see their respective
                  privacy policies for specifics.
                </p>
                <p>
                  Account data and the content you post are kept until you
                  delete them or ask us to delete your account. Price watches
                  are kept until you remove them, unsubscribe, or the alert
                  fires and you don&rsquo;t renew it.
                </p>
                <p>
                  You can request that we delete your information at any time
                  — see Section 7.
                </p>
              </Section>

              <Section title="6. Cookies and tracking">
                <p>
                  This site does <strong>not</strong> use advertising or
                  tracking cookies. The only cookies we set are strictly
                  necessary for the site to function: a{" "}
                  <strong>session cookie</strong> when you sign in to an
                  account, and Cloudflare Turnstile&rsquo;s bot-protection
                  cookie on protected forms. Preferences like light/dark mode
                  and your in-progress builder parts list live in your
                  browser&rsquo;s local storage and are never sent to us.
                </p>
                <p>
                  We do not use Google Analytics, Facebook Pixel, or any
                  advertising trackers. Our product analytics (PostHog) runs
                  without cookies and does not follow you to other websites.
                </p>
              </Section>

              <Section title="7. Your rights">
                <p>
                  Regardless of where you live, you can ask us to:
                </p>
                <ul>
                  <li>
                    <strong>Confirm</strong> what information we hold about
                    you.
                  </li>
                  <li>
                    <strong>Provide a copy</strong> of that information.
                  </li>
                  <li>
                    <strong>Correct</strong> anything that is inaccurate.
                  </li>
                  <li>
                    <strong>Delete</strong> your information, subject to our
                    legal record-keeping obligations.
                  </li>
                  <li>
                    <strong>Opt out</strong> of any future communications
                    from us.
                  </li>
                </ul>
                <p>
                  To exercise any of these rights, email us at{" "}
                  <a href={`mailto:${site.email.contact}`} className="link">
                    {site.email.contact}
                  </a>
                  . We&rsquo;ll respond within 30 days. We will never charge
                  you for exercising these rights.
                </p>

                <h3>If you live in California (CCPA / CPRA)</h3>
                <p>
                  California residents have the additional right to know what
                  categories of personal information we collect, the sources,
                  the business purposes, and the categories of third parties
                  with whom we share it — all of which are described above.
                  We do not &ldquo;sell&rdquo; or &ldquo;share&rdquo; personal
                  information as those terms are defined under California
                  law.
                </p>

                <h3>If you live in the EU/UK (GDPR)</h3>
                <p>
                  Our legal basis for processing the information you submit
                  through the quote form is your <strong>consent</strong>{" "}
                  (you chose to submit it) and our{" "}
                  <strong>legitimate interest</strong> in responding to
                  inquiries about our services. For paid engagements, our
                  basis is the <strong>performance of a contract</strong>{" "}
                  with you. You have the right to lodge a complaint with your
                  local data protection authority if you believe we have
                  mishandled your data.
                </p>
              </Section>

              <Section title="8. How we protect your information">
                <p>
                  All traffic to and from this site is encrypted in transit
                  using HTTPS. Form submissions are validated server-side and
                  delivered through Resend over an authenticated, encrypted
                  channel. Our service providers are SOC 2-compliant and
                  maintain industry-standard security practices.
                </p>
                <p>
                  No method of electronic transmission or storage is 100%
                  secure. While we take reasonable measures to protect your
                  information, we cannot guarantee absolute security.
                </p>
              </Section>

              <Section title="9. Children">
                <p>
                  This site is not directed to children under 13 (or under 16
                  in the EU/UK). We do not knowingly collect personal
                  information from children. If you believe we have
                  inadvertently collected information from a child, contact
                  us and we will delete it.
                </p>
              </Section>

              <Section title="10. International visitors">
                <p>
                  We are located in the United States, and our service
                  providers are primarily located in the United States. If
                  you visit this site or submit information from outside the
                  U.S., your information will be transferred to and processed
                  in the United States, which may have different data
                  protection laws than your country of residence.
                </p>
              </Section>

              <Section title="11. Changes to this policy">
                <p>
                  We may update this policy from time to time. When we do,
                  we&rsquo;ll change the &ldquo;Last updated&rdquo; date at
                  the top of the page. For material changes that affect how
                  we use your information, we&rsquo;ll make a more prominent
                  notice — for example, by emailing you if we have your
                  address.
                </p>
                <p>
                  You should review this page periodically. Continued use of
                  the site after changes means you accept the updated policy.
                </p>
              </Section>

              <Section title="12. Contact">
                <p>
                  Questions, requests, or concerns? Email{" "}
                  <a href={`mailto:${site.email.contact}`} className="link">
                    {site.email.contact}
                  </a>{" "}
                  or write to us at:
                </p>
                <address className="not-italic">
                  {site.legalName}
                  <br />
                  Austin, Texas, USA
                </address>
              </Section>

              <div className="border-t border-border/60 pt-8">
                <Link href="/" className="link">
                  ← Back to home
                </Link>
              </div>
            </div>
          </Reveal>
        </div>
      </section>
    </>
  );
}

function Section({
  title,
  children,
}: {
  title: string;
  children: React.ReactNode;
}) {
  return (
    <section>
      <h2 className="font-display text-2xl font-semibold tracking-tight md:text-3xl">
        {title}
      </h2>
      <div className="mt-4 space-y-4 text-base leading-relaxed text-muted-foreground">
        {children}
      </div>
    </section>
  );
}
