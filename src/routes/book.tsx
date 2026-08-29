import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookmarkPlus,
  CheckCircle2,
  ChevronDown,
  Download,
  IndianRupee,
  ReceiptIndianRupee,
  ShieldCheck,
  TrainFront,
  UserRound,
  X,
} from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  CLASS_LABELS,
  formatDuration,
  searchTrains,
  stationLabel,
  type Availability,
  type ClassCode,
} from "@/lib/rail-data";
import { usePassengerProfiles, profileId } from "@/lib/passengers";
import { getBooking, saveBooking, type Booking } from "@/lib/booking-store";
import { downloadTicketPdf } from "@/lib/ticket-pdf";
import { ShareBookingCard } from "@/components/share-booking";
import { PaymentMethods } from "@/components/payment-methods";
import { TATKAL_CHARGE, openingTimeLabel, windowState } from "@/lib/tatkal";
import { InfoTip, TatkalHelpDialog } from "@/components/tatkal-help";
import { formatRupees, paymentMethod, useWallet } from "@/lib/wallet";
import { CancelBookingDialog } from "@/components/cancel-booking-dialog";
import { TicketPrintModal } from "@/components/ticket-print-modal";
import { TicketQrCard } from "@/components/ticket-qr-card";
import { RequireAuth } from "@/components/require-auth";

type BookSearch = {
  train: string;
  from: string;
  to: string;
  date: string;
  cls: string;
  quota: string;
};

