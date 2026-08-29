import type { ClassCode, Train } from "@/lib/rail-data";

/** Quota pricing rules used by the instant estimator. */
export const QUOTA_FACTORS: Record<string, { fare: number; note: string }> = {
  General: { fare: 1, note: "Standard reservation fare" },
  Tatkal: { fare: 1.3, note: "Tatkal premium (+30%)" },
  Ladies: { fare: 1, note: "Reserved for women travellers" },
  "Senior Citizen": { fare: 0.75, note: "Concession applied (-25%)" },
  "Premium Tatkal": { fare: 1.55, note: "Dynamic premium (+55%)" },
};

export const CONVENIENCE_PER_PASSENGER = 20;
export const GST_RATE = 0.05;

export type FareEstimate = {
  perPassenger: number;
  /** Per-passenger fare of the cheapest class on this route (the reference fare). */
  baselinePerPassenger: number;
  /** Per-passenger difference between the chosen class and the baseline class. */
  classMarkupPerPassenger: number;
  base: number;
  classMarkup: number;
  quotaDelta: number;
  convenience: number;
  gst: number;
  total: number;
  low: number;
  high: number;
};

export type TimeEstimate = {
  fastestMins: number;
  slowestMins: number;
  averageMins: number;
  expectedDelayMins: number;
};

function quotaFactor(quota: string) {
  return QUOTA_FACTORS[quota]?.fare ?? 1;
}

function median(sorted: number[]) {
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
}

/** Fares for a class across the current result set, sorted ascending. */
export function classFares(trains: Train[], cls: ClassCode): number[] {
  return trains
    .flatMap((t) => t.availability.filter((a) => a.cls === cls).map((a) => a.fare))
    .sort((a, b) => a - b);
}

/** Median fare of the cheapest class available on this route — the breakdown reference. */
export function baselineFare(trains: Train[]): number {
  const byClass = new Map<ClassCode, number[]>();
  trains.forEach((t) =>
    t.availability.forEach((a) => {
      const list = byClass.get(a.cls) ?? [];
      list.push(a.fare);
      byClass.set(a.cls, list);
    }),
  );
  const medians = [...byClass.values()].map((f) => median([...f].sort((a, b) => a - b)));
  return medians.length ? Math.min(...medians) : 0;
}

export function estimateFare(
  fares: number[],
  quota: string,
  passengers: number,
  baseline?: number,
): FareEstimate | null {
  if (fares.length === 0) return null;
  const classMedian = median(fares);
  const reference = baseline && baseline > 0 ? Math.min(baseline, classMedian) : classMedian;
  const factor = quotaFactor(quota);
  const perPassenger = Math.round((classMedian * factor) / 5) * 5;
  const classMarkupPerPassenger = Math.round(classMedian - reference);
  return {
    perPassenger,
    baselinePerPassenger: Math.round(reference),
    classMarkupPerPassenger,
    base: Math.round(reference * passengers),
    classMarkup: classMarkupPerPassenger * passengers,
    quotaDelta: Math.round((perPassenger - classMedian) * passengers),
    convenience: CONVENIENCE_PER_PASSENGER * passengers,
    gst: Math.round(
      (perPassenger * passengers + CONVENIENCE_PER_PASSENGER * passengers) * GST_RATE,
    ),
    total: Math.round(
      perPassenger * passengers +
        CONVENIENCE_PER_PASSENGER * passengers +
        Math.round((perPassenger * passengers + CONVENIENCE_PER_PASSENGER * passengers) * GST_RATE),
    ),
    low: Math.round(((fares[0] ?? 0) * factor) / 5) * 5,
    high: Math.round(((fares[fares.length - 1] ?? 0) * factor) / 5) * 5,
  };
}

export function estimateTime(trains: Train[], cls: ClassCode): TimeEstimate | null {
  const matching = trains.filter((t) => t.availability.some((a) => a.cls === cls));
  if (matching.length === 0) return null;
  const durations = matching.map((t) => t.durationMins);
  const punctuality = matching.reduce((s, t) => s + t.punctuality, 0) / matching.length;
  return {
    fastestMins: Math.min(...durations),
    slowestMins: Math.max(...durations),
    averageMins: Math.round(durations.reduce((s, d) => s + d, 0) / durations.length),
    expectedDelayMins: Math.round((100 - punctuality) * 1.4),
  };
}
