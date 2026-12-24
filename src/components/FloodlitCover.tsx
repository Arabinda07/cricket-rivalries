import { useEffect, useRef, useState } from "react";
import { ArrowDown, Layers, Search } from "lucide-react";
import stadiumSceneImg from "@/src/assets/images/cover_stadium_scene_1797343841981.jpg";
import type { OverviewPayload } from "@/src/types/corpus";

interface FloodlitCoverProps {
  overview: OverviewPayload | null;
  onReadProof: () => void;
  onLookupRivalry: () => void;
}

/**
 * Explicit Cover Stage State Machine:
 * - scrubbed: deterministic ?p=<0..1> QA frame override
 * - culled: scrolled completely past 100dvh; fixed GPU stage hidden & filters cleared
 * - static: user explicitly toggled 2.5D motion off (or ?reducedMotion=1)
 * - interactive: live 3-plane photographic scroll + desktop pointer parallax
 */
type CoverStageMode =
  | { kind: "scrubbed"; p: number }
  | { kind: "culled" }
  | { kind: "static" }
  | { kind: "interactive"; p: number };

function clamp(v: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, v));
}

function getInitialQueryParams(): { forcedP: number | null; forcedReduced: boolean } {
  if (typeof window === "undefined") {
    return { forcedP: null, forcedReduced: false };
  }
  const params = new URLSearchParams(window.location.search);
  const rawP = params.get("p");
  const parsedP = rawP !== null && rawP.trim() !== "" ? Number(rawP) : Number.NaN;
  const forcedP = Number.isFinite(parsedP) ? clamp(parsedP, 0, 1) : null;
  const forcedReduced = params.get("reducedMotion") === "1";
  return { forcedP, forcedReduced };
}

function resolveCoverMode(
  forcedP: number | null,
  motionEnabled: boolean,
  rect: DOMRect | null
): CoverStageMode {
  if (forcedP !== null) {
    return { kind: "scrubbed", p: forcedP };
  }
  if (rect && rect.bottom <= -4) {
    return { kind: "culled" };
  }
  if (!motionEnabled) {
    return { kind: "static" };
  }
  const vh = Math.max(1, rect?.height || window.innerHeight || 1);
  const p = rect ? clamp(-rect.top / vh, 0, 1) : 0;
  return { kind: "interactive", p };
}

