import { Link } from "@tanstack/react-router";
import { Clock3, Star, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { STORAGE_KEYS, useLocalList, type RecentSearch } from "@/lib/local-store";
import { useSavedStations } from "@/lib/local-store";
import { STATIONS, stationLabel } from "@/lib/rail-data";

export function RecentSearches() {
  const { items, remove, clear } = useLocalList<RecentSearch>(STORAGE_KEYS.recentSearches, 6);
  const { saved, toggle } = useSavedStations();

  if (items.length === 0 && saved.length === 0) return null;

  return (
    <div className="mt-4 space-y-4">
      {items.length > 0 && (
        <section aria-labelledby="recent-searches-title">
          <div className="flex items-center gap-2">
            <Clock3 className="size-4 text-muted-foreground" aria-hidden="true" />
            <h2 id="recent-searches-title" className="text-sm font-semibold">
              Recent searches
            </h2>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="ml-auto min-h-11"
              onClick={clear}
            >
              Clear
            </Button>
          </div>
          <ul className="mt-2 flex flex-wrap gap-2">
            {items.map((s) => (
              <li key={`${s.from}-${s.to}-${s.date}-${s.cls}-${s.quota}`}>
                <span className="inline-flex items-center rounded-full border border-border bg-card pr-1 text-card-foreground">
                  <Link
                    to="/trains"
                    search={{ from: s.from, to: s.to, date: s.date, cls: s.cls, quota: s.quota }}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                    aria-label={`Search again: ${stationLabel(s.from)} to ${stationLabel(s.to)} on ${s.date}`}
                  >
                    <span className="font-medium">
                      {s.from} → {s.to}
                    </span>
                    <span className="text-xs text-muted-foreground">{s.date}</span>
                  </Link>
                  <button
                    type="button"
                    onClick={() =>
                      remove((x) => x.from === s.from && x.to === s.to && x.date === s.date)
                    }
                    aria-label={`Remove ${s.from} to ${s.to} from recent searches`}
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

      {saved.length > 0 && (
        <section aria-labelledby="saved-stations-title">
          <div className="flex items-center gap-2">
            <Star className="size-4 fill-accent text-accent" aria-hidden="true" />
            <h2 id="saved-stations-title" className="text-sm font-semibold">
              Saved stations
            </h2>
          </div>
          <ul className="mt-2 flex flex-wrap gap-2">
            {saved.map((code) => {
              const station = STATIONS.find((s) => s.code === code);
              return (
                <li key={code}>
                  <button
                    type="button"
                    onClick={() => toggle(code)}
                    aria-label={`Remove ${station?.name ?? code} from saved stations`}
                    className="inline-flex min-h-11 items-center gap-2 rounded-full border border-border bg-card px-4 text-sm text-card-foreground focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring"
                  >
                    {station?.name ?? code}
                    <span className="font-mono text-xs text-muted-foreground">{code}</span>
                    <X className="size-3.5 text-muted-foreground" aria-hidden="true" />
                  </button>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </div>
  );
}