export const Route = createFileRoute("/book")({
  validateSearch: (search: Record<string, unknown>): BookSearch => ({
    // Numeric-looking search params arrive as numbers, so coerce to a string.
    train: search["train"] == null ? "" : String(search["train"]),
    from: (search["from"] as string) || "",
    to: (search["to"] as string) || "",
    date: (search["date"] as string) || new Date().toISOString().slice(0, 10),
    cls: (search["cls"] as string) || "",
    quota: (search["quota"] as string) || "General",
  }),
  head: () => ({
    meta: [
      { title: "Book Train Tickets — Seats & Summary | Rayl" },
      {
        name: "description",
        content:
          "Pick your class and berth preference, add passengers and confirm your journey summary before booking.",
      },
      { property: "og:title", content: "Book Train Tickets | Rayl" },
      {
        property: "og:description",
        content: "Class and seat selection with a clear journey summary confirmation step.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: () => (
    <RequireAuth
      title="Sign in to Book Tickets"
      description="Please sign in or create an account to select berths, add passengers, and complete your train ticket booking."
    >
      <BookPage />
    </RequireAuth>
  ),
});

const BERTHS = ["No preference", "Lower", "Middle", "Upper", "Side lower", "Window"];
const STEPS = ["Seats & class", "Passengers", "Review & confirm"];

type Passenger = { name: string; age: string; gender: string; berth: string };

function emptyPassenger(): Passenger {
  return { name: "", age: "", gender: "Male", berth: "No preference" };
}

function BookPage() {
  const search = Route.useSearch();
  const navigate = useNavigate();
  const train = useMemo(
    () => searchTrains(search.from, search.to, search.date).find((t) => t.number === search.train),
    [search.from, search.to, search.date, search.train],
  );

  const [step, setStep] = useState(0);
  const [cls, setCls] = useState<ClassCode | "">((search.cls as ClassCode) || "");
  const [passengers, setPassengers] = useState<Passenger[]>([emptyPassenger()]);
  const [confirmed, setConfirmed] = useState<Booking | null>(null);
  const [method, setMethod] = useState("upi");
  const [payError, setPayError] = useState("");
  const [showBreakdown, setShowBreakdown] = useState(false);
  const wallet = useWallet();
  const { profiles, save: saveProfile, removeProfile, has } = usePassengerProfiles();

  const setPassenger = (index: number, patch: Partial<Passenger>) =>
    setPassengers((prev) => prev.map((x, j) => (j === index ? { ...x, ...patch } : x)));

  const [topupMethod, setTopupMethod] = useState("upi");
  const [topupNote, setTopupNote] = useState("");

  const topUp = (amount: number) => {
    wallet.addMoney(amount, topupMethod);
    setPayError("");
    setTopupNote(
      `${formatRupees(amount)} added via ${paymentMethod(topupMethod)?.label ?? topupMethod}. You can complete checkout now.`,
    );
  };

  const confirmBooking = () => {
    if (!train || !cls) return;
    let walletDebit = 0;
    let walletBalanceAfter = wallet.balance;
    if (method === "wallet") {
      if (!wallet.pay(total, `Ticket for ${train.number} ${train.name}`)) {
        setPayError(
          "Wallet balance is too low for this booking. Top up below or pick another method.",
        );
        return;
      }
      walletDebit = total;
      walletBalanceAfter = wallet.balance - total;
    }
    setPayError("");
    const pnr = String(Math.floor(1000000000 + Math.random() * 8999999999)).slice(0, 10);
    const coachPrefix =
      cls === "1A"
        ? "H"
        : cls === "2A"
          ? "A"
          : cls === "3A"
            ? "B"
            : cls === "CC"
              ? "C"
              : cls === "EC"
                ? "E"
                : cls === "2S"
                  ? "D"
                  : "S";
    const coachNum = 1 + Math.floor(Math.random() * 3);
    const startSeat = 7 + Math.floor(Math.random() * 35);

    const booking: Booking = {
      pnr,
      trainNumber: train.number,
      trainName: train.name,
      from: train.from,
      to: train.to,
      date: search.date,
      departure: train.departure,
      arrival: train.arrival,
      cls,
      quota: search.quota,
      passengers: passengers.map((p, i) => {
        const berthChoice =
          p.berth && p.berth !== "No preference"
            ? p.berth
            : i % 3 === 0
              ? "Lower"
              : i % 3 === 1
                ? "Middle"
                : "Upper";
        return {
          ...p,
          coach: `${coachPrefix}${coachNum}`,
          seat: String(startSeat + i * 2),
          berth: berthChoice,
        };
      }),
      fare,
      convenience,
      total,
      bookedAt: Date.now(),
      paidWith: method,
      walletDebit,
      walletBalanceAfter,
      paymentRef: `RS${Date.now().toString().slice(-10)}`,
      paymentStatus: method === "wallet" ? "captured" : "authorised",
    };

    // Auto-save passengers to the user's master traveller list in Firestore & local store
    passengers.forEach((p) => {
      if (p.name.trim().length > 1 && p.age) {
        saveProfile({
          name: p.name.trim(),
          age: p.age,
          gender: p.gender || "Male",
          berth: p.berth || "No preference",
        });
      }
    });

    saveBooking(booking);
    if (!getBooking(pnr)) {
      // Ticketing failed after the money moved — reverse the wallet debit immediately.
      if (walletDebit > 0) {
        wallet.refund(walletDebit, `Refund · failed payment for ${train.number} ${train.name}`);
      }
      setPayError(
        walletDebit > 0
          ? `Payment could not be completed. ${formatRupees(walletDebit)} has been refunded to your wallet.`
          : "Payment could not be completed. No amount was charged.",
      );
      return;
    }
    setConfirmed(booking);
  };

  const selected: Availability | undefined = train?.availability.find((a) => a.cls === cls);
  const fare = selected?.fare ?? 0;
  const isTatkal = search.quota.includes("Tatkal");
  const tatkalFee =
    isTatkal && cls ? (TATKAL_CHARGE[cls as ClassCode] ?? 0) * passengers.length : 0;
  const convenience = passengers.length * 20 + tatkalFee;
  const total = fare * passengers.length + convenience;
  const walletShort = method === "wallet" && wallet.ready && wallet.balance < total;
  const shortfall = Math.max(0, total - wallet.balance);

  const passengersValid = passengers.every(
    (p) => p.name.trim().length > 1 && Number(p.age) > 0 && Number(p.age) < 121,
  );

  if (!train) {
    return (
      <div className="min-h-screen">
        <SiteHeader />
        <main id="main-content" className="mx-auto max-w-2xl px-4 py-20 text-center">
          <TrainFront className="mx-auto size-8 text-muted-foreground" aria-hidden="true" />
          <h1 className="mt-4 font-display text-2xl font-bold">Train not found</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            This booking link is missing a valid train. Search again to pick a service.
          </p>
          <Button asChild className="mt-6 min-h-11">
            <Link
              to="/trains"
              search={{
                from: search.from,
                to: search.to,
                date: search.date,
                cls: "ALL",
                quota: search.quota,
              }}
            >
              Find trains
            </Link>
          </Button>
        </main>
        <SiteFooter />
      </div>
    );
  }

  if (confirmed) {
    return (
      <div className="min-h-screen">
        <SiteHeader />
        <main id="main-content" className="mx-auto max-w-2xl px-4 py-16">
          <div className="rounded-2xl border border-border bg-card p-8 text-center shadow-rail">
            <CheckCircle2 className="mx-auto size-12 text-success" aria-hidden="true" />
            <h1 className="mt-4 font-display text-2xl font-bold">Booking confirmed</h1>
            <p className="mt-2 text-sm text-muted-foreground">
              {train.number} · {train.name} — {stationLabel(train.from)} to {stationLabel(train.to)}
            </p>
            <p className="mt-4 font-mono text-lg font-semibold" aria-live="polite">
              PNR {confirmed.pnr}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Paid {formatRupees(confirmed.total)} via{" "}
              {paymentMethod(confirmed.paidWith ?? "")?.label ?? "UPI"}
              {confirmed.paidWith === "wallet"
                ? ` — ${formatRupees(confirmed.walletDebit ?? 0)} deducted, wallet balance now ${formatRupees(confirmed.walletBalanceAfter ?? 0)}`
                : " — payment captured instantly"}
              . Demo booking, no real payment was taken and no seat was reserved.
            </p>
            <div className="mt-6 flex flex-wrap justify-center gap-3">
              <TicketPrintModal
                booking={confirmed}
                trigger={
                  <Button type="button" className="min-h-11 gap-1.5">
                    <Download className="size-4" aria-hidden="true" /> Print / Download PDF
                  </Button>
                }
              />
              <CancelBookingDialog
                booking={confirmed}
                onCancelled={(updated) => setConfirmed(updated)}
                trigger={
                  <Button type="button" variant="destructive" className="min-h-11 gap-1.5">
                    <X className="size-4" aria-hidden="true" /> Cancel Ticket
                  </Button>
                }
              />
              <Button asChild variant="outline" className="min-h-11">
                <Link to="/receipt" search={{ pnr: confirmed.pnr }}>
                  <ReceiptIndianRupee className="size-4" aria-hidden="true" /> View receipt
                </Link>
              </Button>
              <Button asChild variant="outline" className="min-h-11">
                <Link to="/booking" search={{ pnr: confirmed.pnr }}>
                  Track booking status
                </Link>
              </Button>
              <Button asChild variant="ghost" className="min-h-11">
                <Link to="/">Back to home</Link>
              </Button>
            </div>
          </div>
          <div className="mt-6">
            <TicketQrCard booking={confirmed} />
          </div>
          <div className="mt-6 text-left">
            <ShareBookingCard booking={confirmed} />
          </div>
        </main>
        <SiteFooter />
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <SiteHeader />
      <main id="main-content" className="mx-auto max-w-3xl px-4 py-10">
        <Button
          variant="ghost"
          size="sm"
          className="min-h-11"
          onClick={() =>
            navigate({
              to: "/trains",
              search: {
                from: search.from,
                to: search.to,
                date: search.date,
                cls: "ALL",
                quota: search.quota,
              },
            })
          }
        >
          <ArrowLeft className="size-4" aria-hidden="true" /> Back to results
        </Button>

        <header className="mt-3">
          <h1 className="font-display text-2xl font-bold sm:text-3xl">
            {train.number} · {train.name}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
            {stationLabel(train.from)} {train.departure} → {stationLabel(train.to)} {train.arrival}{" "}
            · {formatDuration(train.durationMins)} · {new Date(search.date).toDateString()}
          </p>
        </header>

        <ol className="mt-6 flex flex-wrap gap-2" aria-label="Booking steps">
          {STEPS.map((label, i) => (
            <li key={label} className="flex-1">
              <div
                aria-current={i === step ? "step" : undefined}
                className={`rounded-xl border px-3 py-2 text-sm ${
                  i === step
                    ? "border-primary bg-primary text-primary-foreground"
                    : i < step
                      ? "border-success/40 bg-success/10 text-success"
                      : "border-border bg-card text-muted-foreground"
                }`}
              >
                <span className="font-mono text-xs">{i + 1}</span>{" "}
                <span className="font-medium">{label}</span>
              </div>
            </li>
          ))}
        </ol>

        <section className="mt-6 rounded-2xl border border-border bg-card p-5 shadow-rail">
          {step === 0 && (
            <>
              <h2 className="font-display text-lg font-semibold">Choose your class</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Fares are per passenger for the {search.quota.toLowerCase()} quota.
              </p>
              {isTatkal && (
                <div
                  className="mt-3 rounded-xl border border-accent/40 bg-accent/10 p-3 text-sm"
                  role="note"
                >
                  <p>
                    <strong>Tatkal quota.</strong> Window opens one day before travel at{" "}
                    {openingTimeLabel((cls || "3A") as ClassCode)} IST
                    {cls
                      ? windowState(search.date, cls, Date.now()) === "open"
                        ? " · open now"
                        : ""
                      : ""}
                    . Tatkal charges apply per passenger, maximum 4 passengers, original photo ID
                    mandatory, and confirmed Tatkal tickets are non-refundable.
                  </p>
                  <TatkalHelpDialog className="mt-3" />
                </div>
              )}
              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                {train.availability.map((a) => {
                  const active = a.cls === cls;
                  return (
                    <button
                      key={a.cls}
                      type="button"
                      onClick={() => setCls(a.cls)}
                      aria-pressed={active}
                      aria-label={`${CLASS_LABELS[a.cls]}, fare ${a.fare} rupees, ${a.status === "AVAILABLE" ? `${a.count} seats available` : `${a.status} ${a.count}`}`}
                      className={`rounded-xl border p-4 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${
                        active
                          ? "border-primary bg-primary/5"
                          : "border-border hover:bg-secondary/50"
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-semibold">{CLASS_LABELS[a.cls]}</span>
                        <span className="inline-flex items-center font-semibold">
                          <IndianRupee className="size-3.5" aria-hidden="true" />
                          {a.fare}
                        </span>
                      </div>
                      <p className="mt-1 text-xs text-muted-foreground">
                        {a.cls} ·{" "}
                        {a.status === "AVAILABLE"
                          ? `AVL ${a.count}`
                          : a.status === "RAC"
                            ? `RAC ${a.count}`
                            : `WL ${a.count}`}{" "}
                        · {a.probability}% chance
                      </p>
                    </button>
                  );
                })}
              </div>
            </>
          )}

          {step === 1 && (
            <>
              <h2 className="font-display text-lg font-semibold">Passenger details</h2>

              {profiles.length > 0 && (
                <section
                  className="mt-4 rounded-xl border border-border bg-secondary/40 p-4"
                  aria-labelledby="saved-travellers"
                >
                  <h3 id="saved-travellers" className="text-sm font-semibold">
                    Saved travellers
                  </h3>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Tap a traveller to auto-fill the next empty passenger form.
                  </p>
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {profiles.map((prof) => (
                      <li key={prof.id}>
                        <span className="inline-flex items-center rounded-full border border-border bg-card pr-1 text-card-foreground">
                          <button
                            type="button"
                            onClick={() => {
                              const emptyIndex = passengers.findIndex((x) => !x.name.trim());
                              const target = emptyIndex === -1 ? passengers.length : emptyIndex;
                              const filled = {
                                name: prof.name,
                                age: prof.age,
                                gender: prof.gender,
                                berth: prof.berth,
                              };
                              if (emptyIndex === -1) {
                                if (passengers.length >= 6) return;
                                setPassengers([...passengers, filled]);
                              } else {
                                setPassenger(target, filled);
                              }
                            }}
                            aria-label={`Auto-fill ${prof.name}, age ${prof.age}`}
                            className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                          >
                            <UserRound
                              className="size-4 text-muted-foreground"
                              aria-hidden="true"
                            />
                            <span className="font-medium">{prof.name}</span>
                            <span className="text-xs text-muted-foreground">
                              {prof.age} · {prof.gender}
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => removeProfile(prof.id)}
                            aria-label={`Delete saved traveller ${prof.name}`}
                            className="inline-flex size-9 items-center justify-center rounded-full text-muted-foreground hover:text-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                          >
                            <X className="size-3.5" aria-hidden="true" />
                          </button>
                        </span>
                      </li>
                    ))}
                  </ul>
                </section>
              )}

              <ul className="mt-4 space-y-4">
                {passengers.map((p, i) => (
                  <li key={i} className="rounded-xl border border-border p-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-sm font-semibold">Passenger {i + 1}</h3>
                      <div className="flex items-center gap-1">
                        {p.name.trim().length > 1 && Number(p.age) > 0 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="min-h-11"
                            disabled={has(profileId(p.name, p.age))}
                            onClick={() => saveProfile(p)}
                            aria-label={`Save ${p.name} as a traveller profile`}
                          >
                            <BookmarkPlus className="size-4" aria-hidden="true" />
                            {has(profileId(p.name, p.age)) ? "Saved" : "Save traveller"}
                          </Button>
                        )}
                        {passengers.length > 1 && (
                          <Button
                            type="button"
                            variant="ghost"
                            size="sm"
                            className="min-h-11"
                            onClick={() => setPassengers(passengers.filter((_, j) => j !== i))}
                            aria-label={`Remove passenger ${i + 1}`}
                          >
                            Remove
                          </Button>
                        )}
                      </div>
                    </div>
                    <div className="mt-3 grid gap-3 sm:grid-cols-2">
                      <div className="space-y-1.5">
                        <Label htmlFor={`name-${i}`}>Full name</Label>
                        <Input
                          id={`name-${i}`}
                          value={p.name}
                          onChange={(e) =>
                            setPassengers(
                              passengers.map((x, j) =>
                                j === i ? { ...x, name: e.target.value } : x,
                              ),
                            )
                          }
                          className="h-12"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor={`age-${i}`}>Age</Label>
                        <Input
                          id={`age-${i}`}
                          inputMode="numeric"
                          maxLength={3}
                          value={p.age}
                          onChange={(e) =>
                            setPassengers(
                              passengers.map((x, j) =>
                                j === i ? { ...x, age: e.target.value.replace(/\D/g, "") } : x,
                              ),
                            )
                          }
                          className="h-12"
                        />
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor={`gender-${i}`}>Gender</Label>
                        <Select
                          value={p.gender}
                          onValueChange={(v) =>
                            setPassengers(
                              passengers.map((x, j) => (j === i ? { ...x, gender: v } : x)),
                            )
                          }
                        >
                          <SelectTrigger id={`gender-${i}`} className="h-12 w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {["Male", "Female", "Other"].map((g) => (
                              <SelectItem key={g} value={g}>
                                {g}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="space-y-1.5">
                        <Label htmlFor={`berth-${i}`}>Berth preference</Label>
                        <Select
                          value={p.berth}
                          onValueChange={(v) =>
                            setPassengers(
                              passengers.map((x, j) => (j === i ? { ...x, berth: v } : x)),
                            )
                          }
                        >
                          <SelectTrigger id={`berth-${i}`} className="h-12 w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {BERTHS.map((b) => (
                              <SelectItem key={b} value={b}>
                                {b}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
              {passengers.length < 6 && (
                <Button
                  type="button"
                  variant="outline"
                  className="mt-4 min-h-11"
                  onClick={() => setPassengers([...passengers, emptyPassenger()])}
                >
                  Add passenger
                </Button>
              )}
              {!passengersValid && (
                <p className="mt-3 text-sm text-muted-foreground">
                  Add a name and a valid age for every passenger to continue.
                </p>
              )}
            </>
          )}

          {step === 2 && (
            <>
              <h2 className="font-display text-lg font-semibold">Journey summary</h2>
              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-muted-foreground">Train</dt>
                  <dd className="font-medium">
                    {train.number} · {train.name}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Date</dt>
                  <dd className="font-medium">{new Date(search.date).toDateString()}</dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">From</dt>
                  <dd className="font-medium">
                    {stationLabel(train.from)} · {train.departure}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">To</dt>
                  <dd className="font-medium">
                    {stationLabel(train.to)} · {train.arrival}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Class & quota</dt>
                  <dd className="font-medium">
                    {cls ? CLASS_LABELS[cls] : "—"} · {search.quota}
                  </dd>
                </div>
                <div>
                  <dt className="text-muted-foreground">Availability</dt>
                  <dd className="font-medium">
                    {selected
                      ? selected.status === "AVAILABLE"
                        ? `AVL ${selected.count}`
                        : `${selected.status} ${selected.count} · ${selected.probability}% chance`
                      : "—"}
                  </dd>
                </div>
              </dl>

              <ul className="mt-5 divide-y divide-border rounded-xl border border-border">
                {passengers.map((p, i) => (
                  <li key={i} className="flex flex-wrap items-center gap-3 px-4 py-3 text-sm">
                    <span className="flex size-8 items-center justify-center rounded-full bg-secondary text-xs font-semibold">
                      {i + 1}
                    </span>
                    <span className="font-medium">{p.name}</span>
                    <span className="text-muted-foreground">
                      {p.age} · {p.gender}
                    </span>
                    <Badge variant="secondary" className="ml-auto">
                      {p.berth}
                    </Badge>
                  </li>
                ))}
              </ul>

              <div className="mt-5 space-y-2 rounded-xl bg-secondary/50 p-4 text-sm">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-semibold">
                    Fare breakdown
                    <InfoTip label="How the fare is calculated">
                      Total = (base fare{tatkalFee > 0 ? " + Tatkal charge" : ""} + ₹20 convenience
                      fee) × {passengers.length} passenger{passengers.length > 1 ? "s" : ""}.
                    </InfoTip>
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    className="min-h-9"
                    aria-expanded={showBreakdown}
                    aria-controls="fare-breakdown-details"
                    onClick={() => setShowBreakdown((v) => !v)}
                  >
                    {showBreakdown ? "Hide details" : "View details"}
                    <ChevronDown
                      className={`size-4 transition-transform ${showBreakdown ? "rotate-180" : ""}`}
                      aria-hidden="true"
                    />
                  </Button>
                </div>

                <div className="flex justify-between">
                  <span>Base fare × {passengers.length}</span>
                  <span className="font-mono">₹{fare * passengers.length}</span>
                </div>
                {tatkalFee > 0 && (
                  <div className="flex justify-between">
                    <span>Tatkal charge × {passengers.length}</span>
                    <span className="font-mono">₹{tatkalFee}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span>Convenience fee</span>
                  <span className="font-mono">₹{convenience - tatkalFee}</span>
                </div>

                {showBreakdown && (
                  <div
                    id="fare-breakdown-details"
                    className="space-y-3 rounded-lg border border-border bg-background/60 p-3"
                  >
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                      Per passenger
                    </p>
                    <ul className="space-y-3">
                      {passengers.map((p, i) => {
                        const perTatkal = tatkalFee / passengers.length;
                        const perTotal = fare + perTatkal + 20;
                        return (
                          <li key={i} className="space-y-1">
                            <div className="flex justify-between font-medium">
                              <span>
                                {i + 1}. {p.name || `Passenger ${i + 1}`}
                              </span>
                              <span className="font-mono">₹{perTotal}</span>
                            </div>
                            <dl className="space-y-0.5 pl-4 text-xs text-muted-foreground">
                              <div className="flex justify-between">
                                <dt>Base fare · {cls ? CLASS_LABELS[cls as ClassCode] : "—"}</dt>
                                <dd className="font-mono">₹{fare}</dd>
                              </div>
                              {perTatkal > 0 && (
                                <div className="flex justify-between">
                                  <dt>Tatkal charge</dt>
                                  <dd className="font-mono">₹{perTatkal}</dd>
                                </div>
                              )}
                              <div className="flex justify-between">
                                <dt>Convenience fee</dt>
                                <dd className="font-mono">₹20</dd>
                              </div>
                            </dl>
                          </li>
                        );
                      })}
                    </ul>
                    <div className="flex justify-between border-t border-border pt-2 text-xs text-muted-foreground">
                      <span>
                        {passengers.length} × ₹{fare + tatkalFee / passengers.length + 20}
                      </span>
                      <span className="font-mono">₹{total}</span>
                    </div>
                  </div>
                )}

                <div className="flex justify-between border-t border-border pt-2 text-base font-semibold">
                  <span>Total payable</span>
                  <span className="font-mono">₹{total}</span>
                </div>
              </div>

              <PaymentMethods
                value={method}
                onChange={(id) => {
                  setMethod(id);
                  setPayError("");
                }}
                walletBalance={wallet.balance}
                amount={total}
              />

              {walletShort && (
                <section
                  className="mt-4 rounded-xl border border-warning/60 bg-warning/10 p-4"
                  role="alert"
                  aria-labelledby="wallet-short-title"
                >
                  <h3
                    id="wallet-short-title"
                    className="inline-flex items-center gap-2 text-sm font-semibold text-warning-foreground"
                  >
                    <AlertTriangle className="size-4" aria-hidden="true" /> Wallet balance is short
                    by {formatRupees(shortfall)}
                  </h3>
                  <p className="mt-1 text-sm text-muted-foreground">
                    Your wallet has {formatRupees(wallet.balance)} but this booking costs{" "}
                    {formatRupees(total)}. Top up instantly below, or switch to a UPI / card option
                    to continue. Checkout stays locked until the wallet covers the full amount.
                  </p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <Button type="button" className="min-h-11" onClick={() => topUp(shortfall)}>
                      Add exactly {formatRupees(shortfall)}
                    </Button>
                    {[500, 1000, 2000].map((amt) => (
                      <Button
                        key={amt}
                        type="button"
                        variant="outline"
                        className="min-h-11"
                        onClick={() => topUp(amt)}
                      >
                        +{formatRupees(amt)}
                      </Button>
                    ))}
                    <Button asChild variant="ghost" className="min-h-11">
                      <Link to="/wallet">Open wallet</Link>
                    </Button>
                  </div>
                  <PaymentMethods
                    value={topupMethod}
                    onChange={setTopupMethod}
                    excludeWallet
                    label="Top up using"
                  />
                </section>
              )}

              {topupNote && (
                <p className="mt-3 text-sm text-success" role="status">
                  {topupNote}
                </p>
              )}

              {payError && (
                <p className="mt-3 text-sm text-destructive" role="alert">
                  {payError}{" "}
                  <Link to="/wallet" className="underline">
                    Add money to wallet
                  </Link>
                </p>
              )}

              <p className="mt-3 inline-flex items-center gap-2 text-xs text-muted-foreground">
                <ShieldCheck className="size-4" aria-hidden="true" /> Demo checkout — no payment is
                collected.
              </p>
            </>
          )}

          <div className="mt-6 flex flex-wrap items-center gap-3 border-t border-border pt-5">
            {step > 0 && (
              <Button
                type="button"
                variant="outline"
                className="min-h-11"
                onClick={() => setStep(step - 1)}
              >
                <ArrowLeft className="size-4" aria-hidden="true" /> Back
              </Button>
            )}
            <span className="ml-auto text-sm text-muted-foreground" aria-live="polite">
              {cls ? `${CLASS_LABELS[cls]} · ₹${total} total` : "Select a class to continue"}
            </span>
            {step < 2 ? (
              <Button
                type="button"
                className="min-h-11 px-8"
                disabled={step === 0 ? !cls : !passengersValid}
                onClick={() => setStep(step + 1)}
              >
                Continue <ArrowRight className="size-4" aria-hidden="true" />
              </Button>
            ) : (
              <Button
                type="button"
                className="min-h-11 px-8"
                disabled={walletShort}
                title={walletShort ? "Top up your wallet to continue" : undefined}
                onClick={confirmBooking}
              >
                {walletShort
                  ? `Add ${formatRupees(shortfall)} to continue`
                  : `Pay ${formatRupees(total)} & confirm`}
              </Button>
            )}
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
}
