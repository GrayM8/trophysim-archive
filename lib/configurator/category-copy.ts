import type { SpecValues } from "./types";

/**
 * Category buying-guide copy for the indexable /parts surfaces.
 *
 * Single source of truth (CLAUDE.md): this prose renders as visible content
 * on /parts/[category] and feeds page metadata — never fork it into schemas
 * or components. Facts here are general-market truths expressed in the same
 * spec vocabulary as lib/configurator/specs.ts (drive types, load cells,
 * ecosystems, torque ratings); no product-specific or statistical claims.
 */

export type CategoryCopy = {
  /** H2 above the intro prose on the category page. */
  heading: string;
  /** 2–3 paragraphs of buying guidance (~150–220 words total). */
  intro: string[];
};

export const CATEGORY_COPY: Record<string, CategoryCopy> = {
  wheelbase: {
    heading: "How to choose a direct drive wheelbase",
    intro: [
      "The wheelbase is the component the whole rig is built around — it turns the sim's physics into torque at the rim, and its quality decides how much of the track you actually feel. Gear-driven bases are the entry point, compact and affordable but with mechanical lash that blurs detail. Belt drives smooth that out. Direct drive — a motor coupled straight to the wheel shaft — is now the standard, from compact 5 Nm units to 20 Nm+ flagships, and it's where slip angle, weight transfer, and kerb strikes stop being approximations.",
      "Treat peak torque as headroom, not a target: 5–8 Nm is genuinely quick, 8–15 Nm adds fidelity at low forces, and beyond 15 Nm you need a rigid, hard-mounted cockpit to match. The ecosystem spec matters just as much — it determines which wheels physically attach, whether through a proprietary quick release or a universal 50.8/70 mm hub. Console racers should read licensing closely: PlayStation support requires certified hardware on both the base and wheel side, while on some ecosystems Xbox support comes from the wheel rather than the base.",
      "Before you commit, confirm the mounting pattern (front, top, or side) matches your rig and that the rig's torque rating covers the base. The builder cross-checks all of it automatically — and TrophySim will deliver any base here installed, wired, and force-feedback calibrated per title.",
    ],
  },
  wheel: {
    heading: "How to choose a sim racing wheel",
    intro: [
      "The wheel is your contact patch with the sim, and shape should follow discipline. Round and D-shape rims suit road cars, rally, and drifting, where you hand-over-hand through big rotation. GT wheels add paddle clusters and button real estate for endurance work. Formula wheels run smaller and flat-topped, built for quick hands and a few hundred degrees of rotation. Diameter follows the same logic — larger rims slow the steering and feel road-car natural; smaller rims sharpen response.",
      "Compatibility lives here more than anywhere else in a build. A wheel must share an ecosystem with its base, arrive via a quick-release adapter, or — if it's a universal 50.8/70 mm bolt-pattern rim — mount through a hub. Console licensing rides on the wheel too: on some ecosystems, Xbox support is granted by the wheel, not the base. Built-in displays and rev LEDs put shift points and telemetry where you're already looking.",
      "Every wheel in this catalog lists the ecosystem spec that decides fit, and the builder flags mismatches before you buy. TrophySim installs include wheel mounting, rotation, and button mapping set up per discipline.",
    ],
  },
  pedals: {
    heading: "How to choose sim racing pedals",
    intro: [
      "No component moves lap time like pedals. Braking consistency is where drivers gain or lose the most, and the brake's sensing technology defines it. Entry sets read pedal travel through potentiometers — you brake by position. A load cell brake reads force instead, so you brake by muscle memory against real resistance, repeatable lap after lap. High-end hydraulic systems push further with genuine pressure-based feel.",
      "Two pedals cover modern GT and formula racing; add a third if you want a clutch for H-pattern gearboxes and classics. Connection is the quiet compatibility trap: USB pedals plug straight into a PC and work with any wheelbase, while base-connected sets plug into a same-brand base — usually the cleaner route on console. If you go the base route, the ecosystem spec has to match.",
      "A strong load cell brake also demands solid mounting — a baseplate or front-mount on a rigid rig, not carpet and desk legs. TrophySim installs include brake calibration matched to your leg strength rather than the factory default curve.",
    ],
  },
  "pedal-addon": {
    heading: "Choosing pedal add-ons",
    intro: [
      "Add-ons extract more from a pedal set you already like, usually for a fraction of the cost of upgrading. Dampers add hydraulic resistance so the throttle and brake move with the weighted, controlled feel of a real car instead of a spring. Brake performance kits swap springs and elastomers to reshape the force curve — stiffer, more progressive, or higher maximum load as your braking technique matures.",
      "Haptic kits mount small transducers directly to the pedals, turning lock-up, ABS, and wheelspin into vibration you feel through your feet rather than cues you have to see. Baseplates and heel rests fix geometry and comfort — unglamorous changes with an outsized effect on consistency across a long stint.",
      "The one spec that decides everything here is fitment: each add-on lists the pedal brand it's built for, and 'universal' parts fit any set. TrophySim fits performance kits and recalibrates the pedals after every hardware change, so the brake curve still matches the driver.",
    ],
  },
  cockpit: {
    heading: "How to choose a sim racing cockpit",
    intro: [
      "The cockpit is the chassis of the build, and stiffness is the whole game — any flex between wheel and pedals turns crisp force feedback into wobble. Aluminum profile rigs are the modular standard: extremely rigid, endlessly adjustable, and expandable as the rig grows. Tube-frame cockpits trade some of that adjustability for faster assembly and a cleaner look. Stands and desk mounts get you racing in an apartment footprint, with honest limits under strong force feedback.",
      "Match the rig's torque rating to your wheelbase — a high-torque direct drive on a light stand shakes itself, and you, out of precision. Check the wheelbase mounting spec too: front-, top-, and side-mount bases each need the corresponding hardware on the rig. Some cockpits include a seat and monitor mount, others assume you'll add your own; the specs here flag both.",
      "A cockpit is also the most labor-intensive purchase in sim racing. TrophySim assembles and installs complete rigs with seat, wheel, and pedal geometry set to your body before we leave.",
    ],
  },
  seat: {
    heading: "Choosing a sim racing seat",
    intro: [
      "Seat choice is posture choice. GT seats hold the upright, heels-down position that suits most road and GT racing — and most bodies over long sessions. Formula seats recline you into a legs-up, single-seater layout that pairs naturally with formula rigs. Hybrids split the difference, and an office-style seat keeps a shared or work-adjacent rig practical at the cost of lateral hold.",
      "A fixed-back bucket does more than look the part: it braces your torso under hard load cell braking so your inputs stay precise when the forces build. Check side-mount compatibility — aluminum profile rigs typically mount seats through side brackets — and whether you need recline for a rig the whole household uses. Shell sizing is personal; shoulder and hip room vary widely between seats that look identical in photos.",
      "Seat position is half of rig ergonomics, which is why TrophySim installs set seat height, angle, and distance as part of the overall geometry — the difference between sitting at a rig and sitting in one.",
    ],
  },
  display: {
    heading: "Choosing a sim racing display",
    intro: [
      "Displays decide how much of the racetrack you can actually see. A single monitor is the simplest, sharpest option. An ultrawide adds peripheral vision over one cable. Triple monitors wrap genuine side windows around you and remain the field-of-view-correct standard for serious screen racing — you look into the apex instead of at it. A TV suits living-room console builds where distance and seating are fixed.",
      "Balance size, resolution, and refresh rate against the hardware driving them. Triples at high resolution are a serious GPU workload, and in racing a high refresh rate does more for your sense of speed and car control than resolution alone. Screen size only translates to realism when viewing distance and in-game FOV are set to match — which is also what makes braking markers arrive at real-world speed.",
      "TrophySim installs include FOV calculation and physical screen alignment, so the view out of the windshield matches the geometry your brain expects.",
    ],
  },
  "monitor-mount": {
    heading: "Choosing a monitor mount",
    intro: [
      "A monitor mount decides whether your screens stay planted once the racing gets physical. Freestanding mounts isolate the displays from the rig entirely — the right call when haptics are hammering the chassis or you want zero shake in the picture. Integrated mounts bolt to the rig itself, keeping the screens fixed relative to your eyes; on a motion platform, that's what keeps the view moving with you.",
      "Three specs do the deciding: how many screens the mount supports (singles versus triples), the maximum screen size it's rated for, and the VESA pattern on the back of your displays. Triple mounts additionally need enough width and angle adjustment to wrap the side screens correctly — the angle is a function of your seating distance, not taste.",
      "TrophySim aligns monitor arrays to the driver's eye point during installation — distance, height, and wrap angle measured and set, not eyeballed.",
    ],
  },
  vr: {
    heading: "Choosing a VR headset for sim racing",
    intro: [
      "VR trades monitor hardware for total immersion: real depth perception, natural head-checks into the mirror, and a sense of speed no flat screen matches. Per-eye resolution is the clarity spec — it decides whether a distant braking board reads sharp or smeared. Refresh rate governs smoothness and comfort over long stints, and a wider horizontal field of view fills more of your natural vision.",
      "Tracking type matters less on a fixed rig than in room-scale games — inside-out tracking is self-contained and simple, while base-station systems add precision at the cost of mounted sensors. Connection is the practical divide: a DisplayPort tether delivers uncompressed frames, wireless buys freedom and accepts compression. Whichever you choose, budget GPU headroom — VR renders every frame twice and punishes dips harder than any monitor.",
      "TrophySim installs cover headset setup, cable routing, and per-title tuning, so frame rates hold where VR needs them most.",
    ],
  },
  shifter: {
    heading: "Choosing a shifter",
    intro: [
      "A shifter turns gear changes back into a physical act. H-pattern units suit classics, road cars, and drifting — anywhere heel-toe downshifts and a real gate are part of the craft. Sequential shifters match the pull-push rhythm of rally and modern race cars. Convertible units switch between both patterns, which makes them the flexible pick for drivers who rotate disciplines.",
      "Connection follows the same split as pedals: USB shifters plug straight into a PC and work with any hardware, while base-connected shifters plug into a same-brand wheelbase — check the ecosystem spec — and are usually the cleaner route on console. Mounting is the underrated spec: aggressive shifts put real force through the mount, so plan for a rigid side mount on the rig rather than a desk clamp.",
      "TrophySim installs position the shifter to your natural reach and map it per title, so your hand falls where the lever is.",
    ],
  },
  handbrake: {
    heading: "Choosing a handbrake",
    intro: [
      "For drift and rally builds a handbrake isn't an accessory — rotating the car on entry is the discipline. The sensing technology defines the feel: entry-level units read lever position through a potentiometer, while load cell handbrakes read the force you apply, giving progressive resistance and repeatable partial pulls when you're trimming a slide rather than yanking the car sideways.",
      "USB handbrakes connect straight to a PC and work with any setup; base-connected units plug into a same-brand wheelbase, so the ecosystem spec has to match. Then think hard about mounting: a handbrake takes hard, repeated pulls at an awkward angle, and it needs rigid mounting at something close to real-car height to be usable mid-corner.",
      "TrophySim mounts and calibrates handbrakes as part of rally and drift rig installs — positioned for your reach, with the input curve set to the discipline.",
    ],
  },
  "button-box": {
    heading: "Choosing a button box",
    intro: [
      "A button box moves the controls a wheel can't hold — brake bias, traction control, pit limiter, wipers, ignition — onto physical switches, rotaries, and encoders. Endurance and GT drivers lean on them hardest, adjusting the car continuously across a stint without reaching for a keyboard, and the muscle memory of a real switch beats a menu every time.",
      "Input count is the working spec: tally what you actually adjust mid-race and leave growth room. USB boxes are plug-and-play on PC; wireless units trade the cable for battery management. Mounting ranges from chassis rails and desks to wheel-mounted plates and handheld boxes — pick the spot your hand can find without looking. Built-in displays add telemetry and dash functions to the same footprint.",
      "TrophySim wires, mounts, and maps button boxes per title as part of any install, labeled and positioned so the layout makes sense at speed.",
    ],
  },
  haptics: {
    heading: "Choosing haptics and tactile feedback",
    intro: [
      "Haptics turn telemetry into physical sensation: kerb strikes, gear shifts, ABS pulses, and road texture arriving through the chassis instead of the speakers. Bass shakers deliver low-frequency weight and rumble; tactile transducers respond faster with more precise, detailed effects; multi-unit kits place transducers around the rig so effects have location — a kerb under the left front feels like a kerb under the left front.",
      "Three specs carry the decision: power handling, the number of transducers included, and amplification — most transducers need an external amplifier, so check the amplifier-included spec before you buy. Mounting location shapes what you feel: seat for body cues, pedal plate for surface texture underfoot, chassis for everything at once. Decouple the rig properly and the effects stay in the build instead of traveling through the floor.",
      "TrophySim handles the wiring, amplifier setup, and per-channel tuning on every haptics install — the part of tactile that's genuinely fiddly to get right.",
    ],
  },
  motion: {
    heading: "Choosing a motion system",
    intro: [
      "Motion is the deepest immersion upgrade in sim racing — the point where your inner ear finally agrees with your eyes. Seat movers tilt the driver relative to the rig and are the most compact entry. Full actuator platforms move the entire cockpit for the most coherent effect. Traction-loss systems add rear-end yaw for slides, and integrated motion cockpits build the actuators into the chassis itself.",
      "Degrees of freedom (2 through 6) define which forces the system can represent; actuator travel sets how much of each it can express; payload has to cover you plus everything mounted to the moving mass. Motion also carries real practical demands — floor space, power, and per-title software tuning — and it changes the monitor-mount question, since screens either move with you or stay planted.",
      "This is the category where professional installation earns its keep. TrophySim commissions motion systems end to end: assembly, wiring, safety checks, and motion-profile tuning per title.",
    ],
  },
  compute: {
    heading: "Choosing a PC or console for sim racing",
    intro: [
      "The machine running the sim sets the ceiling for everything downstream of it. Modern sims lean on the CPU for physics and big grids, and on the GPU for resolution — a triple-screen or VR rig multiplies the rendering load well past a single monitor. The triple-ready flag in our specs marks machines with the GPU headroom to drive three 1440p screens comfortably in modern titles.",
      "Consoles are the simpler path: a PS5 or Xbox runs the major racing titles with near-zero setup. The catch is hardware licensing — your wheelbase and wheel must carry the right certification for the platform, which is exactly what the builder checks when you mix console and hardware choices. A PC asks more of you and returns the full sim catalog, mods, triple-screen support, and the telemetry ecosystem.",
      "TrophySim specs and builds sim PCs sized to the displays they'll drive, delivered installed and configured alongside the rig.",
    ],
  },
  adapter: {
    heading: "Choosing adapters and hubs",
    intro: [
      "Adapters are how cross-brand builds happen. Quick-release adapters mount one ecosystem's wheel on another ecosystem's base. Wheel hubs give a universal 50.8/70 mm bolt-pattern rim — including real steering wheels — a home on a branded base. USB conversions run base-connected pedals or shifters straight into a PC, freeing good hardware from the wheelbase it shipped with.",
      "Read both sides of the spec: the device side is the brand of the wheel or pedals you own, the base side is the wheelbase it needs to meet. On high-torque direct drive bases, confirm a quick-release adapter is rated for the torque involved — any flex or slop at the QR arrives directly in your hands as lost detail.",
      "You rarely need to work this out yourself: pick parts from different ecosystems in the builder and it flags whether an adapter in this catalog resolves the conflict. TrophySim handles adapter fitting on every cross-brand install.",
    ],
  },
  accessory: {
    heading: "Choosing sim racing accessories",
    intro: [
      "The last ten percent of a build is what makes it livable. Wind kits drive speed-linked airflow that adds a genuine sensation of pace — one of the cheapest immersion upgrades per dollar. Keyboard trays keep setup screens and league chats reachable without leaving the seat. Caster kits make a heavy rig movable across a room, and cable management is the difference between a rig and a hazard.",
      "Most accessories are universal by design, but check the connection spec — powered items need USB or wall power routed somewhere tidy, which is worth planning before the rig is fully assembled rather than after.",
      "On TrophySim installs this category is standard practice, not an afterthought: cables loomed and hidden, trays and mounts positioned to your reach, everything where your hands expect it.",
    ],
  },
};