export function FloodlitCover({
  overview,
  onReadProof,
  onLookupRivalry,
}: FloodlitCoverProps) {
  const initialQuery = useRef(getInitialQueryParams());
  const [motionEnabled, setMotionEnabled] = useState(
    () => !initialQuery.current.forcedReduced
  );

  const spacerRef = useRef<HTMLElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<HTMLImageElement | null>(null);
  const titleRef = useRef<HTMLDivElement | null>(null);
  const midRef = useRef<HTMLImageElement | null>(null);
  const nearLeftRef = useRef<HTMLImageElement | null>(null);
  const nearRightRef = useRef<HTMLImageElement | null>(null);
  const copyRef = useRef<HTMLDivElement | null>(null);

  const motionRef = useRef(motionEnabled);
  motionRef.current = motionEnabled;

  useEffect(() => {
    let rafId = 0;
    let targetPx = 0;
    let targetPy = 0;
    let smoothPx = 0;
    let smoothPy = 0;
    let smoothP = initialQuery.current.forcedP ?? 0;

    const isCoarsePointer =
      typeof window !== "undefined" &&
      typeof window.matchMedia === "function" &&
      window.matchMedia("(pointer: coarse)").matches;

    const paintMode = (mode: CoverStageMode, px: number, py: number) => {
      const stage = stageRef.current;
      const scene = sceneRef.current;
      const title = titleRef.current;
      const mid = midRef.current;
      const nearLeft = nearLeftRef.current;
      const nearRight = nearRightRef.current;
      const copy = copyRef.current;

      if (!stage) return;

      const setLayerWillChange = (value: "transform" | "auto") => {
        if (scene) scene.style.willChange = value;
        if (title) title.style.willChange = value;
        if (mid) mid.style.willChange = value;
        if (nearLeft) nearLeft.style.willChange = value;
        if (nearRight) nearRight.style.willChange = value;
        if (copy) copy.style.willChange = value;
      };

      if (mode.kind === "culled") {
        stage.style.visibility = "hidden";
        stage.style.pointerEvents = "none";
        setLayerWillChange("auto");
        if (nearLeft) nearLeft.style.filter = "none";
        if (nearRight) nearRight.style.filter = "none";
        return;
      }

      stage.style.visibility = "visible";
      stage.style.pointerEvents = "auto";

      const isAnimated = mode.kind === "interactive" || mode.kind === "scrubbed";
      setLayerWillChange(isAnimated ? "transform" : "auto");
      const ep = isAnimated ? mode.p : 0;
      const epx = mode.kind === "interactive" ? px : 0;
      const epy = mode.kind === "interactive" ? py : 0;

      // Plane 1 (z-scene · 0.35x): slow floodlit stadium dolly
      if (scene) {
        const sScale = 1.04 + 0.12 * ep;
        const sX = epx * 0.75;
        const sY = -3.4 * ep + epy * 0.45;
        scene.style.transform = `translate3d(${sX.toFixed(3)}%, ${sY.toFixed(3)}%, 0) scale(${sScale.toFixed(4)})`;
      }

      // Plane 2 (z-title · 1.0x): monumental title Z-sandwiched behind the batter
      if (title) {
        const tX = epx * -0.45;
        const tY = 22 * ep + epy * -0.25;
        const tScale = 1 - 0.04 * ep;
        const tOpacity = clamp(1 - ep * 0.55, 0.35, 1);
        title.style.transform = `translate3d(${tX.toFixed(3)}%, ${tY.toFixed(3)}%, 0) scale(${tScale.toFixed(4)})`;
        title.style.opacity = tOpacity.toFixed(3);
      }

      // Plane 3 (z-mid · 1.65x): transparent RGBA batter stepping forward across the title
      if (mid) {
        const mX = 3.5 + 14 * ep - epx * 1.9;
        const mY = 6.5 - 11 * ep - epy * 1.1;
        const mScale = 1.04 + 0.28 * ep;
        mid.style.transform = `translate3d(${mX.toFixed(3)}%, ${mY.toFixed(3)}%, 0) scale(${mScale.toFixed(4)})`;
      }

      // Plane 4 (z-near · 2.8x): photographic stumps (left) and boundary stanchion (right)
      const nearBlur = isAnimated ? (0.4 + 3.4 * ep).toFixed(2) : "0";
      const nearOpacity = clamp(1 - Math.max(0, ep - 0.65) * 2.8, 0, 1).toFixed(3);

      if (nearLeft) {
        const nlX = -42 * ep - epx * 3.5;
        const nlY = 14 * ep - epy * 1.9;
        const nlScale = 1.03 + 0.5 * ep;
        nearLeft.style.transform = `translate3d(${nlX.toFixed(3)}%, ${nlY.toFixed(3)}%, 0) scale(${nlScale.toFixed(4)})`;
        nearLeft.style.filter = isAnimated ? `blur(${nearBlur}px)` : "none";
        nearLeft.style.opacity = nearOpacity;
      }

      if (nearRight) {
        const nrX = 42 * ep - epx * 3.5;
        const nrY = 14 * ep - epy * 1.9;
        const nrScale = 1.03 + 0.5 * ep;
        nearRight.style.transform = `translate3d(${nrX.toFixed(3)}%, ${nrY.toFixed(3)}%, 0) scale(${nrScale.toFixed(4)})`;
        nearRight.style.filter = isAnimated ? `blur(${nearBlur}px)` : "none";
        nearRight.style.opacity = nearOpacity;
      }

      if (copy) {
        const cY = -16 * ep;
        const cOp = clamp(1 - Math.max(0, ep - 0.55) * 2.4, 0, 1);
        copy.style.transform = `translate3d(0, ${cY.toFixed(2)}px, 0)`;
        copy.style.opacity = cOp.toFixed(3);
      }
    };

    const tick = () => {
      rafId = 0;
      const rect = spacerRef.current?.getBoundingClientRect() ?? null;
      const mode = resolveCoverMode(
        initialQuery.current.forcedP,
        motionRef.current,
        rect
      );

      if (mode.kind !== "interactive") {
        smoothPx = 0;
        smoothPy = 0;
        smoothP = mode.kind === "scrubbed" ? mode.p : 0;
        paintMode(mode, 0, 0);
        return;
      }

      smoothP += (mode.p - smoothP) * 0.25;
      smoothPx += (targetPx - smoothPx) * 0.095;
      smoothPy += (targetPy - smoothPy) * 0.095;

      paintMode({ kind: "interactive", p: smoothP }, smoothPx, smoothPy);

      const stillMoving =
        Math.abs(mode.p - smoothP) > 0.0006 ||
        Math.abs(targetPx - smoothPx) > 0.0015 ||
        Math.abs(targetPy - smoothPy) > 0.0015;

      if (stillMoving) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const schedule = () => {
      if (!rafId) {
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (isCoarsePointer || !motionRef.current || initialQuery.current.forcedP !== null) {
        return;
      }
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      targetPx = clamp((e.clientX / w - 0.5) * 2, -1, 1);
      targetPy = clamp((e.clientY / h - 0.5) * 2, -1, 1);
      schedule();
    };

    const onPointerLeave = () => {
      targetPx = 0;
      targetPy = 0;
      schedule();
    };

    schedule();
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule, { passive: true });
    if (!isCoarsePointer) {
      window.addEventListener("pointermove", onPointerMove, { passive: true });
      document.documentElement.addEventListener("pointerleave", onPointerLeave, {
        passive: true,
      });
    }

    return () => {
      if (rafId) window.cancelAnimationFrame(rafId);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
      if (!isCoarsePointer) {
        window.removeEventListener("pointermove", onPointerMove);
        document.documentElement.removeEventListener("pointerleave", onPointerLeave);
      }
    };
  }, [motionEnabled]);

  const recentT20Pct = overview
    ? `${overview.headlineStats.recent.bothT20FranchiseDominatedPct.toFixed(1)}%`
    : "80.5%";
  const matchesCount = overview
    ? overview.audit.totalMatchesIngested.toLocaleString()
    : "11,214";
  const deliveriesM = overview
    ? `${(overview.audit.totalLegalDeliveries / 1_000_000).toFixed(1)}M`
    : "4.8M";

  return (
    <section
      ref={spacerRef}
      aria-label="Franchise Circuit opening cover"
      className="relative w-full h-[100dvh] bg-[var(--cover-bg)]"
    >
      <div
        ref={stageRef}
        className="fixed inset-0 z-10 overflow-hidden bg-[var(--cover-bg)]"
      >
        <div className="parallax-stage-frame select-none">
          <img
            ref={sceneRef}
            src={stadiumSceneImg}
            alt=""
            aria-hidden="true"
            decoding="async"
            fetchPriority="high"
            className="absolute inset-0 w-full h-full object-cover object-center"
          />

          <div
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none"
            style={{
              background: "var(--cover-scrim)",
            }}
          />

          <div
            ref={titleRef}
            className="absolute inset-x-0 top-[9vh] sm:top-[10vh] z-20 flex justify-center px-6 pointer-events-none"
          >
            <h1
              className="font-display font-bold uppercase text-center text-[var(--cover-foreground)] tracking-[var(--tracking-caps)] leading-[var(--leading-cover)]"
              style={{
                fontSize: "var(--text-cover)",
                textShadow: "none",
              }}
            >
              Franchise Circuit
            </h1>
          </div>

          <img
            ref={midRef}
            src="/assets/parallax/s1-mid-alpha.png"
            alt="Cricket batter waiting under stadium floodlights"
            decoding="async"
            fetchPriority="high"
            className="absolute bottom-[-4%] right-[3%] sm:right-[7%] z-30 h-[84%] w-auto max-w-none object-contain object-bottom pointer-events-none"
          />

          <img
            ref={nearLeftRef}
            src="/assets/parallax/s1-near-left.png"
            alt=""
            aria-hidden="true"
            decoding="async"
            className="absolute bottom-[-8%] left-[-3%] z-35 h-[72%] w-auto max-w-none object-contain object-left-bottom pointer-events-none"
          />

          <img
            ref={nearRightRef}
            src="/assets/parallax/s1-near-right.png"
            alt=""
            aria-hidden="true"
            decoding="async"
            className="absolute bottom-[-7%] right-[-3%] z-35 h-[66%] w-auto max-w-none object-contain object-right-bottom pointer-events-none"
          />
        </div>

        <div className="absolute top-5 right-5 sm:top-6 sm:right-8 lg:right-10 z-40">
          <button
            type="button"
            onClick={() => setMotionEnabled((prev) => !prev)}
            aria-pressed={motionEnabled}
            className="inline-flex min-h-10 items-center gap-2 px-3.5 py-2 rounded-md bg-[var(--cover-glass-bg)] hover:bg-[var(--cover-glass-hover)] border border-[var(--cover-glass-border)] text-[var(--cover-foreground)] broadsheet-sm font-medium backdrop-blur-xs transition-colors duration-150 cursor-pointer"
          >
            <Layers className="h-3.5 w-3.5 text-[var(--cover-accent)]" aria-hidden="true" />
            <span>2.5D motion: {motionEnabled ? "On" : "Off"}</span>
          </button>
        </div>

        <div className="absolute inset-x-0 bottom-8 sm:bottom-12 z-40 pointer-events-none">
          <div className="mx-auto max-w-[1240px] px-5 sm:px-8 lg:px-10">
            <div
              ref={copyRef}
              className="parallax-copy-veil max-w-[520px] pointer-events-auto select-text"
            >
              <p className="text-[var(--cover-foreground)] text-[var(--text-body)] sm:text-[var(--text-lead)] leading-[var(--leading-body)] font-normal tabular-nums">
                Across {matchesCount}&nbsp;Cricsheet matches ({deliveriesM}&nbsp;legal
                deliveries),{" "}
                <strong className="font-semibold text-[var(--cover-accent)]">
                  {recentT20Pct}
                </strong>{" "}
                of modern cross-national T20 rivalries now play more balls in
                franchise leagues than in T20 Internationals.
              </p>

              <div className="mt-5 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={onReadProof}
                  className="inline-flex min-h-10 items-center gap-2 px-4 py-2.5 rounded-md bg-[var(--cover-primary-fill)] hover:bg-[var(--cover-primary-fill-hover)] text-[var(--cover-primary-foreground)] broadsheet-sm font-semibold transition-[background-color,transform] duration-150 active:scale-[0.98] cursor-pointer"
                >
                  <span>Read the proof</span>
                  <ArrowDown className="h-4 w-4" aria-hidden="true" />
                </button>

                <button
                  type="button"
                  onClick={onLookupRivalry}
                  className="inline-flex min-h-10 items-center gap-2 px-4 py-2.5 rounded-md bg-[var(--cover-glass-bg)] hover:bg-[var(--cover-glass-hover)] border border-[var(--cover-glass-border-strong)] text-[var(--cover-foreground)] broadsheet-sm font-medium backdrop-blur-xs transition-[background-color,border-color,transform] duration-150 active:scale-[0.98] cursor-pointer"
                >
                  <Search className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Look up a rivalry</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
