"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, KeyRound, Phone, ArrowRight, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { SCHOOL_INFO } from "@/lib/school-info";

export function UnlockPinForm({
  targetSession,
  hasPin = true,
}: {
  targetSession?: string;
  hasPin?: boolean;
}) {
  const router = useRouter();
  const [pin, setPin] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!pin.trim()) {
      toast.error("Please enter your Result PIN");
      return;
    }
    setLoading(true);
    try {
      const res = await fetch("/api/auth/verify-pin", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pin: pin.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success("Results unlocked for 30 minutes!");
        const dest = targetSession
          ? `/student-portal/results?session=${encodeURIComponent(targetSession)}`
          : "/student-portal/results";
        router.push(dest);
        router.refresh();
      } else {
        toast.error(data.error || "Incorrect PIN");
        if (res.status === 401) setPin("");
      }
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-[65vh] items-center justify-center px-2 py-6">
      <Card className="w-full max-w-[400px] border-border/85 text-center shadow-card">
        <CardHeader className="space-y-3.5 pb-3">
          <div className="mx-auto flex size-13 items-center justify-center rounded-2xl border border-brand-gold/30 bg-primary/10 text-primary">
            <KeyRound className="size-6" aria-hidden="true" />
          </div>
          <div className="space-y-1.5">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-primary">
              Verified Access
            </p>
            <CardTitle className="font-display text-3xl font-bold tracking-tight">
              Enter{" "}
              <span className="italic font-medium text-primary">Result PIN</span>
            </CardTitle>
            <CardDescription className="leading-relaxed">
              Enter the 6-digit PIN printed on your Benedictine Academy student
              card to unlock your report cards for 30 minutes.
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-5">
          {!hasPin ? (
            <div className="rounded-xl border border-warning/30 bg-warning/10 p-4 text-sm text-foreground space-y-2">
              <p className="font-semibold">No Result PIN Configured Yet</p>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Your Result PIN has not been issued or has been cleared. Please
                contact the school office to obtain your 6-digit Result PIN.
              </p>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-4">
              <Input
                type="password"
                inputMode="numeric"
                pattern="\d*"
                value={pin}
                onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
                placeholder="• • • • • •"
                maxLength={6}
                className="h-14 rounded-xl bg-muted/40 text-center font-mono text-2xl tracking-[0.45em] tabular-nums"
                autoFocus
                disabled={loading}
                aria-label="Result PIN"
              />
              <Button
                type="submit"
                disabled={loading || !pin.trim()}
                className="group h-11 w-full gap-2 font-semibold"
              >
                {loading ? (
                  <>
                    <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                    Verifying PIN...
                  </>
                ) : (
                  <>
                    <span>Unlock Report Card</span>
                    <ArrowRight
                      className="size-4 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </>
                )}
              </Button>
            </form>
          )}

          <div className="space-y-2 border-t border-border/70 pt-4 text-xs text-muted-foreground">
            <p className="inline-flex items-center justify-center gap-1.5">
              <ShieldCheck className="size-3.5 text-success" aria-hidden="true" />
              <span>Switch between terms freely once unlocked</span>
            </p>
            <p className="flex flex-wrap items-center justify-center gap-1">
              <span>Lost your PIN? Contact the school office:</span>
              <a
                href={SCHOOL_INFO.phone.href}
                className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
              >
                <Phone className="size-3" aria-hidden="true" />
                {SCHOOL_INFO.phone.display}
              </a>
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