/**
 * Static adjacency map for the "Related categories" links on category pages —
 * cheap internal linking between naturally co-shopped categories.
 */
export const RELATED_CATEGORIES: Record<string, string[]> = {
  wheelbase: ["wheel", "pedals", "cockpit", "adapter"],
  wheel: ["wheelbase", "adapter", "button-box"],
  pedals: ["pedal-addon", "wheelbase", "cockpit"],
  "pedal-addon": ["pedals", "haptics"],
  cockpit: ["seat", "wheelbase", "monitor-mount", "accessory"],
  seat: ["cockpit", "motion", "haptics"],
  display: ["monitor-mount", "compute", "vr"],
  "monitor-mount": ["display", "cockpit"],
  vr: ["compute", "display"],
  shifter: ["handbrake", "button-box", "wheelbase"],
  handbrake: ["shifter", "pedals"],
  "button-box": ["wheel", "shifter"],
  haptics: ["seat", "pedal-addon", "motion"],
  motion: ["cockpit", "haptics", "seat"],
  compute: ["display", "vr"],
  adapter: ["wheelbase", "wheel", "pedals"],
  accessory: ["cockpit", "button-box", "haptics"],
};

/** Intro prose for the /parts all-parts hub (rendered below the table). */
export const ALL_PARTS_INTRO: string[] = [
  "This is the complete TrophySim catalog — every wheelbase, steering wheel, pedal set, cockpit, display, and accessory we track, in one sortable table. Prices are manufacturer MSRPs, with vendor offers shown where we track them; ratings come from TrophySim and the community; and every row links through to full specifications, price history, and reviews.",
  "Use it as a research tool or a starting grid: add any part to the builder and the compatibility engine checks ecosystems, mounting, console licensing, and torque ratings as you go. And if you'd rather skip the box pile entirely, every part here is something TrophySim sources, installs, and calibrates as a finished rig.",
];

