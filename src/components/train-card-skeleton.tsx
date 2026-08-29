import { Skeleton } from "@/components/ui/skeleton";
import { RailLoader } from "@/components/ui/rail-loader";

export function TrainCardSkeleton() {
  return (
    <div className="rounded-2xl border border-border bg-card p-5 shadow-rail">
      <div className="flex items-start justify-between gap-4">
        <div className="space-y-2">
          <Skeleton className="h-5 w-56" />
          <Skeleton className="h-3.5 w-32" />
        </div>
        <Skeleton className="h-6 w-16 rounded-full" />
      </div>
      <div className="mt-5 grid grid-cols-3 items-center gap-3">
        <div className="space-y-2">
          <Skeleton className="h-6 w-16" />
          <Skeleton className="h-3 w-20" />
        </div>
        <Skeleton className="mx-auto h-3 w-24" />
        <div className="ml-auto space-y-2">
          <Skeleton className="h-6 w-16" />
          <Skeleton className="h-3 w-20" />
        </div>
      </div>
      <div className="mt-5 flex flex-wrap gap-2">
        {[0, 1, 2, 3].map((i) => (
          <Skeleton key={i} className="h-14 w-28 rounded-xl" />
        ))}
      </div>
    </div>
  );
}

export function TrainResultsSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="space-y-4">
      <div className="flex items-center justify-center gap-2 py-2 text-sm text-muted-foreground">
        <RailLoader className="size-12" label="Loading trains" />
        <span>Finding trains on this route…</span>
      </div>
      <div className="space-y-4" aria-hidden="true">
        {Array.from({ length: count }, (_, i) => (
          <TrainCardSkeleton key={i} />
        ))}
      </div>
    </div>
  );
}
