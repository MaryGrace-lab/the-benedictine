"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, ShieldCheck } from "lucide-react";
import { toast } from "sonner";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

type Props = {
  role: "admin" | "teacher";
  redirectTo: string;
};

export default function ChangePasswordForm({ role, redirectTo }: Props) {
  const router = useRouter();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [csrfToken, setCsrfToken] = useState("");

  const fetchFreshCsrf = useCallback(async (): Promise<string> => {
    try {
      const res = await fetch("/api/auth/csrf-token", { cache: "no-store" });
      if (res.ok) {
        const data = await res.json();
        if (typeof data.token === "string") {
          setCsrfToken(data.token);
          return data.token;
        }
      }
    } catch {
      // non-fatal
    }
    return "";
  }, []);

  useEffect(() => {
    fetchFreshCsrf();
  }, [fetchFreshCsrf]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedCurrent = currentPassword.trim();
    const trimmedNew = newPassword.trim();
    const trimmedConfirm = confirmPassword.trim();

    if (!trimmedCurrent || !trimmedNew || !trimmedConfirm) {
      toast.error("Please fill in all password fields");
      return;
    }

    if (trimmedNew !== trimmedConfirm) {
      toast.error("New passwords do not match");
      return;
    }

    if (trimmedNew.length < 8 || trimmedNew.length > 72) {
      toast.error("Password must be between 8 and 72 characters");
      return;
    }

    if (
      !/[A-Z]/.test(trimmedNew) ||
      !/[a-z]/.test(trimmedNew) ||
      !/[0-9]/.test(trimmedNew)
    ) {
      toast.error(
        "Password must include at least one uppercase letter, one lowercase letter, and one number"
      );
      return;
    }

    if (trimmedCurrent === trimmedNew) {
      toast.error("New password must be different from your current password");
      return;
    }

    setLoading(true);

    try {
      const submitWithToken = async (token: string) =>
        fetch("/api/auth/change-password", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            ...(token ? { "x-csrf-token": token } : {}),
          },
          body: JSON.stringify({
            currentPassword: trimmedCurrent,
            newPassword: trimmedNew,
            role,
          }),
        });

      const activeToken = csrfToken || (await fetchFreshCsrf());
      let res = await submitWithToken(activeToken);

      // Transparently retry once if the 1-hour CSRF token expired while the tab stayed open
      if (res.status === 403) {
        const refreshed = await fetchFreshCsrf();
        if (refreshed) {
          res = await submitWithToken(refreshed);
        }
      }

      const data = await res.json();

      if (res.ok) {
        toast.success("Password updated! Signing you out to log in again...");
        router.push(redirectTo);
        router.refresh();
      } else {
        toast.error(data.error || "Failed to change password");
      }
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4" noValidate>
      <div className="space-y-1.5">
        <Label htmlFor="currentPassword">Current Password</Label>
        <div className="relative">
          <Input
            id="currentPassword"
            type={showCurrent ? "text" : "password"}
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            placeholder="Enter current password"
            className="pr-10"
            required
            disabled={loading}
            autoComplete="current-password"
          />
          <button
            type="button"
            onClick={() => setShowCurrent((v) => !v)}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
            aria-label={showCurrent ? "Hide current password" : "Show current password"}
          >
            {showCurrent ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="newPassword">New Password</Label>
        <div className="relative">
          <Input
            id="newPassword"
            type={showNew ? "text" : "password"}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            placeholder="Min 8 chars, uppercase, lowercase & number"
            className="pr-10"
            required
            disabled={loading}
            autoComplete="new-password"
          />
          <button
            type="button"
            onClick={() => setShowNew((v) => !v)}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
            aria-label={showNew ? "Hide new password" : "Show new password"}
          >
            {showNew ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="confirmPassword">Confirm New Password</Label>
        <div className="relative">
          <Input
            id="confirmPassword"
            type={showConfirm ? "text" : "password"}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Re-enter new password"
            className="pr-10"
            required
            disabled={loading}
            autoComplete="new-password"
          />
          <button
            type="button"
            onClick={() => setShowConfirm((v) => !v)}
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
            aria-label={showConfirm ? "Hide confirm password" : "Show confirm password"}
          >
            {showConfirm ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
          </button>
        </div>
      </div>

      <Button type="submit" disabled={loading} className="w-full gap-2">
        {loading ? (
          <>
            <Loader2 className="h-4 w-4 animate-spin" />
            Updating Password...
          </>
        ) : (
          <>
            <ShieldCheck className="h-4 w-4" />
            Update Password
          </>
        )}
      </Button>
    </form>
  );
}
