import { createFileRoute, Link } from "@tanstack/react-router";
import {
  Ticket,
  Radio,
  ShieldCheck,
  Zap,
  IndianRupee,
  TrainFront,
  ArrowRight,
  Percent,
} from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { SearchCard } from "@/components/search-card";
import { RecentSearches } from "@/components/recent-searches";
import { STATIONS } from "@/lib/rail-data";
import vandeBharatBanner from "@/assets/vande-bharat-banner.jpg";
import trainRajdhani from "@/assets/train-rajdhani.jpg";
import trainGhats from "@/assets/train-ghats.jpg";
import trainToy from "@/assets/train-toy.jpg";

const GALLERY = [
  {
    src: trainRajdhani,
    title: "Rajdhani Express",
    desc: "Premium overnight links to the capital",
    alt: "Red and white Indian Railways Rajdhani Express locomotive at a busy platform",
  },
  {
    src: trainGhats,
    title: "Western Ghats run",
    desc: "Viaducts and monsoon-green valleys",
    alt: "Blue Indian Railways express train crossing a stone arch viaduct in the green Western Ghats",
  },
  {
    src: trainToy,
    title: "Darjeeling toy train",
    desc: "UNESCO heritage narrow gauge",
    alt: "Blue Darjeeling Himalayan Railway steam toy train on a hill track with snow peaks behind",
  },
];

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Rayl — Book Indian Railways Tickets Faster" },
      {
        name: "description",
        content:
          "Search trains, check seat availability, PNR status and live running across Indian Railways in one clean, fast interface.",
      },
      { property: "og:title", content: "Rayl — Book Indian Railways Tickets Faster" },
      {
        property: "og:description",
        content:
          "Train search, seat availability, PNR status and live running — clean, fast and mobile-first.",
      },
    ],
  }),
  component: Home,
});

const POPULAR = [
  { from: "NDLS", to: "CSMT", label: "Delhi → Mumbai", trains: 42, fare: 745 },
  { from: "MAS", to: "SBC", label: "Chennai → Bengaluru", trains: 31, fare: 385 },
  { from: "HWH", to: "NDLS", label: "Kolkata → Delhi", trains: 27, fare: 810 },
  { from: "PUNE", to: "SC", label: "Pune → Hyderabad", trains: 18, fare: 520 },
  { from: "ADI", to: "JP", label: "Ahmedabad → Jaipur", trains: 15, fare: 340 },
  { from: "LKO", to: "PNBE", label: "Lucknow → Patna", trains: 22, fare: 295 },
];

const FEATURES = [
  {
    icon: Zap,
    title: "Tatkal in one tap",
    body: "Pre-filled passenger lists and a single-screen checkout built for the 10 AM rush.",
  },
  {
    icon: Percent,
    title: "Confirmation odds",
    body: "Every waitlist shows a clear chance-of-confirmation instead of a cryptic code.",
  },
  {
    icon: ShieldCheck,
    title: "Refunds you can track",
    body: "Cancellation charges and refund timelines shown before you confirm, not after.",
  },
];

