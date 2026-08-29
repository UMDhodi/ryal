import { useMemo, useState } from "react";
import { Calculator, Clock, IndianRupee, Minus, Plus, TrainFront } from "lucide-react";
import { RailLoader } from "@/components/ui/rail-loader";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Skeleton } from "@/components/ui/skeleton";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { CLASS_LABELS, QUOTAS, formatDuration, type ClassCode, type Train } from "@/lib/rail-data";
import {
  QUOTA_FACTORS,
  baselineFare,
  classFares,
  estimateFare,
  estimateTime,
} from "@/lib/fare-estimator";

/**
 * Instant fare + travel-time estimator. Everything is derived with useMemo from
 * the current result set, so changing class, quota or passenger count updates
 * the numbers without any refetch.
 */
export function FareEstimator({
  trains,
  quota,
  cls,
  loading = false,
}: {
  trains: Train[];
  quota: string;
  cls: string;
  loading?: boolean;
}) {
  const classes = useMemo(() => {
    const set = new Set<ClassCode>();
    trains.forEach((t) => t.availability.forEach((a) => set.add(a.cls)));
    return [...set];
  }, [trains]);

  const initialClass = (classes.includes(cls as ClassCode) ? cls : classes[0]) as
    ClassCode | undefined;
  const [selectedClass, setSelectedClass] = useState<ClassCode | undefined>(initialClass);
  const [selectedQuota, setSelectedQuota] = useState(quota);
  const [count, setCount] = useState(1);

  const active = selectedClass && classes.includes(selectedClass) ? selectedClass : classes[0];

  const baseline = useMemo(() => baselineFare(trains), [trains]);
  const fare = useMemo(
    () =>
      active ? estimateFare(classFares(trains, active), selectedQuota, count, baseline) : null,
    [trains, active, selectedQuota, count, baseline],
  );
  const time = useMemo(() => (active ? estimateTime(trains, active) : null), [trains, active]);

  if (loading) {
    return (
      <section
        className="rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-rail"
        aria-labelledby="fare-estimator-title"
        aria-busy="true"
      >
        <div className="flex flex-wrap items-center gap-2">
          <RailLoader className="size-8" label="Estimating fare" />
          <h2 id="fare-estimator-title" className="font-display text-base font-semibold">
            Building your fare &amp; travel-time estimate
          </h2>
        </div>
        <p className="mt-2 text-sm text-muted-foreground" aria-live="polite">
          Collecting fares for every class on this route, then working out the base fare, class
          markup and quota adjustment. This usually takes a second.
        </p>
        <ul className="mt-4 space-y-2 text-xs text-muted-foreground">
          <li>· Reading availability and fares from matching trains</li>
          <li>· Comparing your class against the cheapest class on the route</li>
          <li>· Applying quota rules, convenience fee and GST</li>
        </ul>
        <div className="mt-5 grid gap-4 sm:grid-cols-2">
          <Skeleton className="h-44 rounded-xl" />
          <Skeleton className="h-44 rounded-xl" />
        </div>
      </section>
    );
  }

  if (!active || !fare || !time) return null;

  return (
    <section
      className="rounded-2xl border border-border bg-card p-5 text-card-foreground shadow-rail"
      aria-labelledby="fare-estimator-title"
    >
      <div className="flex flex-wrap items-center gap-2">
        <Calculator className="size-4 text-accent" aria-hidden="true" />
        <h2 id="fare-estimator-title" className="font-display text-base font-semibold">
          Fare &amp; travel-time estimator
        </h2>
        <span className="text-xs text-muted-foreground">Updates instantly</span>
      </div>

      <div className="mt-4 flex flex-wrap gap-2" role="group" aria-label="Choose class">
        {classes.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setSelectedClass(c)}
            aria-pressed={active === c}
            aria-label={`Estimate for ${CLASS_LABELS[c]}`}
            className={`min-h-11 rounded-full border px-3.5 py-1.5 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
              active === c
                ? "border-primary bg-primary text-primary-foreground"
                : "border-border hover:bg-secondary"
            }`}
          >
            {c}
          </button>
        ))}
      </div>

      <div className="mt-4 flex flex-wrap items-end gap-4">
        <div className="min-w-48 space-y-1.5">
          <Label htmlFor="estimator-quota">Quota</Label>
          <Select value={selectedQuota} onValueChange={setSelectedQuota}>
            <SelectTrigger id="estimator-quota" className="h-11">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {QUOTAS.map((q) => (
                <SelectItem key={q} value={q}>
                  {q}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <span className="text-sm font-medium" id="estimator-passengers">
            Passengers
          </span>
          <div
            className="flex items-center gap-2"
            role="group"
            aria-labelledby="estimator-passengers"
          >
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-11"
              aria-label="Remove a passenger"
              disabled={count <= 1}
              onClick={() => setCount((c) => Math.max(1, c - 1))}
            >
              <Minus className="size-4" aria-hidden="true" />
            </Button>
            <span className="w-8 text-center font-display text-lg font-bold" aria-live="polite">
              {count}
            </span>
            <Button
              type="button"
              variant="outline"
              size="icon"
              className="size-11"
              aria-label="Add a passenger"
              disabled={count >= 6}
              onClick={() => setCount((c) => Math.min(6, c + 1))}
            >
              <Plus className="size-4" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2" aria-live="polite">
        <div className="rounded-xl border border-border bg-secondary/40 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Estimated fare
          </p>
          <p className="mt-1 inline-flex items-center font-display text-3xl font-bold">
            <IndianRupee className="size-6" aria-hidden="true" />
            {fare.total}
          </p>
          <p className="text-xs text-muted-foreground">
            ₹{fare.perPassenger} per passenger · range ₹{fare.low}–₹{fare.high}
          </p>
          <dl className="mt-3 space-y-1.5 text-xs">
            <div className="flex items-start justify-between gap-3">
              <dt className="text-muted-foreground">
                Base fare (₹{fare.baselinePerPassenger} × {count})
                <span className="block text-[11px] opacity-80">
                  Cheapest class fare on this route
                </span>
              </dt>
              <dd className="tabular-nums">₹{fare.base}</dd>
            </div>
            <div className="flex items-start justify-between gap-3">
              <dt className="text-muted-foreground">
                {active} class markup (₹{fare.classMarkupPerPassenger} × {count})
                <span className="block text-[11px] opacity-80">
                  {CLASS_LABELS[active]} over the base class
                </span>
              </dt>
              <dd className="tabular-nums">
                {fare.classMarkup > 0 ? "+" : ""}₹{fare.classMarkup}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-3">
              <dt className="text-muted-foreground">
                Quota adjustment
                <span className="block text-[11px] opacity-80">
                  {QUOTA_FACTORS[selectedQuota]?.note ?? "Standard reservation fare"}
                </span>
              </dt>
              <dd className="tabular-nums">
                {fare.quotaDelta >= 0 ? "+" : "−"}₹{Math.abs(fare.quotaDelta)}
              </dd>
            </div>
            <div className="flex items-start justify-between gap-3 border-t border-border pt-1.5">
              <dt className="text-muted-foreground">
                Convenience fee
                <span className="block text-[11px] opacity-80">₹20 per passenger</span>
              </dt>
              <dd className="tabular-nums">₹{fare.convenience}</dd>
            </div>
            <div className="flex items-start justify-between gap-3">
              <dt className="text-muted-foreground">GST (5%)</dt>
              <dd className="tabular-nums">₹{fare.gst}</dd>
            </div>
            <div className="flex items-start justify-between gap-3 border-t border-border pt-1.5 font-semibold">
              <dt>Total payable</dt>
              <dd className="tabular-nums">₹{fare.total}</dd>
            </div>
          </dl>
        </div>

        <div className="rounded-xl border border-border bg-secondary/40 p-4">
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
            Estimated travel time
          </p>
          <p className="mt-1 inline-flex items-center gap-2 font-display text-3xl font-bold">
            <Clock className="size-6 text-accent" aria-hidden="true" />
            {formatDuration(time.averageMins)}
          </p>
          <p className="text-xs text-muted-foreground">
            Fastest {formatDuration(time.fastestMins)} · slowest {formatDuration(time.slowestMins)}
          </p>
          <dl className="mt-3 space-y-1 text-xs">
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Typical delay on this route</dt>
              <dd>+{time.expectedDelayMins} min</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-muted-foreground">Door-to-door with delay</dt>
              <dd>{formatDuration(time.averageMins + time.expectedDelayMins)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="inline-flex items-center gap-1 text-muted-foreground">
                <TrainFront className="size-3.5" aria-hidden="true" /> Trains in {active}
              </dt>
              <dd>{trains.filter((t) => t.availability.some((a) => a.cls === active)).length}</dd>
            </div>
          </dl>
        </div>
      </div>
    </section>
  );
}
