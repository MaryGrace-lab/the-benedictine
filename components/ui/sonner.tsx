"use client";

import { useTheme } from "next-themes";
import { Toaster as Sonner, type ToasterProps } from "sonner";
import {
  CheckCircle2,
  AlertCircle,
  AlertTriangle,
  Info,
  Loader2,
} from "lucide-react";

export function Toaster({
  position = "bottom-right",
  ...props
}: ToasterProps) {
  const { resolvedTheme } = useTheme();
  const theme =
    resolvedTheme === "dark" || resolvedTheme === "light"
      ? resolvedTheme
      : "system";

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      position={position}
      closeButton
      visibleToasts={4}
      gap={10}
      duration={4200}
      offset={{ bottom: 20, right: 20 }}
      mobileOffset={{ bottom: 16, right: 16, left: 16 }}
      containerAriaLabel="Notifications"
      className="toaster tba-toaster group no-print"
      icons={{
        success: (
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-success/12 text-success">
            <CheckCircle2 className="size-4" strokeWidth={2} aria-hidden="true" />
          </span>
        ),
        error: (
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-destructive/12 text-destructive">
            <AlertCircle className="size-4" strokeWidth={2} aria-hidden="true" />
          </span>
        ),
        warning: (
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-warning/15 text-warning">
            <AlertTriangle className="size-4" strokeWidth={2} aria-hidden="true" />
          </span>
        ),
        info: (
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-primary/12 text-primary">
            <Info className="size-4" strokeWidth={2} aria-hidden="true" />
          </span>
        ),
        loading: (
          <span className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-muted text-primary">
            <Loader2
              className="size-4 animate-spin"
              strokeWidth={2}
              aria-hidden="true"
            />
          </span>
        ),
      }}
      toastOptions={{
        classNames: {
          toast:
            "group toast tba-toast font-sans bg-card/95 dark:bg-popover/95 text-card-foreground backdrop-blur-md border border-border/90 shadow-premium rounded-2xl px-4 py-3.5 pr-10 gap-3 items-center data-[type=success]:border-success/25 data-[type=error]:border-destructive/30 data-[type=warning]:border-warning/30 data-[type=info]:border-primary/25",
          title:
            "text-[13.5px] font-semibold leading-snug tracking-[-0.01em] text-foreground",
          description: "text-xs leading-relaxed text-muted-foreground mt-0.5",
          actionButton:
            "rounded-lg bg-primary px-2.5 py-1.5 text-xs font-semibold text-primary-foreground transition-colors hover:bg-primary/90",
          cancelButton:
            "rounded-lg bg-muted px-2.5 py-1.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground",
          closeButton:
            "tba-toast-close border-transparent bg-transparent text-muted-foreground/70 hover:bg-muted hover:text-foreground transition-colors",
        },
      }}
      {...props}
    />
  );
}
