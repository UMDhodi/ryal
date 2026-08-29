import { createFileRoute } from "@tanstack/react-router";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowDownWideNarrow,
  ArrowUpWideNarrow,
  Calculator,
  CheckCircle2,
  Clock,
  Filter,
  Moon,
  RotateCcw,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Sunrise,
  Sunset,
  TrainFront,
  Zap,
} from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { SearchCard } from "@/components/search-card";
import { TrainCard } from "@/components/train-card";
import { TrainResultsSkeleton } from "@/components/train-card-skeleton";
import { FareEstimator } from "@/components/fare-estimator";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { searchTrains, stationLabel, type Train } from "@/lib/rail-data";
import { RecentSearches } from "@/components/recent-searches";
import { STORAGE_KEYS, useLocalList, type RecentSearch } from "@/lib/local-store";
import { cn } from "@/lib/utils";

type TrainSearch = {
  from?: string;
  to?: string;
  date?: string;
  cls?: string;
  quota?: string;
};

export const Route = createFileRoute("/trains")({
  validateSearch: (search: Record<string, unknown>): TrainSearch => ({
    from: (search["from"] as string) || "",
    to: (search["to"] as string) || "",
    date: (search["date"] as string) || new Date().toISOString().slice(0, 10),
    cls: (search["cls"] as string) || "ALL",
    quota: (search["quota"] as string) || "General",
  }),
  head: () => ({
    meta: [
      { title: "Find Trains & Seat Availability | Rayl" },
      {
        name: "description",
        content:
          "Search Indian Railways trains between any two stations with live-style seat availability, fares and on-time records.",
      },
      { property: "og:title", content: "Find Trains & Seat Availability | Rayl" },
      {
        property: "og:description",
        content: "Compare trains, classes, fares and confirmation chances in one clean view.",
      },
    ],
  }),
  component: TrainsPage,
});

const SORTS = [
  { id: "low", label: "Low fare", icon: ArrowDownWideNarrow, desc: "Cheapest first" },
  { id: "high", label: "High fare", icon: ArrowUpWideNarrow, desc: "Premium first" },
  { id: "early", label: "Early", icon: Sunrise, desc: "Earliest departure" },
  { id: "later", label: "Later", icon: Sunset, desc: "Latest departure" },
  { id: "fastest", label: "Fastest", icon: Zap, desc: "Shortest duration" },
  { id: "punctual", label: "On time", icon: CheckCircle2, desc: "Most punctual" },
] as const;

const TIME_SLOTS = [
  { id: "ALL", label: "All Day", icon: Clock, time: "24 hours" },
  { id: "morning", label: "Morning", icon: Sunrise, time: "06:00 – 12:00" },
  { id: "afternoon", label: "Afternoon", icon: Sun, time: "12:00 – 18:00" },
  { id: "evening", label: "Evening", icon: Sunset, time: "18:00 – 24:00" },
  { id: "night", label: "Night", icon: Moon, time: "00:00 – 06:00" },
] as const;

const TRAIN_TYPES: Array<Train["type"] | "ALL"> = [
  "ALL",
  "Vande Bharat",
  "Rajdhani",
  "Shatabdi",
  "Duronto",
  "Superfast",
  "Express",
];

function getDepartureHour(departure: string): number {
  const parts = departure.split(":").map(Number);
  return parts[0] ?? 0;
}

function matchesTimeOfDay(departure: string, slot: (typeof TIME_SLOTS)[number]["id"]): boolean {
  if (slot === "ALL") return true;
  const hour = getDepartureHour(departure);
  if (slot === "morning") return hour >= 6 && hour < 12;
  if (slot === "afternoon") return hour >= 12 && hour < 18;
  if (slot === "evening") return hour >= 18 && hour < 24;
  if (slot === "night") return hour >= 0 && hour < 6;
  return true;
}

