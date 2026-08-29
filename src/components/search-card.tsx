import { useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { CalendarDays, Search, ArrowLeftRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { StationCombobox } from "@/components/station-combobox";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

import { QUOTAS, CLASS_LABELS, type ClassCode } from "@/lib/rail-data";

function todayISO(offset = 0) {
  const d = new Date();
  d.setDate(d.getDate() + offset);
  return d.toISOString().slice(0, 10);
}

export function SearchCard({
  initial,
}: {
  initial?: { from?: string; to?: string; date?: string; cls?: string; quota?: string };
}) {
  const navigate = useNavigate();
  const [from, setFrom] = useState(initial?.from ?? "");
  const [to, setTo] = useState(initial?.to ?? "");
  const [date, setDate] = useState(initial?.date ?? todayISO());
  const [cls, setCls] = useState(initial?.cls ?? "ALL");
  const [quota, setQuota] = useState(initial?.quota ?? "General");
  const [error, setError] = useState("");

  const swap = () => {
    setFrom(to);
    setTo(from);
  };

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!from || !to) {
      setError("Please select both origin and destination stations.");
      return;
    }
    setError("");
    navigate({ to: "/trains", search: { from, to, date, cls, quota } });
  };

  return (
    <form
      onSubmit={submit}
      className="rounded-2xl border border-border bg-card p-4 text-card-foreground shadow-rail sm:p-5"
    >
      <div className="grid gap-3 md:grid-cols-[1fr_auto_1fr]">
        <div className="space-y-1.5">
          <Label htmlFor="from">From</Label>
          <StationCombobox
            id="from"
            label="From station"
            value={from}
            onChange={setFrom}
            exclude={to}
          />
        </div>

        <div className="flex items-end justify-center pb-1">
          <Button
            type="button"
            variant="outline"
            size="icon"
            onClick={swap}
            aria-label="Swap stations"
            className="size-11 rounded-full"
          >
            <ArrowLeftRight className="size-4" aria-hidden="true" />
          </Button>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="to">To</Label>
          <StationCombobox id="to" label="To station" value={to} onChange={setTo} exclude={from} />
        </div>
      </div>

      <div className="mt-3 grid gap-3 sm:grid-cols-3">
        <div className="space-y-1.5">
          <Label htmlFor="date">Journey date</Label>
          <div className="relative">
            <CalendarDays
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
            />
            <Input
              id="date"
              type="date"
              value={date}
              min={todayISO()}
              onChange={(e) => setDate(e.target.value)}
              className="h-12 pl-9"
            />
          </div>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="cls">Class</Label>
          <Select value={cls} onValueChange={setCls}>
            <SelectTrigger id="cls" className="h-12 w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="ALL">All classes</SelectItem>
              {(Object.keys(CLASS_LABELS) as ClassCode[]).map((c) => (
                <SelectItem key={c} value={c}>
                  {CLASS_LABELS[c]} ({c})
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
        <div className="space-y-1.5">
          <Label htmlFor="quota">Quota</Label>
          <Select value={quota} onValueChange={setQuota}>
            <SelectTrigger id="quota" className="h-12 w-full">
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
      </div>

      {error && (
        <div className="mt-3 rounded-lg border border-destructive/30 bg-destructive/10 p-2.5 text-xs text-destructive">
          {error}
        </div>
      )}

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button type="submit" size="lg" className="h-12 flex-1 sm:flex-none sm:px-10">
          <Search className="size-4" aria-hidden="true" /> Search trains
        </Button>
        <div className="flex gap-2 text-xs text-muted-foreground">
          {[0, 1, 2].map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => setDate(todayISO(d))}
              className="min-h-11 rounded-full border border-border px-3 py-1.5 transition-colors hover:bg-secondary focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
            >
              {d === 0 ? "Today" : d === 1 ? "Tomorrow" : "Day after"}
            </button>
          ))}
        </div>
      </div>
    </form>
  );
}
