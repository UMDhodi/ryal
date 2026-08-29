import { Link } from "@tanstack/react-router";
import { Clock, IndianRupee, Star, Utensils } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  CLASS_LABELS,
  formatDuration,
  stationLabel,
  type Train,
  type Availability,
} from "@/lib/rail-data";

function statusTone(a: Availability) {
  if (a.status === "AVAILABLE") return "border-success/40 bg-success/10 text-success";
  if (a.status === "RAC") return "border-warning/50 bg-warning/15 text-warning-foreground";
  return "border-destructive/35 bg-destructive/10 text-destructive";
}

export function TrainCard({
  train,
  date,
  quota = "General",
}: {
  train: Train;
  date: string;
  quota?: string;
}) {
  return (
    <article className="card-lift overflow-hidden rounded-2xl border border-border bg-card shadow-rail">
      <div className="flex flex-wrap items-start gap-4 p-5">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono text-sm font-semibold text-muted-foreground">
              {train.number}
            </span>
            <h3 className="truncate text-base font-semibold">{train.name}</h3>
            <Badge variant="secondary">{train.type}</Badge>
            {train.pantry && (
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                <Utensils className="size-3.5" aria-hidden="true" /> Pantry
              </span>
            )}
          </div>

          <div className="mt-4 flex items-center gap-4">
            <div>
              <p className="font-display text-2xl font-bold">{train.departure}</p>
              <p className="text-xs text-muted-foreground">{stationLabel(train.from)}</p>
            </div>
            <div className="flex flex-1 flex-col items-center gap-1.5">
              <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                <Clock className="size-3.5" aria-hidden="true" />{" "}
                {formatDuration(train.durationMins)}
              </span>
              <div className="rail-track w-full" aria-hidden="true" />
              <span className="text-[11px] text-muted-foreground">
                Runs {train.days.length === 7 ? "daily" : train.days.join(" ")}
              </span>
            </div>
            <div className="text-right">
              <p className="font-display text-2xl font-bold">{train.arrival}</p>
              <p className="text-xs text-muted-foreground">{stationLabel(train.to)}</p>
            </div>
          </div>
        </div>

        <div className="flex shrink-0 flex-col items-end gap-1 text-sm">
          <span className="inline-flex items-center gap-1 font-medium">
            <Star className="size-3.5 fill-accent text-accent" aria-hidden="true" />
            <span className="sr-only">Rating</span>
            {train.rating}
          </span>
          <span className="text-xs text-muted-foreground">{train.punctuality}% on time</span>
        </div>
      </div>

      <div className="flex flex-wrap gap-2 border-t border-dashed border-border bg-secondary/40 p-4">
        {train.availability.map((a) => (
          <Link
            key={a.cls}
            to="/book"
            search={{
              train: train.number,
              from: train.from,
              to: train.to,
              date,
              cls: a.cls,
              quota,
            }}
            aria-label={`Book ${CLASS_LABELS[a.cls]}, ${a.status === "AVAILABLE" ? `${a.count} seats available` : a.status === "RAC" ? `RAC ${a.count}` : `waiting list ${a.count}`}, fare ${a.fare} rupees, ${a.probability} percent chance of confirmation`}
            className={`min-w-[9.5rem] rounded-xl border px-3 py-2 text-left transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring ${statusTone(a)}`}
          >
            <div className="flex items-center justify-between text-xs font-semibold">
              <span>{a.cls}</span>
              <span className="inline-flex items-center text-foreground">
                <IndianRupee className="size-3" aria-hidden="true" />
                {a.fare}
              </span>
            </div>
            <div className="mt-1 text-xs font-medium">
              {a.status === "AVAILABLE"
                ? `AVL ${a.count}`
                : a.status === "RAC"
                  ? `RAC ${a.count}`
                  : `WL ${a.count}`}
            </div>
            <div className="text-[11px] opacity-80">{a.probability}% chance</div>
          </Link>
        ))}
        <Button asChild className="ml-auto min-h-11 self-center px-8">
          <Link
            to="/book"
            search={{
              train: train.number,
              from: train.from,
              to: train.to,
              date,
              cls: train.availability[0]?.cls ?? "",
              quota,
            }}
            aria-label={`Book train ${train.number} ${train.name}`}
          >
            Book now
          </Link>
        </Button>
      </div>
    </article>
  );
}
