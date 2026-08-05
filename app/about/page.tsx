import type { Metadata } from "next";
import { Cog, Cpu, Globe, Handshake } from "lucide-react";
import { LinkedInIcon } from "@/components/icons/social";
import { founders } from "@/lib/founders";
import { canonical, jsonLdScript, personJsonLd } from "@/lib/seo";
import { PageHeader } from "@/components/sections/page-header";
import { Reveal } from "@/components/motion/reveal";
import { CtaBand } from "@/components/sections/cta-band";

// Derived from lib/founders.ts (single source of truth) so SERP snippets and
// social cards always match the founder cards below.
const founderNames = new Intl.ListFormat("en-US", {
  style: "long",
  type: "conjunction",
}).format(founders.map((f) => f.name));

const aboutDescription = `TrophySim is built by engineers who race. ${founderNames} founded TrophySim to bring real motorsport rigor to sim racing installation.`;

export const metadata: Metadata = {
  title: "About",
  description: aboutDescription,
  alternates: { canonical: canonical("/about") },
  openGraph: {
    title: "About",
    description: aboutDescription,
    url: canonical("/about"),
  },
};

export default function AboutPage() {
  return (
    <>
      <PageHeader
        eyebrow="About"
        title="Engineers who race."
        intro="TrophySim was founded by three University of Texas engineers who spent more time around real cars and real telemetry than around catalogs and forum threads — and decided sim racing deserved the same standard."
        backgroundImage="/gal_05.JPG"
      />

      <OurStory />
      <Founders />
      <BackedByLSR />
      <Philosophy />
      <CtaBand />
      {founders.map((founder) => (
        <script
          key={founder.id}
          type="application/ld+json"
          dangerouslySetInnerHTML={jsonLdScript(personJsonLd(founder))}
        />
      ))}
    </>
  );
}

