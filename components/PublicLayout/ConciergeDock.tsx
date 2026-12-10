"use client";

// ──────────────────────────────────────────────
// Unified Public Concierge Dock
// Consolidates Benedicta AI Assistant (lazy-loaded on click)
// and WhatsApp / Admissions Phone into one calm floating dock.
// ──────────────────────────────────────────────

import { useState, useRef, useEffect } from "react";
import dynamic from "next/dynamic";
import {
  MessageSquareText,
  Sparkles,
  MessageCircle,
  Phone,
  X,
  Loader2,
} from "lucide-react";
import { SCHOOL_INFO } from "@/lib/school-info";

const ChatAssistant = dynamic(() => import("@/components/ui/ChatAssistant"), {
  ssr: false,
  loading: () => (
    <div className="fixed inset-x-0 bottom-0 z-50 flex h-80 items-center justify-center rounded-t-2xl border border-border bg-card shadow-premium sm:inset-x-auto sm:bottom-20 sm:right-6 sm:w-96 sm:rounded-2xl">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">
        <Loader2 className="size-4 animate-spin text-primary" aria-hidden="true" />
        Opening Benedicta AI...
      </div>
    </div>
  ),
});

export function ConciergeDock() {
  const [menuOpen, setMenuOpen] = useState(false);
  const [chatOpen, setChatOpen] = useState(false);
  const dockRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onPointerDown = (e: PointerEvent) => {
      if (dockRef.current && !dockRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMenuOpen(false);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menuOpen]);

  const handleToggle = () => {
    if (chatOpen) {
      setChatOpen(false);
      setMenuOpen(false);
      return;
    }
    setMenuOpen((prev) => !prev);
  };

  return (
    <>
      {chatOpen && (
        <ChatAssistant open={chatOpen} onClose={() => setChatOpen(false)} />
      )}

      <div
        ref={dockRef}
        className="no-print fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-4 z-40 flex flex-col items-end gap-2.5 sm:right-6"
      >
        {/* Concierge Action Popover */}
        {menuOpen && !chatOpen && (
          <div
            role="region"
            aria-label="Help and contact options"
            className="w-72 overflow-hidden rounded-2xl border border-border bg-card shadow-premium animate-in fade-in slide-in-from-bottom-2 duration-150"
          >
            <div className="border-b border-border bg-muted/50 px-4 py-3">
              <p className="text-xs font-semibold uppercase tracking-widest text-muted-foreground">
                School Concierge
              </p>
              <p className="text-sm font-semibold text-foreground">
                How can we help you today?
              </p>
            </div>
            <div className="space-y-1 p-2">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  setChatOpen(true);
                }}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-accent"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-brand-gold text-brand-gold-foreground">
                  <Sparkles className="size-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-foreground">
                    Ask Benedicta AI
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    Instant answers on fees &amp; admissions
                  </span>
                </span>
              </button>

              <a
                href={SCHOOL_INFO.phone.whatsappUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => setMenuOpen(false)}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-accent"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-success/15 text-success">
                  <MessageCircle className="size-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-foreground">
                    Chat on WhatsApp
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    Speak directly with the school office
                  </span>
                </span>
              </a>

              <a
                href={SCHOOL_INFO.phone.href}
                onClick={() => setMenuOpen(false)}
                className="flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left transition-colors hover:bg-accent"
              >
                <span className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
                  <Phone className="size-4" aria-hidden="true" />
                </span>
                <span className="min-w-0">
                  <span className="block text-sm font-semibold text-foreground">
                    Call Admissions
                  </span>
                  <span className="block text-xs text-muted-foreground">
                    {SCHOOL_INFO.phone.display}
                  </span>
                </span>
              </a>
            </div>
          </div>
        )}

        {/* Calm Primary Trigger */}
        <button
          type="button"
          onClick={handleToggle}
          aria-expanded={menuOpen || chatOpen}
          aria-label={chatOpen || menuOpen ? "Close school concierge" : "Open school concierge and chat"}
          className="flex h-12 items-center gap-2.5 rounded-full border border-brand-gold/40 bg-hero px-4 text-sm font-semibold text-hero-foreground shadow-premium transition-transform duration-200 hover:scale-[1.02] active:scale-[0.98] focus-visible:outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
          {chatOpen || menuOpen ? (
            <>
              <X className="size-4 text-brand-gold" aria-hidden="true" />
              <span>Close</span>
            </>
          ) : (
            <>
              <MessageSquareText className="size-4 text-brand-gold" aria-hidden="true" />
              <span className="hidden sm:inline">Help &amp; Chat</span>
              <span className="sm:hidden">Help</span>
            </>
          )}
        </button>
      </div>
    </>
  );
}
