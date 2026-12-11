"use client";

// ──────────────────────────────────────────────
// Inactivity Logout — Client Component
// Logs the student out after 15 minutes of wall-clock inactivity across tabs.
// Uses throttled localStorage timestamps + visibilitychange checks so mobile
// tab suspension cannot bypass timeout and active sibling tabs stay signed in.
// ──────────────────────────────────────────────

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";

const TIMEOUT_MS = 15 * 60 * 1000; // 15 minutes
const CHECK_INTERVAL_MS = 30 * 1000; // 30 seconds
const THROTTLE_MS = 5 * 1000; // 5 seconds
const STORAGE_KEY = "tba_student_last_activity";

function readLastActivity(): number {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? Number(raw) : NaN;
    return Number.isFinite(parsed) ? parsed : Date.now();
  } catch {
    return Date.now();
  }
}

function writeLastActivity(ts: number) {
  try {
    window.localStorage.setItem(STORAGE_KEY, String(ts));
  } catch {
    // ignore private browsing quota errors
  }
}

export default function InactivityLogout() {
  const router = useRouter();
  const isLoggingOut = useRef(false);
  const lastWriteRef = useRef(0);

  useEffect(() => {
    const logout = async () => {
      if (isLoggingOut.current) return;
      isLoggingOut.current = true;

      try {
        window.localStorage.removeItem(STORAGE_KEY);
      } catch {
        // ignore
      }

      try {
        await fetch("/api/auth/student-logout", { method: "POST" });
      } catch {
        // Ignore network errors — still redirect
      }

      toast.error("You have been logged out due to inactivity.", {
        duration: 5000,
      });
      router.push("/student-portal/login");
      router.refresh();
    };

    const checkExpiry = (): boolean => {
      if (isLoggingOut.current) return true;
      const elapsed = Date.now() - readLastActivity();
      if (elapsed >= TIMEOUT_MS) {
        void logout();
        return true;
      }
      return false;
    };

    const recordActivity = () => {
      if (isLoggingOut.current) return;
      // Check expiry FIRST so waking an expired backgrounded mobile tab logs out instead of extending
      if (checkExpiry()) return;

      const now = Date.now();
      if (now - lastWriteRef.current >= THROTTLE_MS) {
        lastWriteRef.current = now;
        writeLastActivity(now);
      }
    };

    // Initialize timestamp on mount
    const now = Date.now();
    lastWriteRef.current = now;
    writeLastActivity(now);

    const interval = window.setInterval(checkExpiry, CHECK_INTERVAL_MS);

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        checkExpiry();
      }
    };

    const events = [
      "mousedown",
      "mousemove",
      "keydown",
      "scroll",
      "touchstart",
      "click",
    ] as const;

    events.forEach((event) =>
      window.addEventListener(event, recordActivity, { passive: true })
    );
    document.addEventListener("visibilitychange", onVisibilityChange);
    window.addEventListener("focus", checkExpiry);

    return () => {
      window.clearInterval(interval);
      events.forEach((event) =>
        window.removeEventListener(event, recordActivity)
      );
      document.removeEventListener("visibilitychange", onVisibilityChange);
      window.removeEventListener("focus", checkExpiry);
    };
  }, [router]);

  return null;
}
