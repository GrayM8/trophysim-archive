import type { Metadata } from "next";
import { PageHeader } from "@/components/sections/page-header";
import { Reveal } from "@/components/motion/reveal";
import { canonical, ogImage } from "@/lib/seo";
import { site } from "@/lib/site";

const LAST_UPDATED = "August 4, 2026";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "The terms that govern your use of the TrophySim website, configurator, and community features.",
  alternates: { canonical: canonical("/terms") },
  robots: { index: false, follow: false },
  openGraph: {
    ...ogImage,
    title: "Terms of Service",
    description:
      "The terms that govern your use of the TrophySim website, configurator, and community features.",
    url: canonical("/terms"),
  },
};

export default function TermsPage() {
  return (
    <>
      <PageHeader
        eyebrow="Terms"
        title="Terms of Service"
        intro={`Last updated ${LAST_UPDATED}. These terms govern your use of the TrophySim website and configurator.`}
      />

      <section className="border-b border-border/60">
        <div className="mx-auto max-w-3xl px-6 py-20">
          <Reveal>
            <div className="prose-trophysim space-y-12">
              {/* ARCHIVE notice — see lib/site.ts for why no address appears. */}
              <p className="rounded-sm border border-gold/40 bg-gold/5 px-5 py-4 text-sm">
                <strong>Archived terms.</strong> {site.name} closed in{" "}
                {site.archive.closedLabel}. This is the terms that applied
                while the site was live, kept for the record. The archived demo
                has no forms, accounts, or analytics, and the contact inbox
                originally listed here has been retired.
              </p>
              <Section title="1. Agreement to these terms">
                <p>
                  This site (<code>{site.domains.primary}</code>) is operated
                  by <strong>{site.legalName}</strong> (&ldquo;TrophySim,&rdquo;
                  &ldquo;we,&rdquo; &ldquo;us&rdquo;). By using the site —
                  browsing the catalog, using the rig configurator, creating
                  an account, or posting content — you agree to these terms
                  and to our{" "}
                  <a href="/privacy" className="link">
                    Privacy Policy
                  </a>
                  . If you don&rsquo;t agree, don&rsquo;t use the site.
                </p>
              </Section>

              <Section title="2. What TrophySim is">
                <p>
                  TrophySim provides sim racing information and tools: a parts
                  catalog, a rig configurator with compatibility guidance,
                  price tracking, curated guides, and community features. The
                  site is an <strong>informational tool</strong> — we do not
                  sell hardware through it. Our installation and calibration
                  services are engaged separately and governed by the written
                  quote or agreement for that work; these terms cover the
                  website.
                </p>
              </Section>

              <Section title="3. Accounts">
                <p>
                  You may create one account, with accurate information, and
                  you&rsquo;re responsible for what happens under it — keep
                  your credentials to yourself. Public handles are permanent
                  once claimed. We may suspend or terminate accounts that
                  violate these terms, abuse other users, or interfere with
                  the site&rsquo;s operation.
                </p>
              </Section>

              <Section title="4. Your content">
                <p>
                  Builds, reviews, comments, and photos you post remain yours.
                  By posting, you grant us a non-exclusive, worldwide,
                  royalty-free license to host, display, and distribute that
                  content on and in connection with the site (for example,
                  showing your published build in the gallery). You confirm
                  that what you post is yours to post, lawful, and honest —
                  reviews must reflect your genuine experience.
                </p>
                <p>
                  We may remove content that violates these terms, is flagged
                  by users, or that we reasonably consider harmful — with or
                  without notice. Published content is publicly visible;
                  don&rsquo;t post anything you want kept private.
                </p>
              </Section>

              <Section title="5. Acceptable use">
                <p>You agree not to:</p>
                <ul>
                  <li>
                    Scrape, harvest, or bulk-download the catalog or site
                    content, or access the site with automated tools that
                    burden it.
                  </li>
                  <li>
                    Circumvent security, bot protection, rate limits, or
                    access controls, or probe for vulnerabilities outside a
                    coordinated disclosure.
                  </li>
                  <li>
                    Post spam, advertising, malware, or content that is
                    unlawful, infringing, or abusive.
                  </li>
                  <li>
                    Impersonate any person, misrepresent an affiliation, or
                    submit forms with someone else&rsquo;s information.
                  </li>
                </ul>
              </Section>

              <Section title="6. Catalog, pricing, and compatibility information">
                <p>
                  Product specifications, prices, availability, and
                  compatibility verdicts are provided on a best-effort basis
                  from manufacturer information and automated checks. They{" "}
                  <strong>can be incomplete, outdated, or wrong</strong>, and
                  they are not offers to sell. Always verify specifications,
                  compatibility, and pricing with the manufacturer or vendor
                  before purchasing. Price history and price alerts are
                  informational and depend on data sources we don&rsquo;t
                  control.
                </p>
                <p>
                  Some outbound vendor links may be affiliate links, meaning
                  we may earn a commission on purchases at no extra cost to
                  you — these are marked in accordance with FTC guidance.
                  Purchases you make from vendors are between you and the
                  vendor.
                </p>
              </Section>

              <Section title="7. Third-party sites and services">
                <p>
                  The site links to manufacturers, vendors, and other third
                  parties. We don&rsquo;t control them and aren&rsquo;t
                  responsible for their content, products, prices, or
                  policies.
                </p>
              </Section>

              <Section title="8. Intellectual property">
                <p>
                  The site — its design, text, code, and branding — belongs to{" "}
                  {site.legalName}. Product names, trademarks, and product
                  images belong to their respective manufacturers and are used
                  for identification only; no affiliation or endorsement is
                  implied.
                </p>
              </Section>

              <Section title="9. Disclaimers">
                <p>
                  The site is provided <strong>&ldquo;as is&rdquo;</strong>{" "}
                  and <strong>&ldquo;as available,&rdquo;</strong> without
                  warranties of any kind, express or implied — including
                  merchantability, fitness for a particular purpose, accuracy,
                  and non-infringement. We do not warrant that the site will
                  be uninterrupted, error-free, or secure.
                </p>
              </Section>

              <Section title="10. Limitation of liability">
                <p>
                  To the fullest extent permitted by law, {site.legalName}{" "}
                  will not be liable for indirect, incidental, special,
                  consequential, or punitive damages, or for lost profits or
                  data, arising from your use of the site — including
                  purchasing decisions made in reliance on catalog,
                  compatibility, or pricing information. Our total liability
                  for any claim relating to the site is limited to one
                  hundred U.S. dollars ($100). Some jurisdictions don&rsquo;t
                  allow certain limitations, so parts of this section may not
                  apply to you.
                </p>
              </Section>

              <Section title="11. Indemnification">
                <p>
                  You agree to indemnify and hold {site.legalName} harmless
                  from claims arising out of content you post or your misuse
                  of the site.
                </p>
              </Section>

              <Section title="12. Changes to these terms">
                <p>
                  We may update these terms from time to time; the
                  &ldquo;Last updated&rdquo; date above will change when we
                  do. Material changes will be flagged more prominently.
                  Continued use of the site after changes means you accept the
                  updated terms.
                </p>
              </Section>

              <Section title="13. Governing law">
                <p>
                  These terms are governed by the laws of the State of Texas,
                  without regard to conflict-of-law rules. Any dispute
                  relating to the site will be brought in the state or
                  federal courts located in Travis County, Texas.
                </p>
              </Section>

              <Section title="14. Contact">
                <p>These terms were issued by:</p>
                <address className="not-italic">
                  {site.legalName}
                  <br />
                  Austin, Texas, USA
                </address>
              </Section>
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
