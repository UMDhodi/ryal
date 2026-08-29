import { lazy, Suspense, useEffect, useState } from "react";
import { TrainFront } from "lucide-react";
import { useReducedMotion } from "@/hooks/use-reduced-motion";
import { cn } from "@/lib/utils";

// lottie-react touches the DOM on import, so keep it out of the SSR graph.
const Lottie = lazy(async () => {
  const { Lottie: LottieComp } = await import("lottie-react");
  return { default: LottieComp };
});

// Module-level cache: the JSON is fetched at most once per session and never
// ships in the initial bundle, so it can't block first render.
let animationCache: unknown = null;
let animationPromise: Promise<unknown> | null = null;

function loadAnimation() {
  if (animationCache) return Promise.resolve(animationCache);
  animationPromise ??= import("@/assets/loading-train.json")
    .then((mod) => {
      animationCache = mod.default ?? mod;
      return animationCache;
    })
    .catch(() => {
      animationPromise = null;
      return null;
    });
  return animationPromise;
}

/**
 * Warm the loader chunks once the browser is idle, so the first loading state
 * shows the train immediately instead of the plain fallback. Never runs during
 * SSR or the critical first render.
 */
export function prewarmRailLoader() {
  if (typeof window === "undefined") return;
  const warm = () => {
    void loadAnimation();
    void import("lottie-react");
  };
  const ric = (
    window as unknown as {
      requestIdleCallback?: (cb: () => void, opts?: { timeout: number }) => number;
    }
  ).requestIdleCallback;
  if (ric) ric(warm, { timeout: 2000 });
  else window.setTimeout(warm, 800);
}

/**
 * Branded bullet-train loading animation.
 * Used inside buttons (small) and for page/section loading states (larger).
 *
 * Respects `prefers-reduced-motion`: instead of the looping animation we render
 * a single static frame (no playback), falling back to a still dot indicator.
 */
export function RailLoader({
  className,
  label = "Loading",
}: {
  className?: string;
  label?: string;
}) {
  const reducedMotion = useReducedMotion();
  const [animationData, setAnimationData] = useState<unknown>(animationCache);

  useEffect(() => {
    if (animationData) return;
    let active = true;
    void loadAnimation().then((data) => {
      if (active && data) setAnimationData(data);
    });
    return () => {
      active = false;
    };
  }, [animationData]);

  return (
    <span
      className={cn("inline-block size-5 shrink-0", className)}
      role="status"
      aria-label={label}
    >
      {reducedMotion ? (
        <StaticTrain />
      ) : animationData ? (
        <Suspense fallback={<StaticFallback />}>
          <Lottie src={animationData} className="size-full" autoplay loop />
        </Suspense>
      ) : (
        <StaticFallback />
      )}
    </span>
  );
}

/** Motionless mark shown when the user prefers reduced motion. */
function StaticTrain() {
  return <TrainFront aria-hidden="true" className="size-full" />;
}

function StaticFallback() {
  return (
    <span
      aria-hidden="true"
      className="block size-full rounded-full border-2 border-current border-t-transparent opacity-60 motion-safe:animate-spin"
    />
  );
}