function TrainsPage() {
  const raw = Route.useSearch();
  const search = {
    from: raw.from ?? "",
    to: raw.to ?? "",
    date: raw.date ?? new Date().toISOString().slice(0, 10),
    cls: raw.cls ?? "ALL",
    quota: raw.quota ?? "General",
  };
  const [sort, setSort] = useState<(typeof SORTS)[number]["id"]>("early");
  const [timeSlot, setTimeSlot] = useState<(typeof TIME_SLOTS)[number]["id"]>("ALL");
  const [availableOnly, setAvailableOnly] = useState(false);
  const [trainType, setTrainType] = useState<(typeof TRAIN_TYPES)[number]>("ALL");
  const [showEstimator, setShowEstimator] = useState(false);
  const [loading, setLoading] = useState(false);

  const hasStations = Boolean(search.from && search.to && search.from !== search.to);
  const searchKey = `${search.from}-${search.to}-${search.date}-${search.cls}-${search.quota}`;
  const recent = useLocalList<RecentSearch>(STORAGE_KEYS.recentSearches, 6);
  const addRecent = recent.add;

  useEffect(() => {
    if (hasStations) {
      addRecent(
        { ...search, at: Date.now() },
        (a, b) => a.from === b.from && a.to === b.to && a.date === b.date,
      );
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchKey, hasStations]);

  // Simulated fetch window so results animate in
  useEffect(() => {
    if (!hasStations) {
      setLoading(false);
      return;
    }
    setLoading(true);
    const timer = setTimeout(() => setLoading(false), 450);
    return () => clearTimeout(timer);
  }, [searchKey, hasStations]);

  const activeFiltersCount =
    (sort !== "early" ? 1 : 0) +
    (timeSlot !== "ALL" ? 1 : 0) +
    (availableOnly ? 1 : 0) +
    (trainType !== "ALL" ? 1 : 0);

  const resetFilters = () => {
    setSort("early");
    setTimeSlot("ALL");
    setAvailableOnly(false);
    setTrainType("ALL");
  };

  const results = useMemo(() => {
    if (!hasStations) return [];
    let list = searchTrains(search.from, search.to, search.date);
    if (search.cls !== "ALL") {
      list = list.filter((t) => t.availability.some((a) => a.cls === search.cls));
    }
    if (trainType !== "ALL") {
      list = list.filter((t) => t.type === trainType);
    }
    if (availableOnly) {
      list = list.filter((t) => t.availability.some((a) => a.status === "AVAILABLE"));
    }
    if (timeSlot !== "ALL") {
      list = list.filter((t) => matchesTimeOfDay(t.departure, timeSlot));
    }
    const minFare = (t: (typeof list)[number]) => Math.min(...t.availability.map((a) => a.fare));
    const maxFare = (t: (typeof list)[number]) => Math.max(...t.availability.map((a) => a.fare));

    return [...list].sort((a, b) => {
      if (sort === "low") return minFare(a) - minFare(b);
      if (sort === "high") return maxFare(b) - maxFare(a);
      if (sort === "early") return a.departure.localeCompare(b.departure);
      if (sort === "later") return b.departure.localeCompare(a.departure);
      if (sort === "fastest") return a.durationMins - b.durationMins;
      if (sort === "punctual") return b.punctuality - a.punctuality;
      return a.departure.localeCompare(b.departure);
    });
  }, [search, sort, timeSlot, availableOnly, trainType, hasStations]);

  return (
    <div className="min-h-screen bg-background">
      <SiteHeader />
      <main id="main-content" className="mx-auto max-w-6xl px-4 py-8">
        <h1 className="font-display text-2xl font-bold sm:text-3xl">
          {hasStations
            ? `${stationLabel(search.from)} → ${stationLabel(search.to)}`
            : "Find Trains & Seat Availability"}
        </h1>
        <p className="mt-1 text-sm text-muted-foreground">
          {hasStations
            ? `${new Date(search.date).toDateString()} · ${search.quota} quota · ${search.cls === "ALL" ? "All classes" : search.cls}`
            : "Search Indian Railways trains by selecting your origin and destination stations below."}
        </p>

        <div className="mt-6">
          <SearchCard initial={search} />
          <RecentSearches />
        </div>

        {!hasStations ? (
          <div className="mt-8 rounded-2xl border border-dashed border-border p-12 text-center">
            <TrainFront className="mx-auto size-10 text-primary opacity-60" aria-hidden="true" />
            <h2 className="mt-4 font-display text-lg font-bold">Select Origin &amp; Destination</h2>
            <p className="mt-1.5 text-sm text-muted-foreground max-w-md mx-auto">
              Pick your departure and arrival stations above, then click{" "}
              <strong>Search trains</strong> to view live seat availability, confirmation
              probability, and fares.
            </p>
          </div>
        ) : (
          <>
            {/* Fare Estimator Header with Animated Toggle Switch */}
            <div className="mt-6">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-card p-4 shadow-sm transition-all duration-300">
                <div className="flex items-center gap-3">
                  <div className="flex size-9 items-center justify-center rounded-xl bg-accent/15 text-accent">
                    <Calculator className="size-4.5" aria-hidden="true" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-semibold tracking-tight">
                        Fare &amp; Travel-Time Estimator
                      </span>
                      <span
                        className={cn(
                          "inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-[11px] font-medium transition-all duration-300",
                          showEstimator
                            ? "bg-success/15 text-success ring-1 ring-success/30"
                            : "bg-muted text-muted-foreground ring-1 ring-border",
                        )}
                      >
                        <span
                          className={cn(
                            "size-1.5 rounded-full transition-all duration-300",
                            showEstimator ? "bg-success animate-pulse" : "bg-muted-foreground/60",
                          )}
                        />
                        {showEstimator ? "ON" : "OFF"}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      Dynamic breakdown of class markups, travel time, convenience fees and quota
                      rules
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <span className="text-xs font-medium text-muted-foreground">
                    {showEstimator ? "Shown" : "Hidden"}
                  </span>
                  <Switch
                    id="toggle-estimator"
                    checked={showEstimator}
                    onCheckedChange={setShowEstimator}
                    aria-label="Toggle fare and travel-time estimator visibility"
                  />
                </div>
              </div>

              {/* Animated Estimator Collapse/Expand Container */}
              <div
                className={cn(
                  "grid transition-all duration-300 ease-in-out",
                  showEstimator
                    ? "grid-rows-[1fr] opacity-100 mt-4 translate-y-0"
                    : "grid-rows-[0fr] opacity-0 mt-0 -translate-y-2 pointer-events-none",
                )}
              >
                <div className="overflow-hidden">
                  <FareEstimator
                    trains={results}
                    quota={search.quota}
                    cls={search.cls}
                    loading={loading}
                  />
                </div>
              </div>
            </div>

            {/* Rich Filters & Sort Controls Above Train Cards */}
            <section
              className="mt-8 rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-rail"
              aria-label="Train search filters and sorting"
            >
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border pb-3">
                <div className="flex items-center gap-2">
                  <Filter className="size-4 text-primary" aria-hidden="true" />
                  <h2 className="text-sm font-semibold tracking-tight">
                    Filters &amp; Express Sorting
                  </h2>
                  {activeFiltersCount > 0 && (
                    <Badge variant="default" className="text-[11px] px-2 py-0.5">
                      {activeFiltersCount} active
                    </Badge>
                  )}
                </div>

                {activeFiltersCount > 0 && (
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={resetFilters}
                    className="h-8 gap-1.5 text-xs text-muted-foreground hover:text-foreground"
                  >
                    <RotateCcw className="size-3.5" aria-hidden="true" /> Reset filters
                  </Button>
                )}
              </div>

              {/* Sort By Row */}
              <div className="mt-4">
                <div className="flex items-center gap-2 mb-2">
                  <SlidersHorizontal
                    className="size-3.5 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Sort by
                  </span>
                </div>
                <div className="flex flex-wrap gap-2" role="group" aria-label="Sort trains">
                  {SORTS.map((s) => {
                    const Icon = s.icon;
                    const isSelected = sort === s.id;
                    return (
                      <button
                        key={s.id}
                        type="button"
                        onClick={() => setSort(s.id)}
                        aria-pressed={isSelected}
                        title={s.desc}
                        className={cn(
                          "inline-flex min-h-10 items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs font-medium transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                          isSelected
                            ? "border-primary bg-primary text-primary-foreground shadow-sm shadow-primary/20 scale-[1.02]"
                            : "border-border bg-background/50 hover:bg-secondary hover:text-foreground text-muted-foreground",
                        )}
                      >
                        <Icon
                          className={cn(
                            "size-3.5",
                            isSelected ? "text-primary-foreground" : "text-muted-foreground",
                          )}
                          aria-hidden="true"
                        />
                        <span>{s.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Departure Time of Day Slots */}
              <div className="mt-4 pt-3 border-t border-border/60">
                <div className="flex items-center gap-2 mb-2">
                  <Clock className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                    Departure Time
                  </span>
                </div>
                <div
                  className="flex flex-wrap gap-2"
                  role="group"
                  aria-label="Filter by departure time slot"
                >
                  {TIME_SLOTS.map((slot) => {
                    const Icon = slot.icon;
                    const isSelected = timeSlot === slot.id;
                    return (
                      <button
                        key={slot.id}
                        type="button"
                        onClick={() => setTimeSlot(slot.id)}
                        aria-pressed={isSelected}
                        className={cn(
                          "inline-flex min-h-10 items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs font-medium transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                          isSelected
                            ? "border-accent bg-accent text-accent-foreground shadow-sm shadow-accent/20 scale-[1.02]"
                            : "border-border bg-background/50 hover:bg-secondary hover:text-foreground text-muted-foreground",
                        )}
                      >
                        <Icon
                          className={cn(
                            "size-3.5",
                            isSelected ? "text-accent-foreground" : "text-muted-foreground",
                          )}
                          aria-hidden="true"
                        />
                        <span>{slot.label}</span>
                        <span
                          className={cn(
                            "text-[10px] opacity-75",
                            isSelected ? "text-accent-foreground" : "text-muted-foreground",
                          )}
                        >
                          ({slot.time})
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Train Types & Seat Availability */}
              <div className="mt-4 pt-3 border-t border-border/60 flex flex-wrap items-center justify-between gap-3">
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <TrainFront className="size-3.5 text-muted-foreground" aria-hidden="true" />
                    <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">
                      Train Type
                    </span>
                  </div>
                  <div
                    className="flex flex-wrap gap-2"
                    role="group"
                    aria-label="Filter by train type"
                  >
                    {TRAIN_TYPES.map((t) => {
                      const isSelected = trainType === t;
                      return (
                        <button
                          key={t}
                          type="button"
                          onClick={() => setTrainType(t)}
                          aria-pressed={isSelected}
                          className={cn(
                            "min-h-9 rounded-lg border px-3 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                            isSelected
                              ? "border-primary/60 bg-primary/10 text-primary font-semibold"
                              : "border-border bg-background/40 hover:bg-secondary text-muted-foreground",
                          )}
                        >
                          {t === "ALL" ? "All Types" : t}
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-2 sm:pt-0">
                  <button
                    type="button"
                    onClick={() => setAvailableOnly((v) => !v)}
                    aria-pressed={availableOnly}
                    className={cn(
                      "inline-flex min-h-10 items-center gap-2 rounded-xl border px-3.5 py-1.5 text-xs font-medium transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
                      availableOnly
                        ? "border-success bg-success text-success-foreground shadow-sm shadow-success/20"
                        : "border-border bg-background/50 hover:bg-secondary text-muted-foreground",
                    )}
                  >
                    <Sparkles className="size-3.5" aria-hidden="true" />
                    Available Seats Only
                  </button>
                </div>
              </div>
            </section>

            {/* Results Count Summary */}
            <div className="mt-6 flex items-center justify-between gap-2" aria-live="polite">
              <div className="flex items-center gap-2">
                <Badge variant="secondary" className="px-3 py-1 text-xs font-semibold">
                  {loading ? "Searching trains…" : `${results.length} trains matching`}
                </Badge>
                {timeSlot !== "ALL" && (
                  <Badge variant="outline" className="text-xs">
                    {TIME_SLOTS.find((s) => s.id === timeSlot)?.label} (
                    {TIME_SLOTS.find((s) => s.id === timeSlot)?.time})
                  </Badge>
                )}
                {trainType !== "ALL" && (
                  <Badge variant="outline" className="text-xs">
                    {trainType}
                  </Badge>
                )}
              </div>
            </div>

            {/* Train Cards List */}
            <div className="mt-4 space-y-4">
              {loading ? (
                <TrainResultsSkeleton />
              ) : results.length === 0 ? (
                <div className="rounded-2xl border border-dashed border-border bg-card p-12 text-center shadow-sm">
                  <TrainFront
                    className="mx-auto size-10 text-muted-foreground/60"
                    aria-hidden="true"
                  />
                  <p className="mt-3 font-semibold text-base">
                    No trains match your selected filters
                  </p>
                  <p className="mt-1 text-sm text-muted-foreground max-w-md mx-auto">
                    Try choosing a different departure time slot, train type, or reset your filters
                    to see all available trains.
                  </p>
                  <Button variant="outline" className="mt-5 gap-2" onClick={resetFilters}>
                    <RotateCcw className="size-4" aria-hidden="true" /> Reset all filters
                  </Button>
                </div>
              ) : (
                <ul className="space-y-4">
                  {results.map((t) => (
                    <li key={t.number}>
                      <TrainCard train={t} date={search.date} quota={search.quota} />
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </>
        )}
      </main>
      <SiteFooter />
    </div>
  );
}
