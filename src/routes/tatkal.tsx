import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import { Clock, Info, Timer, TrainFront, Zap } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { StationCombobox } from "@/components/station-combobox";
import {
  CLASS_LABELS,
  formatDuration,
  searchTrains,
  stationLabel,
  type ClassCode,
} from "@/lib/rail-data";
import { TatkalHelpDialog, InfoTip } from "@/components/tatkal-help";
import {
  TATKAL_RULES,
  countdown,
  isAcClass,
  tatkalOpensAt,
  tatkalSlots,
  windowState,
  type TatkalSlot,
} from "@/lib/tatkal";

type TatkalSearch = { from: string; to: string; date: string };

function tomorrowISO() {
  const d = new Date();
  d.setDate(d.getDate() + 1);
  return d.toISOString().slice(0, 10);
}

export const Route = createFileRoute("/tatkal")({
  validateSearch: (search: Record<string, unknown>): TatkalSearch => ({
    from: (search["from"] as string) || "",
    to: (search["to"] as string) || "",
    date: (search["date"] as string) || tomorrowISO(),
  }),
  head: () => ({
    meta: [
      { title: "Tatkal Booking" },
      {
        name: "description",
        content:
          "Track Tatkal opening times for AC and non-AC classes, see Tatkal seats and charges, and jump straight into booking the moment the window opens.",
      },
      { property: "og:title", content: "Tatkal Booking" },
      {
        property: "og:description",
        content:
          "Live Tatkal countdown, class-wise charges and one-tap booking for Indian Railways.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: TatkalPage,
});

function TatkalPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const [from, setFrom] = useState(search.from || "");
  const [to, setTo] = useState(search.to || "");
  const [date, setDate] = useState(search.date || tomorrowISO());
  const [error, setError] = useState("");
  const [now, setNow] = useState<number | null>(null);

  const hasStations = Boolean(search.from && search.to && search.from !== search.to);

  useEffect(() => {
    setNow(Date.now());
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  useEffect(() => {
    setFrom(search.from || "");
    setTo(search.to || "");
    setDate(search.date || tomorrowISO());
  }, [search.from, search.to, search.date]);

  const trains = useMemo(() => {
    if (!hasStations) return [];
    return searchTrains(search.from, search.to, search.date);
  }, [search.from, search.to, search.date, hasStations]);

  const allResults = useMemo(
    () =>
      trains
        .map((t) => ({ train: t, slots: tatkalSlots(t, search.date || tomorrowISO()) }))
        .filter((r) => r.slots.length > 0),
    [trains, search.date],
  );

  const availableClasses = useMemo(() => {
    const set = new Set<ClassCode>();
    allResults.forEach((r) => r.slots.forEach((s) => set.add(s.cls)));
    return [...set];
  }, [allResults]);

  const [coach, setCoach] = useState<"all" | "ac" | "non-ac">("all");
  const [classFilter, setClassFilter] = useState<ClassCode[]>([]);
  const [onlyAvailable, setOnlyAvailable] = useState(false);

  const toggleClass = (cls: ClassCode) =>
    setClassFilter((prev) => (prev.includes(cls) ? prev.filter((c) => c !== cls) : [...prev, cls]));

  const results = useMemo(
    () =>
      allResults
        .map((r) => ({
          ...r,
          slots: r.slots.filter(
            (s) =>
              (coach === "all" || (coach === "ac") === isAcClass(s.cls)) &&
              (classFilter.length === 0 || classFilter.includes(s.cls)) &&
              (!onlyAvailable || s.seats > 0),
          ),
        }))
        .filter((r) => r.slots.length > 0),
    [allResults, coach, classFilter, onlyAvailable],
  );

  const filtersActive = coach !== "all" || classFilter.length > 0 || onlyAvailable;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!from || !to) {
      setError("Please select both origin and destination stations.");
      return;
    }
    setError("");
    navigate({ to: "/tatkal", search: { from, to, date } });
  };

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main id="main-content" className="mx-auto max-w-5xl px-4 py-10">
        <header className="flex flex-wrap items-center gap-3">
          <span className="flex size-11 items-center justify-center rounded-xl bg-accent/15 text-accent">
            <Zap className="size-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-display text-2xl font-bold sm:text-3xl">Tatkal booking</h1>
            <p className="text-sm text-muted-foreground">
              Windows open one day before travel — 10:00 AM (IST) for AC, 11:00 AM (IST) for non-AC.
            </p>
          </div>
          <TatkalHelpDialog className="ml-auto" />
        </header>

        <form
          className="mt-6 rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-rail"
          onSubmit={handleSearch}
        >
          <div className="grid gap-3 md:grid-cols-[1fr_1fr_auto_auto]">
            <div className="space-y-1.5">
              <Label htmlFor="tatkal-from">From</Label>
              <StationCombobox
                id="tatkal-from"
                label="From station"
                value={from}
                onChange={setFrom}
                exclude={to}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tatkal-to">To</Label>
              <StationCombobox
                id="tatkal-to"
                label="To station"
                value={to}
                onChange={setTo}
                exclude={from}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="tatkal-date">Journey date</Label>
              <Input
                id="tatkal-date"
                type="date"
                value={date}
                min={new Date().toISOString().slice(0, 10)}
                onChange={(e) => setDate(e.target.value)}
                className="h-12"
              />
            </div>
            <div className="flex items-end">
              <Button type="submit" className="h-12 w-full md:w-auto">
                Check Tatkal
              </Button>
            </div>
          </div>
          {error && (
            <div className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 p-2.5 text-xs text-destructive">
              {error}
            </div>
          )}
        </form>

        <section className="mt-6 grid gap-4 sm:grid-cols-2" aria-label="Tatkal opening windows">
          {(["AC classes", "Non-AC classes"] as const).map((group) => {
            const cls = group === "AC classes" ? "3A" : "SL";
            const effectiveDate = search.date || tomorrowISO();
            const state = windowState(effectiveDate, cls, now ?? 0);
            const opensAt = tatkalOpensAt(effectiveDate, cls);

            return (
              <article
                key={group}
                className="rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-rail"
              >
                <div className="flex items-center justify-between">
                  <h2 className="inline-flex items-center gap-1.5 font-display text-lg font-semibold">
                    {group}
                    <InfoTip label={`How the ${group} countdown works`}>
                      Counts down to {group === "AC classes" ? "10:00 AM" : "11:00 AM"} IST one day
                      before your journey date. When it hits zero the window opens and stays
                      bookable until midnight IST of the travel day.
                    </InfoTip>
                  </h2>
                  <Badge variant={state === "open" ? "default" : "secondary"}>
                    {state === "open"
                      ? "Window open"
                      : state === "closed"
                        ? "Window closed"
                        : "Opens soon"}
                  </Badge>
                </div>
                <p className="mt-1 text-sm text-muted-foreground">
                  {group === "AC classes"
                    ? "2A, 3A, CC, EC · 10:00 AM IST"
                    : "SL, 2S · 11:00 AM IST"}
                </p>
                <p
                  className="mt-3 inline-flex items-center gap-2 font-mono text-xl font-semibold"
                  aria-live="polite"
                >
                  <Timer className="size-5 text-accent" aria-hidden="true" />
                  {now == null
                    ? "--h --m --s"
                    : state === "opens-later"
                      ? countdown(opensAt - now)
                      : state === "open"
                        ? "Book now"
                        : "Closed"}
                </p>
              </article>
            );
          })}
        </section>

        {!hasStations ? (
          <div className="mt-8 rounded-2xl border border-dashed border-border bg-card p-12 text-center shadow-sm">
            <TrainFront className="mx-auto size-10 text-primary opacity-60" aria-hidden="true" />
            <h2 className="mt-4 font-display text-lg font-bold">Select Origin &amp; Destination</h2>
            <p className="mt-1.5 text-sm text-muted-foreground max-w-md mx-auto">
              Choose your origin station, destination, and travel date above, then click{" "}
              <strong>Check Tatkal</strong> to view live Tatkal quota availability and seat status.
            </p>
          </div>
        ) : (
          <section className="mt-8" aria-label="Tatkal availability">
            <h2 className="font-display text-xl font-semibold">
              Tatkal quota · {stationLabel(search.from!)} → {stationLabel(search.to!)}
            </h2>
            <p className="mt-1 text-sm text-muted-foreground" aria-live="polite">
              {new Date(search.date ?? tomorrowISO()).toDateString()} · {results.length} of{" "}
              {allResults.length} trains match your filters
            </p>

            <div className="mt-4 rounded-2xl border border-border bg-card p-4 text-card-foreground">
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
                  Coach type
                  <InfoTip label="Coach type filter help">
                    AC coaches (2A, 3A, CC, EC) open at 10:00 AM IST; non-AC coaches (SL, 2S) open
                    at 11:00 AM IST. 1A has no Tatkal quota.
                  </InfoTip>
                </span>
                <div role="group" aria-label="Coach type" className="flex flex-wrap gap-2">
                  {(
                    [
                      ["all", "All coaches"],
                      ["ac", "AC only"],
                      ["non-ac", "Non-AC only"],
                    ] as const
                  ).map(([value, label]) => (
                    <Button
                      key={value}
                      type="button"
                      size="sm"
                      variant={coach === value ? "default" : "secondary"}
                      aria-pressed={coach === value}
                      className="min-h-9"
                      onClick={() => setCoach(value)}
                    >
                      {label}
                    </Button>
                  ))}
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
                  Class
                  <InfoTip label="Class filter help">
                    Pick one or more classes to narrow the results. Nothing selected shows every
                    eligible class.
                  </InfoTip>
                </span>
                <div role="group" aria-label="Travel class" className="flex flex-wrap gap-2">
                  {availableClasses.map((cls) => {
                    const on = classFilter.includes(cls);
                    return (
                      <Button
                        key={cls}
                        type="button"
                        size="sm"
                        variant={on ? "default" : "secondary"}
                        aria-pressed={on}
                        className="min-h-9"
                        onClick={() => toggleClass(cls)}
                      >
                        {CLASS_LABELS[cls]}
                      </Button>
                    );
                  })}
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant={onlyAvailable ? "default" : "secondary"}
                  aria-pressed={onlyAvailable}
                  className="min-h-9"
                  onClick={() => setOnlyAvailable((v) => !v)}
                >
                  Seats available only
                </Button>
                {filtersActive && (
                  <Button
                    type="button"
                    size="sm"
                    variant="ghost"
                    className="min-h-9"
                    onClick={() => {
                      setCoach("all");
                      setClassFilter([]);
                      setOnlyAvailable(false);
                    }}
                  >
                    Clear filters
                  </Button>
                )}
              </div>
            </div>

            {results.length === 0 ? (
              <p className="mt-4 rounded-xl border border-border bg-card p-5 text-sm text-muted-foreground">
                {allResults.length === 0
                  ? "No Tatkal quota trains on this route for the selected date. Try another date or route."
                  : "No classes match these filters. Clear a filter to see more Tatkal options."}
              </p>
            ) : (
              <ul className="mt-4 space-y-4">
                {results.map(({ train, slots }) => (
                  <li
                    key={train.number}
                    className="rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-rail"
                  >
                    <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                      <TrainFront className="size-4 text-primary" aria-hidden="true" />
                      <h3 className="font-display text-base font-semibold">
                        {train.number} · {train.name}
                      </h3>
                      <span className="text-sm text-muted-foreground">
                        {train.departure} → {train.arrival} · {formatDuration(train.durationMins)}
                      </span>
                    </div>

                    <ul className="mt-3 grid gap-3 sm:grid-cols-2">
                      {slots.map((slot) => (
                        <TatkalSlotCard
                          key={slot.cls}
                          slot={slot}
                          now={now}
                          date={search.date}
                          from={search.from}
                          to={search.to}
                          trainNumber={train.number}
                        />
                      ))}
                    </ul>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}

        <section className="mt-8 rounded-2xl border border-border bg-secondary/40 p-5">
          <h2 className="inline-flex items-center gap-2 font-display text-lg font-semibold">
            <Info className="size-4" aria-hidden="true" /> Tatkal rules
          </h2>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            {TATKAL_RULES.map((rule) => (
              <li key={rule}>· {rule}</li>
            ))}
          </ul>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}

function TatkalSlotCard({
  slot,
  now,
  date,
  from,
  to,
  trainNumber,
}: {
  slot: TatkalSlot;
  now: number | null;
  date: string;
  from: string;
  to: string;
  trainNumber: string;
}) {
  const state = windowState(date, slot.cls, now ?? 0);
  const open = state === "open" && slot.seats > 0;

  return (
    <li className="rounded-xl border border-border p-4">
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold">{CLASS_LABELS[slot.cls]}</span>
        <span className="font-mono font-semibold">₹{slot.fare}</span>
      </div>
      <p className="mt-1 inline-flex items-center gap-1 text-xs text-muted-foreground">
        Base ₹{slot.baseFare} + Tatkal ₹{slot.charge} per passenger
        <InfoTip label={`How the ${CLASS_LABELS[slot.cls]} Tatkal charge is calculated`}>
          ₹{slot.baseFare} base fare + ₹{slot.charge} flat Tatkal charge = ₹{slot.fare} per
          passenger, before the ₹20 per-passenger convenience fee added at checkout.
        </InfoTip>
      </p>
      <p className="mt-2 text-sm">
        {slot.seats > 0 ? (
          <span className="font-medium text-success">TQWL/AVL {slot.seats}</span>
        ) : (
          <span className="font-medium text-warning">Tatkal quota exhausted</span>
        )}
      </p>
      <p className="mt-1 inline-flex items-center gap-1.5 font-mono text-xs text-muted-foreground">
        <Clock className="size-3.5" aria-hidden="true" />
        {now == null
          ? `Opens ${slot.opensLabel} IST`
          : state === "opens-later"
            ? `Opens in ${countdown(slot.opensAt - now)}`
            : state === "open"
              ? "Window open now"
              : "Window closed"}
      </p>
      <Button
        asChild={open}
        disabled={!open}
        className="mt-3 min-h-11 w-full"
        variant={open ? "default" : "secondary"}
      >
        {open ? (
          <Link
            to="/book"
            search={{ train: trainNumber, from, to, date, cls: slot.cls, quota: "Tatkal" }}
          >
            Book Tatkal
          </Link>
        ) : (
          <span>{slot.seats === 0 ? "Not available" : "Opens later"}</span>
        )}
      </Button>
    </li>
  );
}
