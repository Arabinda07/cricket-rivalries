import * as React from "react";
import { cn } from "@/src/lib/utils";

type ButtonVariant = "default" | "outline" | "ghost";
type ButtonSize = "default" | "sm";

const BASE_CLASSES =
  "inline-flex items-center justify-center gap-2 whitespace-nowrap shrink-0 rounded-md font-medium broadsheet-sm transition-[background-color,color,border-color,transform] duration-150 ease-[var(--ease-out-quint)] active:scale-[0.98] disabled:pointer-events-none disabled:opacity-45 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--ring)] cursor-pointer";

const VARIANT_CLASSES: Record<ButtonVariant, string> = {
  default:
    "bg-[var(--primary-fill)] text-[var(--primary-foreground)] font-semibold hover:bg-[var(--primary-fill-hover)]",
  outline:
    "border border-[var(--input)] bg-[var(--card)] text-[var(--foreground)] hover:bg-[var(--surface-hover)] hover:border-[var(--border-hover)]",
  ghost: "text-[var(--foreground)] hover:bg-[var(--surface-hover)]",
};

const SIZE_CLASSES: Record<ButtonSize, string> = {
  default: "h-10 px-4 py-2",
  sm: "h-10 px-3.5",
};

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "default", size = "default", type = "button", ...props }, ref) => (
    <button
      ref={ref}
      type={type}
      className={cn(BASE_CLASSES, VARIANT_CLASSES[variant], SIZE_CLASSES[size], className)}
      {...props}
    />
  )
);
Button.displayName = "Button";