function OurStory() {
  return (
    <section className="border-b border-border/60">
      <div className="mx-auto grid max-w-6xl gap-10 px-6 py-24 md:grid-cols-[1fr_2fr]">
        <Reveal>
          <span className="label-spaced text-gold">Our story</span>
        </Reveal>
        <Reveal delay={0.1}>
          <div className="space-y-6 text-lg leading-relaxed text-foreground/90 md:text-xl">
            <p>
              We all came up through Texas&rsquo; collegiate motorsport
              scene. One of us was engineering off-road race vehicles for
              the SAE Baja program. The other two crossed paths at Longhorn
              Sim Racing — one running the tech side while writing
              telemetry pipelines for Formula SAE, the other leading the
              program as president.
            </p>
            <p className="text-muted-foreground">
              Different programs, same problem: every time a friend wanted to
              get into sim racing, they&rsquo;d come back a month later with a
              $5,000 pile of mismatched hardware and a wheel that felt
              wrong. Nobody could tell them why. So we&rsquo;d sit down,
              re-flash firmware, calibrate pedal travel, dial in the FFB
              curve — and watch them light up the first time the rig
              actually felt like a car.
            </p>
            <p className="text-muted-foreground">
              TrophySim is what happened when we realized that fix shouldn&rsquo;t
              require knowing us personally.
            </p>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Founders() {
  return (
    <section className="border-b border-border/60 bg-ivory dark:bg-secondary/30">
      <div className="mx-auto max-w-[84rem] px-6 py-24">
        <Reveal className="max-w-2xl">
          <span className="label-spaced text-gold">The founders</span>
          <h2 className="mt-4 font-display text-4xl font-semibold tracking-tight md:text-5xl">
            Three founders. One garage.
          </h2>
        </Reveal>

        <div className="mt-14 grid gap-6 md:grid-cols-3">
          <Reveal>
            <FounderCard
              icon={Cog}
              name="Mark Yuan"
              role="Co-founder · CEO"
              tags={["Sales & operations", "Client relationships", "Install lead"]}
              body={
                <>
                  Mark is an R&D engineer with the{" "}
                  <BodyLink href="https://longhornbajaracing.com/">
                    Longhorn Baja Racing
                  </BodyLink>{" "}
                  program at UT Austin, where he spends his weekends turning
                  wrenches on the off-road race vehicles the team competes
                  with at the SAE Baja Collegiate Design Series.
                </>
              }
              linkedin="https://www.linkedin.com/in/mark-yuan-6a2310385/"
            />
          </Reveal>
          <Reveal delay={0.1}>
            <FounderCard
              icon={Cpu}
              name="Gray Marshall"
              role="Co-founder · CTO"
              tags={["Software", "Infrastructure", "Calibration"]}
              body={
                <>
                  Gray writes telemetry software for the{" "}
                  <BodyLink href="https://www.longhornracing.org/">
                    Longhorn Racing
                  </BodyLink>{" "}
                  Formula SAE EV team, serves as CTO of{" "}
                  <BodyLink href="https://www.longhornsimracing.org/">
                    Longhorn Sim Racing
                  </BodyLink>
                  , and is the founder of{" "}
                  <BodyLink href="https://www.pitlanesystems.com/">
                    PitLane Systems
                  </BodyLink>
                  . He owns TrophySim&rsquo;s technical infrastructure end to
                  end — the calibration pipelines, the install tooling, the
                  website you&rsquo;re reading.
                </>
              }
              linkedin="https://www.linkedin.com/in/graymarshall/"
              website="https://www.graymarshall.dev/"
            />
          </Reveal>
          <Reveal delay={0.2}>
            <FounderCard
              icon={Handshake}
              name="Dylan Foley"
              role="Co-founder · CDO"
              tags={["Business development", "Partnerships", "Strategy"]}
              body={
                <>
                  Dylan is the president of{" "}
                  <BodyLink href="https://www.longhornsimracing.org/">
                    Longhorn Sim Racing
                  </BodyLink>{" "}
                  and a former Pulsed Power Systems R&D intern at{" "}
                  <BodyLink href="https://www.sandia.gov/">
                    Sandia National Laboratories
                  </BodyLink>
                  . As CDO he runs business development at TrophySim —
                  cultivating partnerships, shaping commercial strategy, and
                  driving the company&rsquo;s growth into new markets.
                </>
              }
              linkedin="https://www.linkedin.com/in/dylanwfoley/"
            />
          </Reveal>
        </div>
      </div>
    </section>
  );
}

function BodyLink({
  href,
  children,
}: {
  href: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="font-medium text-foreground underline decoration-gold/50 underline-offset-4 transition-colors hover:text-gold hover:decoration-gold"
    >
      {children}
    </a>
  );
}

function FounderCard({
  icon: Icon,
  name,
  role,
  tags,
  body,
  linkedin,
  website,
}: {
  icon: typeof Cog;
  name: string;
  role: string;
  tags: string[];
  body: React.ReactNode;
  linkedin?: string;
  website?: string;
}) {
  return (
    <article className="relative flex h-full flex-col rounded-sm border border-border/70 border-l-2 border-l-gold bg-card p-8">
      <div className="flex items-start justify-between">
        <div>
          <h3 className="font-display text-3xl font-semibold tracking-tight">
            {name}
          </h3>
          <p className="mt-1 text-sm font-medium text-gold">{role}</p>
        </div>
        <div className="flex size-12 shrink-0 items-center justify-center rounded-sm bg-gold/10 text-gold">
          <Icon className="size-6" />
        </div>
      </div>
      <ul className="mt-6 flex flex-wrap gap-2">
        {tags.map((t) => (
          <li
            key={t}
            className="rounded-sm border border-border/70 px-2.5 py-1 text-xs uppercase tracking-[0.12em] text-muted-foreground"
          >
            {t}
          </li>
        ))}
      </ul>
      <p className="mt-6 text-base leading-relaxed text-muted-foreground">
        {body}
      </p>
      {(linkedin || website) && (
        <div className="mt-6 flex flex-wrap gap-x-6 gap-y-3">
          {linkedin && (
            <a
              href={linkedin}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-2 text-sm font-medium uppercase tracking-[0.12em] text-foreground/70 transition-colors hover:text-gold"
            >
              <LinkedInIcon className="size-4" />
              LinkedIn
              <span className="inline-block h-px w-6 bg-current transition-all group-hover:w-10" />
            </a>
          )}
          {website && (
            <a
              href={website}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex items-center gap-2 text-sm font-medium uppercase tracking-[0.12em] text-foreground/70 transition-colors hover:text-gold"
            >
              <Globe className="size-4" />
              Personal site
              <span className="inline-block h-px w-6 bg-current transition-all group-hover:w-10" />
            </a>
          )}
        </div>
      )}
    </article>
  );
}

function BackedByLSR() {
  return (
    <section className="border-b border-border/60">
      <div className="mx-auto max-w-6xl px-6 py-24">
        <Reveal>
          <div className="rounded-sm border border-border/70 border-b-2 border-b-gold bg-card p-10 md:p-14">
            <div className="grid items-center gap-10 md:grid-cols-[1fr_auto]">
              <div>
                <span className="label-spaced text-gold">The bench</span>
                <h2 className="mt-4 font-display text-4xl font-semibold tracking-tight md:text-5xl">
                  Backed by the Longhorn Sim Racing team.
                </h2>
                <p className="mt-6 max-w-3xl text-lg text-muted-foreground">
                  TrophySim isn&rsquo;t just three people. For multi-rig
                  installs and larger jobs, we draw on the trusted bench of
                  officers and members at{" "}
                  <BodyLink href="https://www.longhornsimracing.org/">
                    Longhorn Sim Racing
                  </BodyLink>{" "}
                  — engineers, drivers, and builders who already know the
                  hardware, the software, and what a rig is supposed to feel
                  like. Every TrophySim install is staffed by people
                  we&rsquo;d put in our own seat.
                </p>
              </div>
              <a
                href="https://www.longhornsimracing.org/"
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Longhorn Sim Racing"
                className="order-first shrink-0 justify-self-start transition-transform hover:scale-105 md:order-none"
              >
                <img
                  src="/lsr-logo.png"
                  alt="Longhorn Sim Racing"
                  width={566}
                  height={566}
                  loading="lazy"
                  className="size-28 invert dark:invert-0 md:size-40 lg:size-48"
                />
              </a>
            </div>
          </div>
        </Reveal>
      </div>
    </section>
  );
}

function Philosophy() {
  return (
    <section className="border-b border-border/60">
      <div className="mx-auto max-w-6xl px-6 py-24">
        <Reveal className="max-w-2xl">
          <span className="label-spaced text-gold">Why we built it</span>
          <h2 className="mt-4 font-display text-4xl font-semibold tracking-tight md:text-5xl">
            Sim racing, done the way it should&rsquo;ve been from the start.
          </h2>
        </Reveal>

        <div className="mt-12 grid gap-10 md:grid-cols-2">
          <Reveal>
            <p className="text-lg leading-relaxed text-muted-foreground">
              We&rsquo;ve watched friends drop thousands on hardware and zero
              on calibration. We&rsquo;ve seen venues spec consumer-grade rigs
              that wear out in six months under public use. We&rsquo;ve
              watched people give up on sim racing because their first setup
              felt wrong — and they didn&rsquo;t know it was the firmware,
              not them.
            </p>
          </Reveal>
          <Reveal delay={0.1}>
            <p className="text-lg leading-relaxed text-muted-foreground">
              Sim racing — done right — is one of the most precise,
              mechanical, satisfying experiences a driver can have. The
              difference between a good install and a great one is the
              difference between someone who builds rigs because they were
              told to and someone who builds rigs because they race.
            </p>
          </Reveal>
        </div>

        <Reveal delay={0.2} className="mt-14 max-w-3xl">
          <p className="font-display text-2xl font-medium leading-snug text-foreground md:text-3xl">
            Every TrophySim build is a rig we&rsquo;d be proud to drive
            ourselves — because, often enough, we are.
          </p>
        </Reveal>
      </div>
    </section>
  );
}
