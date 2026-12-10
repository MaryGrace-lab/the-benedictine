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

export default function UnlockResultsPage() {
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
        toast.success("Results unlocked!");
        router.push("/student-portal/results");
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
    <div className="min-h-[60vh] flex items-center justify-center p-2">
      <Card className="w-full max-w-sm text-center">
        <CardHeader className="space-y-3">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-primary/10 text-primary">
            <Lock className="h-6 w-6" />
          </div>
          <div className="space-y-1">
            <CardTitle className="text-xl">Enter Result PIN</CardTitle>
            <CardDescription>
              Your 6-digit Result PIN is printed on your Benedictine Academy
              student card.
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
              className="h-14 text-center tracking-[0.45em] text-2xl font-mono"
              autoFocus
              disabled={loading}
              aria-label="Result PIN"
            />
            <Button
              type="submit"
              disabled={loading || !pin.trim()}
              className="w-full h-11 gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  Verifying PIN...
                </>
              ) : (
                "Unlock Report Card"
              )}
            </Button>
          </form>

          <p className="text-xs text-muted-foreground flex items-center justify-center gap-1 flex-wrap pt-1">
            <span>Lost your PIN? Contact the school office:</span>
            <a
              href="tel:+2347059443788"
              className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
            >
              <Phone className="h-3 w-3" />
              +234 705 944 3788
            </a>
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
