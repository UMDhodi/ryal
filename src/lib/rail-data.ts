export type Station = {
  code: string;
  name: string;
  city: string;
};

export type ClassCode = "1A" | "2A" | "3A" | "SL" | "CC" | "EC" | "2S";

export type Availability = {
  cls: ClassCode;
  fare: number;
  status: "AVAILABLE" | "RAC" | "WL";
  count: number;
  probability: number;
};

export type Train = {
  number: string;
  name: string;
  from: string;
  to: string;
  departure: string;
  arrival: string;
  durationMins: number;
  days: string[];
  type: "Rajdhani" | "Shatabdi" | "Vande Bharat" | "Express" | "Superfast" | "Duronto";
  punctuality: number;
  rating: number;
  pantry: boolean;
  availability: Availability[];
};

export const STATIONS: Station[] = [
  { code: "NDLS", name: "New Delhi", city: "Delhi" },
  { code: "CSMT", name: "Mumbai CSMT", city: "Mumbai" },
  { code: "MAS", name: "MGR Chennai Central", city: "Chennai" },
  { code: "HWH", name: "Howrah Junction", city: "Kolkata" },
  { code: "SBC", name: "KSR Bengaluru", city: "Bengaluru" },
  { code: "PUNE", name: "Pune Junction", city: "Pune" },
  { code: "ADI", name: "Ahmedabad Junction", city: "Ahmedabad" },
  { code: "JP", name: "Jaipur Junction", city: "Jaipur" },
  { code: "LKO", name: "Lucknow Charbagh", city: "Lucknow" },
  { code: "BPL", name: "Bhopal Junction", city: "Bhopal" },
  { code: "PNBE", name: "Patna Junction", city: "Patna" },
  { code: "SC", name: "Secunderabad Junction", city: "Hyderabad" },
];

export const CLASS_LABELS: Record<ClassCode, string> = {
  "1A": "AC First Class",
  "2A": "AC 2 Tier",
  "3A": "AC 3 Tier",
  SL: "Sleeper",
  CC: "AC Chair Car",
  EC: "Executive Chair Car",
  "2S": "Second Sitting",
};

export const QUOTAS = ["General", "Tatkal", "Ladies", "Senior Citizen", "Premium Tatkal"];

export const ALL_TRAINS: Train[] = [
  {
    number: "22436",
    name: "Vande Bharat Express",
    from: "NDLS",
    to: "PNBE",
    departure: "06:00",
    arrival: "14:00",
    durationMins: 480,
    days: ["Mon", "Tue", "Wed", "Fri", "Sat", "Sun"],
    type: "Vande Bharat",
    punctuality: 96,
    rating: 4.8,
    pantry: true,
    availability: [
      { cls: "CC", fare: 1750, status: "AVAILABLE", count: 48, probability: 100 },
      { cls: "EC", fare: 3200, status: "AVAILABLE", count: 14, probability: 100 },
    ],
  },
  {
    number: "12952",
    name: "Mumbai Rajdhani Express",
    from: "NDLS",
    to: "CSMT",
    departure: "16:55",
    arrival: "08:35",
    durationMins: 940,
    days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    type: "Rajdhani",
    punctuality: 94,
    rating: 4.7,
    pantry: true,
    availability: [
      { cls: "1A", fare: 4850, status: "AVAILABLE", count: 6, probability: 100 },
      { cls: "2A", fare: 2950, status: "AVAILABLE", count: 24, probability: 100 },
      { cls: "3A", fare: 2150, status: "AVAILABLE", count: 58, probability: 100 },
    ],
  },
  {
    number: "12004",
    name: "Lucknow Shatabdi Express",
    from: "NDLS",
    to: "LKO",
    departure: "06:10",
    arrival: "12:40",
    durationMins: 390,
    days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    type: "Shatabdi",
    punctuality: 92,
    rating: 4.6,
    pantry: true,
    availability: [
      { cls: "CC", fare: 1165, status: "AVAILABLE", count: 72, probability: 100 },
      { cls: "EC", fare: 2125, status: "AVAILABLE", count: 18, probability: 100 },
    ],
  },
  {
    number: "12245",
    name: "Howrah Duronto Express",
    from: "HWH",
    to: "SBC",
    departure: "10:50",
    arrival: "16:00",
    durationMins: 1750,
    days: ["Tue", "Wed", "Fri", "Sun"],
    type: "Duronto",
    punctuality: 91,
    rating: 4.5,
    pantry: true,
    availability: [
      { cls: "2A", fare: 3450, status: "RAC", count: 12, probability: 82 },
      { cls: "3A", fare: 2450, status: "AVAILABLE", count: 34, probability: 100 },
      { cls: "SL", fare: 980, status: "WL", count: 28, probability: 55 },
    ],
  },
  {
    number: "12626",
    name: "Kerala Superfast Express",
    from: "NDLS",
    to: "MAS",
    departure: "20:10",
    arrival: "04:30",
    durationMins: 1940,
    days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    type: "Superfast",
    punctuality: 88,
    rating: 4.4,
    pantry: true,
    availability: [
      { cls: "2A", fare: 2850, status: "AVAILABLE", count: 16, probability: 100 },
      { cls: "3A", fare: 1980, status: "AVAILABLE", count: 42, probability: 100 },
      { cls: "SL", fare: 760, status: "AVAILABLE", count: 110, probability: 100 },
      { cls: "2S", fare: 440, status: "AVAILABLE", count: 65, probability: 100 },
    ],
  },
];

const DAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

/** Deterministic pseudo-random so SSR and client agree. */
function seeded(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return () => {
    h += 0x6d2b79f5;
    let t = h;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const NAME_POOL: Array<[string, Train["type"], ClassCode[]]> = [
  ["Rajdhani Express", "Rajdhani", ["1A", "2A", "3A"]],
  ["Vande Bharat Express", "Vande Bharat", ["CC", "EC"]],
  ["Shatabdi Express", "Shatabdi", ["CC", "EC"]],
  ["Duronto Express", "Duronto", ["2A", "3A", "SL"]],
  ["Garib Rath Express", "Superfast", ["3A", "SL"]],
  ["Sampark Kranti Express", "Superfast", ["2A", "3A", "SL", "2S"]],
  ["Jan Shatabdi Express", "Express", ["CC", "2S"]],
  ["Humsafar Express", "Superfast", ["3A", "2A"]],
];

function mins(t: string) {
  const parts = t.split(":").map(Number);
  return (parts[0] ?? 0) * 60 + (parts[1] ?? 0);
}

function pick<T>(arr: readonly T[], r: number): T {
  return arr[Math.floor(r * arr.length)] as T;
}

export function formatDuration(m: number) {
  return `${Math.floor(m / 60)}h ${String(m % 60).padStart(2, "0")}m`;
}

export function addMinutes(time: string, delta: number) {
  const total = (mins(time) + delta) % 1440;
  return `${String(Math.floor(total / 60)).padStart(2, "0")}:${String(total % 60).padStart(2, "0")}`;
}

export function searchTrains(from: string, to: string, date?: string): Train[] {
  if (!from || !to || from === to) return [];
  const rand = seeded(`${from}-${to}-${date ?? ""}`);
  const count = 5 + Math.floor(rand() * 3);

  return Array.from({ length: count }, (_, i) => {
    const [suffix, type, classes] = pick(NAME_POOL, rand());
    const depH = Math.floor(rand() * 24);
    const depM = pick([0, 10, 15, 25, 35, 45, 55], rand());
    const departure = `${String(depH).padStart(2, "0")}:${String(depM).padStart(2, "0")}`;
    const durationMins = 240 + Math.floor(rand() * 1100);
    const base = 320 + Math.floor(rand() * 400);

    const availability: Availability[] = classes.map((cls: ClassCode, idx: number) => {
      const multiplier: number = {
        EC: 4.6,
        "1A": 5.2,
        "2A": 3.1,
        "3A": 2.2,
        CC: 1.9,
        SL: 1,
        "2S": 0.6,
      }[cls];
      const roll = rand();
      const status: Availability["status"] = roll > 0.62 ? "AVAILABLE" : roll > 0.32 ? "RAC" : "WL";
      return {
        cls,
        fare: Math.round((base * multiplier + durationMins * 0.55 + idx * 40) / 5) * 5,
        status,
        count: status === "AVAILABLE" ? 4 + Math.floor(rand() * 120) : 1 + Math.floor(rand() * 40),
        probability: status === "AVAILABLE" ? 100 : 30 + Math.floor(rand() * 65),
      };
    });

    return {
      number: String(12000 + Math.floor(rand() * 8000) + i),
      name: `${STATIONS.find((s) => s.code === from)?.city ?? from} ${suffix}`,
      from,
      to,
      departure,
      arrival: addMinutes(departure, durationMins),
      durationMins,
      days: DAYS.filter(() => rand() > 0.25),
      type,
      punctuality: 62 + Math.floor(rand() * 37),
      rating: Math.round((3.4 + rand() * 1.6) * 10) / 10,
      pantry: rand() > 0.35,
      availability,
    };
  }).sort((a, b) => mins(a.departure) - mins(b.departure));
}

export type PnrResult = {
  pnr: string;
  train: string;
  trainNumber: string;
  from: string;
  to: string;
  date: string;
  cls: ClassCode;
  chartPrepared: boolean;
  passengers: Array<{ name: string; booking: string; current: string }>;
};

export function lookupPnr(
  pnr: string,
  existingBooking?: {
    pnr: string;
    trainNumber: string;
    trainName: string;
    from: string;
    to: string;
    date: string;
    cls: string;
    status?: string;
    passengers: Array<{ name: string; coach: string; seat: string; berth: string }>;
  } | null,
): PnrResult {
  if (existingBooking) {
    return {
      pnr: existingBooking.pnr,
      train: existingBooking.trainName,
      trainNumber: existingBooking.trainNumber,
      from: existingBooking.from,
      to: existingBooking.to,
      date: new Date(existingBooking.date).toDateString(),
      cls: (existingBooking.cls as ClassCode) || "3A",
      chartPrepared: existingBooking.status !== "cancelled",
      passengers: existingBooking.passengers.map((p) => ({
        name: p.name,
        booking: existingBooking.status === "cancelled" ? "CAN / CANCELLED" : "CNF",
        current:
          existingBooking.status === "cancelled"
            ? "CANCELLED"
            : `CNF / ${p.coach} / ${p.seat} / ${p.berth.toUpperCase()}`,
      })),
    };
  }

  const rand = seeded(pnr);
  const station = pick(STATIONS, rand());
  let dest = pick(STATIONS, rand());
  if (dest.code === station.code)
    dest = STATIONS[(STATIONS.indexOf(dest) + 3) % STATIONS.length] as Station;
  const n = 1 + Math.floor(rand() * 3);
  const coaches = ["B1", "B4", "A1", "S6", "C3"];

  return {
    pnr,
    train: `${station.city} ${pick(NAME_POOL, rand())[0]}`,
    trainNumber: String(12000 + Math.floor(rand() * 8000)),
    from: station.code,
    to: dest.code,
    date: new Date(Date.now() + Math.floor(rand() * 12) * 86400000).toDateString(),
    cls: pick(["3A", "2A", "SL", "CC"] as ClassCode[], rand()),
    chartPrepared: rand() > 0.5,
    passengers: Array.from({ length: n }, (_, i) => {
      const confirmed = rand() > 0.35;
      const coach = pick(coaches, rand());
      return {
        name: `Passenger ${i + 1}`,
        booking: `WL/${1 + Math.floor(rand() * 30)}`,
        current: confirmed
          ? `CNF / ${coach} / ${1 + Math.floor(rand() * 72)} / ${pick(["LB", "UB", "SL", "MB", "WS"], rand())}`
          : `RAC ${1 + Math.floor(rand() * 20)}`,
      };
    }),
  };
}

export function stationLabel(code: string) {
  const s = STATIONS.find((x) => x.code === code);
  return s ? `${s.name} (${s.code})` : code;
}