/** "How it works" prose for /builder (rendered below the build tool). */
export const BUILDER_INTRO: string[] = [
  "The configurator works like a race engineer looking over your shoulder. As you add parts it cross-checks wheel-to-base ecosystems and quick-release fit, pedal and shifter connections, cockpit mounting patterns and torque ratings, and PlayStation and Xbox licensing — surfacing hard incompatibilities, warnings, and notes before you've spent a dollar. When two brands won't talk to each other, it suggests the adapter that bridges them.",
  "Builds save to a shareable link, can publish to the community gallery, and attach automatically when you request a quote — so the rig TrophySim sources, assembles, and calibrates is exactly the one you specced.",
];

/**
 * Lowercase a category name for mid-sentence use, preserving acronyms and
 * mixed-case tokens ("VR Headsets" → "VR headsets", "PCs & Consoles" →
 * "PCs & consoles", "Pedal Add-ons" → "pedal add-ons").
 */
export function lowercaseCategoryName(name: string): string {
  return name
    .split(" ")
    .map((word) => (/^[A-Z][a-z-]+$/.test(word) ? word.toLowerCase() : word))
    .join(" ");
}

/** Title-case category phrases for product page titles. */
const TITLE_PHRASES: Record<string, string> = {
  wheelbase: "Wheelbase",
  wheel: "Steering Wheel",
  pedals: "Pedal Set",
  "pedal-addon": "Pedal Add-on",
  cockpit: "Sim Racing Cockpit",
  seat: "Sim Racing Seat",
  display: "Racing Display",
  "monitor-mount": "Monitor Mount",
  vr: "VR Headset",
  shifter: "Shifter",
  handbrake: "Handbrake",
  "button-box": "Button Box",
  haptics: "Haptic Unit",
  motion: "Motion System",
  compute: "PC / Console",
  adapter: "Adapter",
  accessory: "Accessory",
};

/**
 * Category phrase for a product's <title> — sharpened by load-bearing specs
 * where they exist ("Fanatec CSL DD — Direct Drive Wheelbase"). Falls back to
 * the category singular for admin-created categories.
 */
export function productCategoryPhrase(
  categoryId: string,
  specs: SpecValues,
  singular: string,
): string {
  if (categoryId === "wheelbase") {
    const drive = specs.driveType;
    if (drive === "direct-drive") return "Direct Drive Wheelbase";
    if (drive === "belt") return "Belt-Driven Wheelbase";
    if (drive === "gear") return "Gear-Driven Wheelbase";
  }
  if (categoryId === "pedals" && specs.loadCell === true) {
    return "Load Cell Pedals";
  }
  if (categoryId === "wheel") {
    const shape = specs.shape;
    if (shape === "formula") return "Formula Steering Wheel";
    if (shape === "gt") return "GT Steering Wheel";
  }
  return TITLE_PHRASES[categoryId] ?? singular;
}
