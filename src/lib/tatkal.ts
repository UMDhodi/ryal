import type { ClassCode, Train } from "./rail-data";

/**
 * Tatkal rules modelled on Indian Railways practice.
 * Booking opens one day before the journey date (journey date excluded):
 * 10:00 IST for AC classes, 11:00 IST for non-AC classes.
 */
export const TATKAL_CHARGE: Partial<Record<ClassCode, number>> = {
  "2S": 15,
  SL: 175,
  CC: 200,
  "3A": 350,
  "2A": 450,
  EC: 400,
};

/** AC First Class has no Tatkal quota. */
export function isTatkalClass(cls: ClassCode): boolean {
  return cls in TATKAL_CHARGE;
}

const AC_CLASSES: ClassCode[] = ["2A", "3A", "CC", "EC"];

export function isAcClass(cls: ClassCode) {
  return AC_CLASSES.includes(cls);
}

/** Opening time (IST) for the class group. */
export function openingTimeLabel(cls: ClassCode) {
  return isAcClass(cls) ? "10:00 AM" : "11:00 AM";
}

/** Epoch ms when the Tatkal window opens for a journey date + class. */
export function tatkalOpensAt(journeyDate: string, cls: ClassCode): number {
  const journey = new Date(`${journeyDate}T00:00:00+05:30`);
  const open = new Date(journey.getTime() - 24 * 60 * 60 * 1000);
  const day = open.toLocaleDateString("en-CA", { timeZone: "Asia/Kolkata" });
  return Date.parse(`${day}T${isAcClass(cls) ? "10" : "11"}:00:00+05:30`);
}

export type WindowState = "opens-later" | "open" | "closed";

/** Tatkal stays bookable from the opening moment until the journey date starts. */
export function windowState(journeyDate: string, cls: ClassCode, now: number): WindowState {
  const opensAt = tatkalOpensAt(journeyDate, cls);
  const journeyStart = Date.parse(`${journeyDate}T00:00:00+05:30`);
  if (now < opensAt) return "opens-later";
  if (now >= journeyStart) return "closed";
  return "open";
}

/** Human countdown such as "02h 14m 06s". */
export function countdown(ms: number) {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${String(h).padStart(2, "0")}h ${String(m).padStart(2, "0")}m ${String(s).padStart(2, "0")}s`;
}

function hash(seed: string) {
  let h = 2166136261;
  for (let i = 0; i < seed.length; i++) {
    h ^= seed.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export type TatkalSlot = {
  cls: ClassCode;
  charge: number;
  baseFare: number;
  fare: number;
  seats: number;
  opensAt: number;
  opensLabel: string;
};

/**
 * Deterministic Tatkal inventory (~10% of the class quota) so SSR and the
 * client agree. Swap for the live availability API when the backend lands.
 */
export function tatkalSlots(train: Train, date: string): TatkalSlot[] {
  return train.availability
    .filter((a) => isTatkalClass(a.cls))
    .map((a) => {
      const charge = TATKAL_CHARGE[a.cls] ?? 0;
      const seats = hash(`${train.number}-${a.cls}-${date}`) % 14;
      return {
        cls: a.cls,
        charge,
        baseFare: a.fare,
        fare: a.fare + charge,
        seats,
        opensAt: tatkalOpensAt(date, a.cls),
        opensLabel: openingTimeLabel(a.cls),
      };
    });
}

export const TATKAL_RULES = [
  "Booking opens one day before the journey date — 10:00 AM (IST) for AC classes and 11:00 AM (IST) for non-AC classes.",
  "Maximum 4 passengers per Tatkal ticket, and one original photo ID must be carried during the journey.",
  "Tatkal charges are per passenger and are added on top of the base fare.",
  "No refund on confirmed Tatkal tickets except for a cancelled or heavily delayed train.",
  "AC First Class (1A) has no Tatkal quota.",
];
