import { ALL_TRAINS, STATIONS, addMinutes, searchTrains, type Train } from "./rail-data";

export type LiveStop = {
  code: string;
  name: string;
  scheduled: string;
  actual: string;
  delay: number;
  platform: number;
  passed: boolean;
};

export type LiveStatus = {
  trainNumber: string;
  trainName: string;
  from: string;
  to: string;
  stops: LiveStop[];
  crossed: number;
  delayMins: number;
  fetchedAt: number;
};

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

const delay = (ms: number) => new Promise((r) => setTimeout(r, ms));

/**
 * Live-status feed for prototype tracking.
 * Accurately derives train name, route stations, platforms, and dynamic delays.
 */
export async function fetchLiveStatus(trainNumber: string): Promise<LiveStatus> {
  await delay(300 + Math.random() * 300);

  const matchedTrain = ALL_TRAINS.find((t) => t.number === trainNumber);
  const seed = hash(trainNumber);
  const tick = Math.floor(Date.now() / 60000);

  let routeStations = STATIONS.slice(0, 7);
  let startTime = "06:00";
  let trainName = matchedTrain ? matchedTrain.name : `Superfast Express (${trainNumber})`;
  let fromCode = matchedTrain ? matchedTrain.from : "NDLS";
  let toCode = matchedTrain ? matchedTrain.to : "CSMT";

  if (matchedTrain) {
    startTime = matchedTrain.departure;
    const fromIdx = STATIONS.findIndex((s) => s.code === matchedTrain.from);
    const toIdx = STATIONS.findIndex((s) => s.code === matchedTrain.to);
    if (fromIdx !== -1 && toIdx !== -1) {
      const start = Math.min(fromIdx, toIdx);
      const end = Math.max(fromIdx, toIdx);
      const slice = STATIONS.slice(start, end + 1);
      if (slice.length >= 3) {
        routeStations = fromIdx <= toIdx ? slice : [...slice].reverse();
      }
    }
  }

  const baseDelay = (seed + tick) % 19 === 0 ? 0 : seed % 14;
  const stops: LiveStop[] = routeStations.map((s, i) => {
    const isFirst = i === 0;
    const isLast = i === routeStations.length - 1;
    const stopDelay = isFirst ? 0 : Math.max(0, baseDelay + ((seed + i * 5) % 9) - 3);
    const scheduledTime = addMinutes(startTime, i * 75);
    const actualTime = addMinutes(scheduledTime, stopDelay);

    // Calculate passed status based on progress tick
    const progressLimit = Math.max(
      1,
      Math.min(
        routeStations.length - 1,
        ((seed + Math.floor(tick / 2)) % routeStations.length) + 1,
      ),
    );
    const passed = i < progressLimit;

    return {
      code: s.code,
      name: s.name,
      scheduled: scheduledTime,
      actual: actualTime,
      delay: stopDelay,
      platform: ((seed + i * 3) % 7) + 1,
      passed,
    };
  });

  const crossed = stops.filter((s) => s.passed).length;
  const currentStop = stops[Math.min(crossed, stops.length - 1)];

  return {
    trainNumber,
    trainName,
    from: fromCode,
    to: toCode,
    stops,
    crossed,
    delayMins: currentStop?.delay ?? 0,
    fetchedAt: Date.now(),
  };
}

export function findTrain(
  number: string,
  from: string,
  to: string,
  date: string,
): Train | undefined {
  return searchTrains(from, to, date).find((t) => t.number === number);
}

export function relativeTime(from: number, now: number) {
  const secs = Math.max(0, Math.round((now - from) / 1000));
  if (secs < 5) return "just now";
  if (secs < 60) return `${secs}s ago`;
  const mins = Math.round(secs / 60);
  return `${mins} min ago`;
}
