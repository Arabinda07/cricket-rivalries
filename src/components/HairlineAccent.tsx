import { Loupe, Plot, Sieve } from "@lucasmarkes/hairline/react";
import { useTheme } from "@/src/lib/theme";
import { cn } from "@/src/lib/utils";

/**
 * Subordinate interactive isometric figures powered by Hairline:
 * https://github.com/lucasmarkes/hairline (MIT License © Lucas Marques)
 *
 * Themed solely via CSS custom properties declared in `design-tokens.css`
 * (`--hairline-plate`, `--hairline-hi`, `--hairline-edge`, `--hairline-mid`,
 * `--hairline-lo`, `--hairline-stroke`) so plates sit flush on light paper
 * and warm charcoal surfaces alike. Automatically shares one global
 * requestAnimationFrame loop, pauses offscreen, and respects
 * `prefers-reduced-motion`.
 */
type HairlineFigureName = "plot" | "loupe" | "sieve";

interface HairlineAccentProps {
  figure: HairlineFigureName;
  label: string;
  surface?: "card" | "background";
  play?: boolean;
  intensity?: number;
  className?: string;
}

export function HairlineAccent({
  figure,
  label,
  surface = "card",
  play = false,
  intensity = 0.35,
  className,
}: HairlineAccentProps) {
  const { theme } = useTheme();

  const sharedProps = {
    theme,
    intensity,
    play,
    label,
    className: "w-full",
  };

  return (
    <div
      className={cn(
        "mx-auto w-[156px] max-w-full select-none",
        surface === "background" && "[--hairline-plate:var(--background)]",
        className
      )}
    >
      {figure === "plot" && <Plot {...sharedProps} />}
      {figure === "loupe" && <Loupe {...sharedProps} />}
      {figure === "sieve" && <Sieve {...sharedProps} />}
    </div>
  );
}
