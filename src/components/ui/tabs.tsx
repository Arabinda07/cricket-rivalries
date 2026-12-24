import * as React from "react";
import { cn } from "@/src/lib/utils";

type TabsSemantics = "tabs" | "radio";
type TabsVariant = "segmented" | "underline";

interface TabsContextValue {
  value: string;
  onValueChange: (next: string) => void;
  semantics: TabsSemantics;
  variant: TabsVariant;
  idPrefix?: string;
}

const TabsContext = React.createContext<TabsContextValue | null>(null);

interface TabsProps {
  value: string;
  onValueChange: (next: string) => void;
  /**
   * "tabs" emits role="tablist" / role="tab" / aria-selected (for real tabpanels).
   * "radio" emits role="radiogroup" / role="radio" / aria-checked (for mode & filter switches).
   */
  semantics?: TabsSemantics;
  variant?: TabsVariant;
  /** Optional prefix used to generate matching id / aria-controls when semantics="tabs". */
  idPrefix?: string;
  className?: string;
  children: React.ReactNode;
}

export function Tabs({
  value,
  onValueChange,
  semantics = "tabs",
  variant = "segmented",
  idPrefix,
  className,
  children,
}: TabsProps) {
  const ctx = React.useMemo(
    () => ({ value, onValueChange, semantics, variant, idPrefix }),
    [value, onValueChange, semantics, variant, idPrefix]
  );
  return (
    <TabsContext.Provider value={ctx}>
      <div className={className}>{children}</div>
    </TabsContext.Provider>
  );
}

interface TabsListProps extends React.HTMLAttributes<HTMLDivElement> {
  "aria-label"?: string;
}

interface IndicatorRect {
  left: number;
  width: number;
  ready: boolean;
}

export function TabsList({
  className,
  children,
  onKeyDown,
  ...props
}: TabsListProps) {
  const ctx = React.useContext(TabsContext);
  const semantics = ctx?.semantics ?? "tabs";
  const variant = ctx?.variant ?? "segmented";
  const activeValue = ctx?.value;

  const listRef = React.useRef<HTMLDivElement | null>(null);
  const [indicator, setIndicator] = React.useState<IndicatorRect>({
    left: 0,
    width: 0,
    ready: false,
  });

  const measureIndicator = React.useCallback(() => {
    const list = listRef.current;
    if (!list) return;
    const activeEl = list.querySelector<HTMLElement>('[data-state="active"]');
    if (!activeEl) {
      setIndicator((prev) => (prev.ready ? { ...prev, ready: false } : prev));
      return;
    }
    const left = activeEl.offsetLeft;
    const width = activeEl.offsetWidth;
    setIndicator((prev) =>
      prev.ready && prev.left === left && prev.width === width
        ? prev
        : { left, width, ready: width > 0 }
    );
  }, []);

  React.useLayoutEffect(() => {
    measureIndicator();
  }, [activeValue, children, measureIndicator]);

  React.useEffect(() => {
    const list = listRef.current;
    if (!list) return;

    let ro: ResizeObserver | null = null;
    if (typeof ResizeObserver !== "undefined") {
      ro = new ResizeObserver(() => measureIndicator());
      ro.observe(list);
      list.querySelectorAll<HTMLElement>("[data-tab-trigger]").forEach((el) => {
        ro?.observe(el);
      });
    }

    let cancelled = false;
    document.fonts?.ready?.then(() => {
      if (!cancelled) measureIndicator();
    });

    return () => {
      cancelled = true;
      ro?.disconnect();
    };
  }, [measureIndicator, children]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLDivElement>) => {
    onKeyDown?.(e);
    if (
      e.key !== "ArrowRight" &&
      e.key !== "ArrowLeft" &&
      e.key !== "Home" &&
      e.key !== "End"
    ) {
      return;
    }
    const list = listRef.current;
    if (!list) return;
    const selector =
      semantics === "radio"
        ? '[role="radio"]:not(:disabled)'
        : '[role="tab"]:not(:disabled)';
    const triggers = Array.from(list.querySelectorAll<HTMLButtonElement>(selector));
    if (triggers.length === 0) return;

    const currentIdx = triggers.indexOf(document.activeElement as HTMLButtonElement);
    const fallbackIdx = Math.max(
      0,
      triggers.findIndex((el) => el.dataset.state === "active")
    );
    const baseIdx = currentIdx >= 0 ? currentIdx : fallbackIdx;

    let nextIdx = baseIdx;
    if (e.key === "ArrowRight") nextIdx = (baseIdx + 1) % triggers.length;
    else if (e.key === "ArrowLeft")
      nextIdx = (baseIdx - 1 + triggers.length) % triggers.length;
    else if (e.key === "Home") nextIdx = 0;
    else if (e.key === "End") nextIdx = triggers.length - 1;

    const target = triggers[nextIdx];
    if (target) {
      e.preventDefault();
      target.focus();
      target.click();
    }
  };

  return (
    <div
      ref={listRef}
      role={semantics === "radio" ? "radiogroup" : "tablist"}
      onKeyDown={handleKeyDown}
      className={cn(
        variant === "underline"
          ? "relative inline-flex items-center gap-6 md:gap-8 max-w-full overflow-x-auto"
          : "relative inline-flex items-center gap-1 rounded-md border border-[var(--border)] bg-[var(--secondary)] p-1 text-[var(--muted-foreground)] max-w-full overflow-x-auto",
        className
      )}
      {...props}
    >
      {indicator.ready &&
        (variant === "underline" ? (
          <span
            aria-hidden="true"
            className="tab-indicator pointer-events-none absolute bottom-0 left-0 h-[2px] w-[1px] origin-left bg-[var(--primary)]"
            style={{
              transform: `translate3d(${indicator.left}px, 0, 0) scaleX(${indicator.width})`,
            }}
          />
        ) : (
          <span
            aria-hidden="true"
            className="tab-indicator pointer-events-none absolute top-1 bottom-1 left-0 rounded-sm bg-[var(--segment-active)] border border-[var(--border-active)]"
            style={{
              width: `${indicator.width}px`,
              transform: `translate3d(${indicator.left}px, 0, 0)`,
            }}
          />
        ))}
      {children}
    </div>
  );
}