function Home() {
  return (
    <div className="min-h-screen">
      <SiteHeader />

      <main id="main-content">
        <section className="rail-hero relative overflow-hidden" aria-labelledby="hero-heading">
          <div className="mx-auto max-w-6xl px-4 pb-16 pt-14 sm:pt-20">
            <div className="max-w-2xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-medium">
                <TrainFront className="size-3.5" aria-hidden="true" /> 13,000+ trains · 7,000+
                stations
              </span>
              <h1
                id="hero-heading"
                className="mt-5 font-display text-4xl font-bold leading-[1.05] sm:text-6xl"
              >
                Indian Railways,
                <br />
                without the queue.
              </h1>
              <p className="mt-4 max-w-xl text-base opacity-90">
                Search trains, read seat availability at a glance and check PNR status — all in one
                fast, uncluttered place.
              </p>
            </div>

            <div className="mt-10">
              <SearchCard />
              <RecentSearches />
            </div>

            <div className="mt-6 grid gap-3 sm:grid-cols-3">
              {[
                { to: "/pnr", icon: Ticket, label: "PNR status", desc: "Coach & berth details" },
                { to: "/live", icon: Radio, label: "Live status", desc: "Delays & platforms" },
                {
                  to: "/trains",
                  icon: TrainFront,
                  label: "All trains",
                  desc: "Between any stations",
                },
              ].map((q) => (
                <Link
                  key={q.to}
                  to={q.to}
                  search={{}}
                  className="flex min-h-11 items-center gap-3 rounded-xl border border-white/15 bg-white/10 p-4 transition-colors hover:bg-white/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
                >
                  <q.icon className="size-5" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold">{q.label}</p>
                    <p className="text-xs opacity-80">{q.desc}</p>
                  </div>
                  <ArrowRight className="ml-auto size-4 opacity-70" aria-hidden="true" />
                </Link>
              ))}
            </div>
          </div>
        </section>

        <div className="mx-auto max-w-6xl px-4">
          <section className="py-14" aria-labelledby="popular-heading">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h2 id="popular-heading" className="text-2xl font-bold">
                  Popular routes
                </h2>
                <p className="mt-1 text-sm text-muted-foreground">
                  Most searched journeys this week.
                </p>
              </div>
            </div>
            <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {POPULAR.map((r) => (
                <Link
                  key={r.label}
                  to="/trains"
                  search={{ from: r.from, to: r.to }}
                  aria-label={`Search trains ${r.label}, from ${r.fare} rupees`}
                  className="card-lift rounded-2xl border border-border bg-card p-5 shadow-rail focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                >
                  <p className="font-display text-lg font-semibold">{r.label}</p>
                  <p className="mt-1 text-sm text-muted-foreground">{r.trains} trains daily</p>
                  <p className="mt-4 inline-flex items-center text-sm font-medium">
                    From&nbsp;
                    <IndianRupee className="size-3.5" aria-hidden="true" />
                    {r.fare}
                    <ArrowRight className="ml-2 size-4 text-accent" aria-hidden="true" />
                  </p>
                </Link>
              ))}
            </div>
          </section>

          <section
            className="rounded-3xl border border-border bg-card p-8 shadow-rail sm:p-10"
            aria-labelledby="features-heading"
          >
            <h2 id="features-heading" className="text-2xl font-bold">
              Built for the way India books
            </h2>
            <div className="mt-8 grid gap-8 sm:grid-cols-3">
              {FEATURES.map((f) => (
                <div key={f.title}>
                  <span className="inline-flex size-11 items-center justify-center rounded-xl bg-accent/15 text-accent-foreground">
                    <f.icon className="size-5" aria-hidden="true" />
                  </span>
                  <h3 className="mt-4 text-base font-semibold">{f.title}</h3>
                  <p className="mt-1.5 text-sm text-muted-foreground">{f.body}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="mt-10" aria-label="Vande Bharat express">
            <div className="relative overflow-hidden rounded-3xl border border-border shadow-rail">
              <img
                src={vandeBharatBanner}
                alt="Saffron and white Vande Bharat express train speeding through the Indian countryside at sunset"
                loading="lazy"
                decoding="async"
                width={1920}
                height={720}
                className="h-[22rem] w-full object-cover object-[70%_center] sm:h-72 sm:object-center md:h-80 lg:h-96"
              />
              <div className="banner-scrim absolute inset-0 flex items-end p-5 sm:p-8">
                <div className="max-w-lg">
                  <p className="text-xs font-semibold uppercase tracking-widest text-accent">
                    Vande Bharat
                  </p>
                  <h2 className="mt-1 font-display text-xl font-bold sm:text-2xl md:text-3xl">
                    Semi-high speed, made in India
                  </h2>
                  <p className="mt-2 text-sm opacity-90">
                    Chair car comfort at up to 160 km/h — now on 100+ routes across the country.
                  </p>
                </div>
              </div>
            </div>

            <ul className="mt-4 grid gap-4 sm:grid-cols-3">
              {GALLERY.map((g) => (
                <li
                  key={g.title}
                  className="relative overflow-hidden rounded-2xl border border-border shadow-rail"
                >
                  <img
                    src={g.src}
                    alt={g.alt}
                    loading="lazy"
                    decoding="async"
                    width={1024}
                    height={768}
                    className="h-44 w-full object-cover sm:h-40 md:h-48"
                  />
                  <div className="banner-scrim absolute inset-0 flex items-end p-4">
                    <div className="min-w-0">
                      <p className="text-sm font-semibold">{g.title}</p>
                      <p className="text-xs opacity-85">{g.desc}</p>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="py-14" aria-labelledby="stations-heading">
            <h2 id="stations-heading" className="text-2xl font-bold">
              Major stations
            </h2>
            <ul className="mt-5 flex flex-wrap gap-2">
              {STATIONS.map((s) => (
                <li key={s.code}>
                  <Link
                    to="/trains"
                    search={{ from: s.code }}
                    aria-label={`Find trains departing from ${s.name}`}
                    className="inline-flex min-h-11 items-center rounded-full border border-border bg-card px-4 py-2 text-sm transition-colors hover:border-accent hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    {s.name}{" "}
                    <span className="ml-1 font-mono text-xs text-muted-foreground">{s.code}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </section>
        </div>
      </main>

      <SiteFooter />
    </div>
  );
}
