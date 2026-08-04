import type { Metadata } from "next";
import Link from "next/link";
import QRCode from "qrcode";
import { siteUrl } from "@/lib/seo";
import { site } from "@/lib/site";
import { USFlag } from "@/components/footer";
import { InstagramIcon, LinkedInIcon } from "@/components/icons/social";

export const metadata: Metadata = {
  // Absolute: the title already leads with the brand — skip the root template.
  title: { absolute: "TrophySim — Spotted at GT World Challenge COTA" },
  description:
    "Custom sim racing rigs — designed, built, calibrated, and installed.",
  robots: { index: false, follow: false },
};

const QR_TARGET = `${siteUrl}/?utm_source=cota&utm_medium=qr&utm_campaign=gtwc-2026`;

export default async function ShowcasePage() {
  const qrSvg = await QRCode.toString(QR_TARGET, {
    type: "svg",
    errorCorrectionLevel: "H",
    margin: 0,
    color: { dark: "#0b0b0b", light: "#00000000" },
  });

  return (
    <main className="relative isolate flex min-h-[calc(100svh-4rem)] flex-col overflow-hidden bg-background text-foreground lg:h-[calc(100svh-4rem)]">
      {/* Atmospheric backdrop — race-car photo with heavy fade so copy stays readable */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-20 scale-[1.15] bg-cover bg-center"
        style={{ backgroundImage: "url(/gal_05.JPG)" }}
      />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 -z-10 bg-background/85 dark:bg-background/80"
      />
      <div className="mx-auto flex w-full max-w-[1600px] flex-1 flex-col gap-6 px-6 py-6 md:px-10 md:py-8 lg:gap-8">
        {/* MAIN — headline left, QR right */}
        <div className="grid flex-1 gap-10 lg:grid-cols-[1.55fr_1fr] lg:gap-16">
          {/* LEFT — 3-row grid so the main headline anchors page-vertical-center */}
          <div className="grid h-full grid-rows-[1fr_auto_1fr] gap-y-5 py-2 lg:gap-y-8 lg:py-6">
            <div className="flex flex-col justify-end gap-4 lg:gap-5">
              <p className="label-spaced text-gold animate-[fade-up_0.7s_cubic-bezier(0.22,1,0.36,1)_both]">
                <span className="mr-2 inline-block size-1.5 -translate-y-[2px] rounded-full bg-gold align-middle" />
                Spotted at GT World Challenge · COTA
              </p>
              <span className="block whitespace-nowrap font-display font-medium italic leading-[0.92] tracking-tight text-[clamp(2rem,7vw,7rem)] animate-[fade-up_0.85s_cubic-bezier(0.22,1,0.36,1)_0.08s_both]">
                Like what you see?
              </span>
            </div>

            <h1 className="mt-2 font-display font-semibold leading-[0.92] tracking-tight text-[clamp(3.5rem,9vw,9rem)] animate-[fade-up_0.85s_cubic-bezier(0.22,1,0.36,1)_0.14s_both] lg:mt-3">
              Drive <WordAccent word="yours" /> next.
            </h1>

            <p className="mt-6 max-w-2xl text-lg text-muted-foreground md:text-xl animate-[fade-up_0.85s_cubic-bezier(0.22,1,0.36,1)_0.22s_both] lg:mt-10">
              Custom sim rigs by the team behind Longhorn Sim Racing.
              Designed, calibrated, and installed in your space — quote to
              handover in weeks, not months.
            </p>
          </div>

          {/* RIGHT — QR card */}
          <div className="flex flex-col items-start gap-5 py-2 lg:py-6 animate-[fade-up_0.85s_cubic-bezier(0.22,1,0.36,1)_0.28s_both]">
            <p className="label-spaced text-gold">
              <span className="mr-2 inline-block size-1.5 -translate-y-[2px] rounded-full bg-gold align-middle" />
              Scan · Get a quote
            </p>
            <h2 className="font-display text-3xl font-semibold leading-[1.05] tracking-tight md:text-4xl lg:text-[2.6rem]">
              Tell us what
              <br />
              you want to <span className="text-gold">drive</span>.
            </h2>

            <div className="relative mt-3 aspect-square w-full max-w-[460px]">
              <CornerBrackets />
              <div
                className="absolute inset-[14px] grid place-items-center rounded-sm bg-white p-5 [&_svg]:h-full [&_svg]:w-full"
                aria-label="QR code linking to trophysim.com"
                dangerouslySetInnerHTML={{ __html: qrSvg }}
              />
            </div>
          </div>
        </div>

        {/* THREE NUMBERED CARDS */}
        <div className="grid gap-10 border-t border-border/40 pt-6 lg:grid-cols-[1.55fr_1fr] lg:gap-16">
          <div className="grid gap-8 sm:grid-cols-3 sm:gap-10">
            <NumberedCard
              num="01"
              title="White-glove from quote to handover."
            >
              Single point of contact. Sourcing, scheduling, install, and
              post-launch tuning — handled.
            </NumberedCard>
            <NumberedCard num="02" title="Calibrated to spec, not vibes.">
              Verified pedal travel, torque curves, FOV math, and brand-correct
              settings on every rig.
            </NumberedCard>
            <NumberedCard num="03" title="Backed local. Tuned local.">
              Built in Austin. If something needs adjustment six months in, you
              call us — not a forum thread.
            </NumberedCard>
          </div>
          <div aria-hidden />
        </div>

        {/* SHOWCASE FOOTER — merged contact strip + legal row */}
        <footer className="border-t border-border/40 pt-5 text-sm">
          <div className="grid gap-5 sm:grid-cols-2 sm:items-start">
            <div>
              <p className="label-spaced text-gold">Contact</p>
              <p className="mt-2 leading-snug">
                <a
                  href={`mailto:${site.email.contact}`}
                  className="font-medium text-foreground underline decoration-gold/50 underline-offset-4 transition-colors hover:text-gold hover:decoration-gold"
                >
                  {site.email.contact}
                </a>
                <span className="text-muted-foreground"> · By appointment</span>
              </p>
              <p className="mt-3 font-display text-base font-semibold tracking-tight">
                Championship standard,{" "}
                <span className="relative inline-block text-gold">
                  delivered
                  <svg
                    aria-hidden
                    viewBox="0 0 100 6"
                    preserveAspectRatio="none"
                    className="absolute -bottom-[0.18em] left-0 right-0 h-[0.18em] w-full overflow-visible"
                  >
                    <path
                      d="M 2 4 Q 50 1 98 4"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      strokeLinecap="round"
                    />
                  </svg>
                </span>
                .
              </p>
            </div>

            <div className="flex flex-col gap-2 text-left sm:items-end sm:text-right">
              <p className="label-spaced text-gold">Find us</p>
              <p className="font-display text-base font-semibold tracking-tight">
                trophysim<span className="text-gold">.com</span>
              </p>
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground sm:justify-end">
                <span className="inline-flex items-center gap-1.5">
                  <InstagramIcon className="size-3.5" />
                  @trophysim
                </span>
                <span aria-hidden className="text-border">·</span>
                <span className="inline-flex items-center gap-1.5">
                  <LinkedInIcon className="size-3.5" />
                  TrophySim Solutions
                </span>
              </div>
            </div>
          </div>

          {/* Legal row */}
          <div className="mt-5 flex flex-col items-start justify-between gap-3 border-t border-border/40 pt-4 text-xs text-muted-foreground sm:flex-row sm:items-center">
            <span>
              © {new Date().getFullYear()} {site.legalName}. All rights
              reserved.
            </span>
            <div className="flex items-center gap-5">
              <Link
                href="/privacy"
                className="transition-colors hover:text-foreground"
              >
                Privacy
              </Link>
              <span className="label-spaced inline-flex items-center gap-2">
                Austin, Texas
                <USFlag className="h-5 w-auto rounded-[1px]" />
              </span>
            </div>
          </div>
        </footer>
      </div>

      <style>{`
        @keyframes fade-up {
          from { opacity: 0; transform: translate3d(0, 14px, 0); }
          to { opacity: 1; transform: translate3d(0, 0, 0); }
        }
        @keyframes draw-stroke {
          from { stroke-dashoffset: 300; }
          to { stroke-dashoffset: 0; }
        }
        .delivered-stroke {
          stroke-dasharray: 300;
          stroke-dashoffset: 300;
          animation: draw-stroke 1.1s 0.7s cubic-bezier(0.22, 1, 0.36, 1) forwards;
        }
      `}</style>
    </main>
  );
}

function NumberedCard({
  num,
  title,
  children,
}: {
  num: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <div className="grid grid-cols-[auto_1fr] items-start gap-x-4">
      <span className="font-display text-xs font-medium uppercase tracking-[0.28em] text-muted-foreground/55">
        {num}
      </span>
      <div className="space-y-1.5">
        <p className="font-display text-base font-semibold tracking-tight">
          {title}
        </p>
        <p className="text-sm leading-snug text-muted-foreground">{children}</p>
      </div>
    </div>
  );
}

function WordAccent({ word }: { word: string }) {
  return (
    <span className="relative inline-block text-gold">
      {word}
      <svg
        aria-hidden
        viewBox="0 0 300 14"
        preserveAspectRatio="none"
        className="absolute left-0 right-0 -bottom-[0.18em] h-[0.18em] w-full overflow-visible"
      >
        <path
          className="delivered-stroke"
          d="M 4 11 Q 150 1 296 11"
          fill="none"
          stroke="currentColor"
          strokeWidth="4"
          strokeLinecap="round"
        />
      </svg>
    </span>
  );
}

function CornerBrackets() {
  const base = "pointer-events-none absolute size-7 border-gold/80";
  return (
    <>
      <span className={`${base} left-0 top-0 border-l-2 border-t-2`} />
      <span className={`${base} right-0 top-0 border-r-2 border-t-2`} />
      <span className={`${base} bottom-0 left-0 border-b-2 border-l-2`} />
      <span className={`${base} bottom-0 right-0 border-b-2 border-r-2`} />
    </>
  );
}