interface TabsTriggerProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  value: string;
  /** Optional explicit panel id for aria-controls when semantics="tabs". */
  panelId?: string;
}

export function TabsTrigger({
  value,
  panelId,
  id,
  className,
  onClick,
  ...props
}: TabsTriggerProps) {
  const ctx = React.useContext(TabsContext);
  const semantics = ctx?.semantics ?? "tabs";
  const variant = ctx?.variant ?? "segmented";
  const isActive = ctx?.value === value;

  const resolvedId = id ?? (ctx?.idPrefix ? `${ctx.idPrefix}-tab-${value}` : undefined);
  const resolvedControls =
    semantics === "tabs"
      ? panelId ?? (ctx?.idPrefix ? `${ctx.idPrefix}-panel-${value}` : undefined)
      : undefined;

  return (
    <button
      type="button"
      data-tab-trigger=""
      id={resolvedId}
      role={semantics === "radio" ? "radio" : "tab"}
      aria-selected={semantics === "tabs" ? isActive : undefined}
      aria-checked={semantics === "radio" ? isActive : undefined}
      aria-controls={resolvedControls}
      tabIndex={isActive ? 0 : -1}
      data-state={isActive ? "active" : "inactive"}
      onClick={(e) => {
        onClick?.(e);
        ctx?.onValueChange(value);
      }}
      className={cn(
        variant === "underline"
          ? "relative z-10 inline-flex min-h-11 md:min-h-0 md:h-full items-center whitespace-nowrap shrink-0 broadsheet-sm transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] cursor-pointer data-[state=active]:font-semibold data-[state=active]:text-[var(--foreground)] data-[state=inactive]:font-medium data-[state=inactive]:text-[var(--muted-foreground)] data-[state=inactive]:hover:text-[var(--foreground)]"
          : "relative z-10 inline-flex min-h-10 sm:min-h-9 items-center justify-center whitespace-nowrap shrink-0 rounded-sm px-3.5 py-1.5 broadsheet-sm font-medium text-[var(--muted-foreground)] transition-[color,transform] duration-150 ease-[var(--ease-out-quint)] active:scale-[0.98] hover:text-[var(--foreground)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] disabled:pointer-events-none disabled:opacity-45 border border-transparent data-[state=active]:text-[var(--foreground)] data-[state=active]:font-semibold cursor-pointer",
        className
      )}
      {...props}
    />
  );
}
