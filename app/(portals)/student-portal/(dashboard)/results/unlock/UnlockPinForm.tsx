"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Lock, Phone } from "lucide-react";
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

export function UnlockPinForm({ targetSession }: { targetSession?: string }) {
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
    <div className="flex min-h-[60vh] items-center justify-center p-2">
      <Card className="w-full max-w-sm text-center shadow-card">
        <CardHeader className="space-y-3">
          <div className="mx-auto flex size-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Lock className="size-6" aria-hidden="true" />
          </div>
          <div className="space-y-1">
            <CardTitle className="text-xl">Enter Result PIN</CardTitle>
            <CardDescription>
              Your 6-digit Result PIN is printed on your Benedictine Academy
              student card. Once unlocked, you can switch between terms freely
              for 30 minutes.
            </CardDescription>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          <form onSubmit={handleSubmit} className="space-y-4">
            <Input
              type="password"
              inputMode="numeric"
              pattern="\d*"
              value={pin}
              onChange={(e) => setPin(e.target.value.replace(/\D/g, ""))}
              placeholder="• • • • • •"
              maxLength={6}
              className="h-14 text-center font-mono text-2xl tracking-[0.45em]"
              autoFocus
              disabled={loading}
              aria-label="Result PIN"
            />
            <Button
              type="submit"
              disabled={loading || !pin.trim()}
              className="h-11 w-full gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="size-4 animate-spin" aria-hidden="true" />
                  Verifying PIN...
                </>
              ) : (
                "Unlock Report Card"
              )}
            </Button>
          </form>

          <p className="flex flex-wrap items-center justify-center gap-1 pt-1 text-xs text-muted-foreground">
            <span>Lost your PIN? Contact the school office:</span>
            <a
              href={SCHOOL_INFO.phone.href}
              className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
            >
              <Phone className="size-3" aria-hidden="true" />
              {SCHOOL_INFO.phone.display}
            </a>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
