import * as React from "react";
import { cn } from "@/src/lib/utils";

export function Separator({
  className,
  ...props
}: React.HTMLAttributes<HTMLHRElement>) {
  return (
    <hr
      className={cn("h-[1px] w-full shrink-0 border-0 bg-[var(--border)]", className)}
      {...props}
    />
  );
}
