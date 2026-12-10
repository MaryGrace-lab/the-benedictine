"use client";

import { useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import { X, Star, Share, Clock, Download } from "lucide-react";
import Image from "next/image";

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

export default function InstallPrompt() {
  const pathname = usePathname();
  const [deferredPrompt, setDeferredPrompt] =
    useState<BeforeInstallPromptEvent | null>(null);
  const [visible, setVisible] = useState(false);
  const [os, setOs] = useState<"android" | "ios" | "other">("other");
  const [isStandalone, setIsStandalone] = useState(true);
  const [remindLater, setRemindLater] = useState(true);

  const isPortalLoginPage = PORTAL_LOGIN_PATHS.some((path) =>
    pathname === path || pathname?.startsWith(`${path}/`)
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
        if (!Number.isNaN(remindTime) && Date.now() - remindTime < 24 * 60 * 60 * 1000) {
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
      <div className="no-print fixed bottom-6 left-4 right-4 z-40 mx-auto max-w-sm md:max-w-md rounded-2xl bg-card text-card-foreground p-3.5 md:p-4 shadow-2xl border border-border animate-in slide-in-from-bottom">
        <div className="flex items-start gap-3">
          <div className="h-11 w-11 md:h-12 md:w-12 shrink-0 rounded-xl overflow-hidden shadow-sm border border-border">
            <Image
              src="/icons/icon-192x192.png"
              alt="The Benedictine Academy"
              width={48}
              height={48}
              className="w-full h-full object-cover"
            />
          </div>
          <div className="flex-1 min-w-0">
            <p className="font-semibold text-foreground text-xs sm:text-sm truncate">
              Install The Benedictine Academy
            </p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Tap <Share className="inline h-3.5 w-3.5 mx-0.5" /> then{" "}
              <strong>&ldquo;Add to Home Screen&rdquo;</strong>.
            </p>
          </div>
          <div className="flex flex-col items-end gap-1">
            <button
              type="button"
              onClick={handleClose}
              className="w-8 h-8 flex items-center justify-center rounded-full text-muted-foreground hover:text-foreground hover:bg-accent transition-colors"
              aria-label="Close install prompt"
            >
              <X className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleRemindLater}
              className="text-[11px] text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
            >
              <Clock className="h-3 w-3" /> Later
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="no-print fixed bottom-6 left-4 right-4 z-40 mx-auto max-w-sm md:max-w-md rounded-2xl bg-card text-card-foreground p-3.5 md:p-4 shadow-2xl border border-border animate-in slide-in-from-bottom">
      <div className="relative flex items-center gap-3">
        <div className="h-11 w-11 md:h-12 md:w-12 shrink-0 rounded-xl overflow-hidden shadow-sm border border-border">
          <Image
            src="/icons/icon-192x192.png"
            alt="The Benedictine Academy"
            width={48}
            height={48}
            className="w-full h-full object-cover"
          />
        </div>

        <div className="flex-1 min-w-0">
          <p className="font-bold text-foreground text-xs sm:text-sm truncate">
            The Benedictine Academy
          </p>
          <p className="text-[11px] text-muted-foreground">
            Education &middot; Portal access
          </p>
          <div className="mt-0.5 flex items-center gap-0.5">
            {[...Array(5)].map((_, i) => (
              <Star
                key={i}
                className="h-3 w-3 fill-brand-gold text-brand-gold"
              />
            ))}
            <span className="ml-1 text-[11px] font-medium text-muted-foreground">
              4.9
            </span>
          </div>
        </div>

        <div className="flex flex-col items-end gap-1.5">
          <button
            type="button"
            onClick={handleInstall}
            className="inline-flex items-center gap-1.5 shrink-0 rounded-xl bg-primary text-primary-foreground px-3.5 py-2 text-xs font-semibold shadow-sm hover:opacity-90 active:scale-95 transition-all"
          >
            <Download className="h-3.5 w-3.5" />
            Install
          </button>
          <button
            type="button"
            onClick={handleRemindLater}
            className="text-[11px] text-muted-foreground hover:text-foreground flex items-center gap-1 transition-colors"
          >
            <Clock className="h-3 w-3" /> Later
          </button>
        </div>

        <button
          type="button"
          onClick={handleClose}
          className="absolute -top-5 -right-5 w-7 h-7 flex items-center justify-center bg-secondary border border-border rounded-full text-muted-foreground hover:text-foreground transition-colors shadow-sm"
          aria-label="Close install prompt"
        >
          <X className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}
