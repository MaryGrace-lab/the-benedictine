"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { X, Share, Clock, Download } from "lucide-react";
import Image from "next/image";
import { Button } from "@/components/ui/button";

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: "accepted" | "dismissed" }>;
}

function getOS(): "android" | "ios" | "other" {
  if (typeof navigator === "undefined") return "other";
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) return "android";
  if (/iPhone|iPad|iPod/i.test(ua)) return "ios";
  return "other";
}

const PORTAL_LOGIN_PATHS = [
  "/admin-portal/login",
  "/student-portal/login",
  "/teacher-portal/login",
];

/**
 * In-flow PWA install banner rendered cleanly below the login Card
 * so it never overlaps the Sign In button, contact info, or navigation links.
 */
export default function InstallPrompt() {
  const pathname = usePathname();
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [os, setOs] = useState<"android" | "ios" | "other">("other");
  const [isStandalone, setIsStandalone] = useState(true);
  const [remindLater, setRemindLater] = useState(true);

  const isPortalLoginPage = PORTAL_LOGIN_PATHS.some(
    (path) => pathname === path || pathname?.startsWith(`${path}/`)
  );

  // Hook 1: Detect standalone / installed PWA mode safely
  useEffect(() => {
    if (typeof window === "undefined") return;
    const standalone =
      window.matchMedia("(display-mode: standalone)").matches ||
      (window.navigator as unknown as { standalone?: boolean }).standalone ===
        true;
    setIsStandalone(standalone);
  }, []);

  // Hook 2: Check reminder storage safely
  useEffect(() => {
    try {
      const reminder = window.localStorage.getItem("install_prompt_reminder");
      if (reminder) {
        const remindTime = parseInt(reminder, 10);
        if (
          !Number.isNaN(remindTime) &&
          Date.now() - remindTime < 24 * 60 * 60 * 1000
        ) {
          setRemindLater(true);
          return;
        }
        window.localStorage.removeItem("install_prompt_reminder");
      }
      setRemindLater(false);
    } catch {
      setRemindLater(false);
    }
  }, []);

  // Hook 3: Register install prompt listeners unconditionally (Rules of Hooks compliant)
  useEffect(() => {
    if (!isPortalLoginPage || isStandalone || remindLater) {
      setVisible(false);
      return;
    }

    const detectedOs = getOS();
    setOs(detectedOs);

    if (detectedOs === "ios") {
      const timer = window.setTimeout(() => setVisible(true), 1000);
      return () => window.clearTimeout(timer);
    }

    const handler = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e as BeforeInstallPromptEvent);
      setVisible(true);
    };

    window.addEventListener("beforeinstallprompt", handler);
    return () => window.removeEventListener("beforeinstallprompt", handler);
  }, [isPortalLoginPage, isStandalone, remindLater]);

  // Guard returns ONLY after all hooks have run
  if (!isPortalLoginPage || isStandalone || remindLater || !visible) {
    return null;
  }

  const handleInstall = async () => {
    if (!deferredPrompt) return;
    await deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    setDeferredPrompt(null);
    if (outcome === "accepted") {
      setVisible(false);
    }
  };

  const handleRemindLater = () => {
    try {
      window.localStorage.setItem(
        "install_prompt_reminder",
        Date.now().toString()
      );
    } catch {
      // ignore storage failure
    }
    setRemindLater(true);
    setVisible(false);
  };

  const handleClose = () => {
    setVisible(false);
  };

  if (os === "ios") {
    return (
      <div
        role="region"
        aria-label="Install portal app"
        className="no-print w-full rounded-2xl border border-border/80 bg-card/95 p-3.5 text-card-foreground shadow-xl backdrop-blur-md"
      >
        <div className="flex items-start gap-3">
          <div className="size-10 shrink-0 overflow-hidden rounded-xl border border-border bg-card shadow-xs">
            <Image
              src="/icons/icon-192x192.png"
              alt=""
              width={40}
              height={40}
              className="size-full object-cover"
            />
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-xs font-semibold text-foreground sm:text-sm">
              Install Portal App
            </p>
            <p className="mt-0.5 text-xs text-muted-foreground">
              Tap <Share className="mx-0.5 inline size-3.5" aria-hidden="true" />{" "}
              then <strong>&ldquo;Add to Home Screen&rdquo;</strong> for quick
              access.
            </p>
          </div>
          <div className="flex shrink-0 items-center gap-1">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={handleRemindLater}
              className="h-7 px-2 text-xs text-muted-foreground"
            >
              Later
            </Button>
            <Button
              type="button"
              variant="ghost"
              size="icon"
              onClick={handleClose}
              className="size-7 rounded-full text-muted-foreground"
              aria-label="Dismiss install prompt"
            >
              <X className="size-3.5" aria-hidden="true" />
            </Button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      role="region"
      aria-label="Install portal app"
      className="no-print w-full rounded-2xl border border-border/80 bg-card/95 p-3.5 text-card-foreground shadow-xl backdrop-blur-md"
    >
      <div className="flex items-center gap-3">
        <div className="size-10 shrink-0 overflow-hidden rounded-xl border border-border bg-card shadow-xs">
          <Image
            src="/icons/icon-192x192.png"
            alt=""
            width={40}
            height={40}
            className="size-full object-cover"
          />
        </div>

        <div className="min-w-0 flex-1">
          <p className="truncate text-xs font-semibold text-foreground sm:text-sm">
            Install Portal App
          </p>
          <p className="truncate text-[11px] text-muted-foreground">
            One-tap access to The Benedictine Academy
          </p>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <Button
            type="button"
            size="sm"
            onClick={handleInstall}
            className="h-8 gap-1.5 rounded-lg px-3 text-xs font-semibold"
          >
            <Download className="size-3.5" aria-hidden="true" />
            Install
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={handleRemindLater}
            title="Remind me tomorrow"
            className="hidden h-8 gap-1 px-2 text-xs text-muted-foreground sm:inline-flex"
          >
            <Clock className="size-3" aria-hidden="true" />
            Later
          </Button>
          <Button
            type="button"
            variant="ghost"
            size="icon"
            onClick={handleClose}
            className="size-7 rounded-full text-muted-foreground hover:text-foreground"
            aria-label="Dismiss install prompt"
          >
            <X className="size-3.5" aria-hidden="true" />
          </Button>
        </div>
      </div>
    </div>
  );
}
