import type { Metadata } from "next";
import { Mail, Clock, MapPin } from "lucide-react";
import { PageHeader } from "@/components/sections/page-header";
import { ContactForm } from "@/components/contact/contact-form";
import { Reveal } from "@/components/motion/reveal";
import { canonical } from "@/lib/seo";
import { site } from "@/lib/site";

export const metadata: Metadata = {
  title: "Get a quote",
  description:
    "Tell us about the build. We'll come back with a clear recommendation within 24 hours.",
  alternates: { canonical: canonical("/contact") },
  openGraph: {
    title: "Get a quote",
    description:
      "Tell us about the build. We'll come back with a clear recommendation within 24 hours.",
    url: canonical("/contact"),
  },
};

export default function ContactPage() {
  return (
    <>
      <PageHeader
        eyebrow="Get a quote"
        title="Tell us what you want to drive."
        intro="Share a few details and we'll come back with a clear recommendation — typically within 24 hours."
        backgroundImage="/lsr-hero2.webp"
      />

      <section className="border-b border-border/60">
        <div className="mx-auto grid max-w-6xl gap-12 px-6 py-20 lg:grid-cols-[1.4fr_1fr]">
          <Reveal>
            <ContactForm />
          </Reveal>

          <Reveal delay={0.1}>
            <aside className="space-y-8 rounded-sm border border-border/70 bg-card p-8">
              <div>
                <span className="label-spaced text-gold">Direct contact</span>
                <h2 className="mt-3 font-display text-2xl font-semibold tracking-tight">
                  Skip the form.
                </h2>
                <p className="mt-2 text-sm text-muted-foreground">
                  If you&rsquo;d rather just write us, we read everything that
                  lands in the inbox.
                </p>
              </div>

              <ul className="space-y-5 text-sm">
                <li className="flex items-start gap-3">
                  <Mail className="mt-0.5 size-5 shrink-0 text-gold" />
                  <div>
                    <p className="font-medium">Email</p>
                    <a
                      href={`mailto:${site.email.contact}`}
                      className="text-muted-foreground hover:text-foreground"
                    >
                      {site.email.contact}
                    </a>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <Clock className="mt-0.5 size-5 shrink-0 text-gold" />
                  <div>
                    <p className="font-medium">Response time</p>
                    <p className="text-muted-foreground">
                      Within 24 hours, every business day.
                    </p>
                  </div>
                </li>
                <li className="flex items-start gap-3">
                  <MapPin className="mt-0.5 size-5 shrink-0 text-gold" />
                  <div>
                    <p className="font-medium">Based in</p>
                    <p className="text-muted-foreground">
                      Texas — serving Texas markets directly. Travel for
                      enterprise installs.
                    </p>
                  </div>
                </li>
              </ul>
            </aside>
          </Reveal>
        </div>
      </section>
    </>
  );
}
