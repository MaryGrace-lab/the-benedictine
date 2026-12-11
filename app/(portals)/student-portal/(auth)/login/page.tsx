"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  Loader2,
  BookOpen,
  Phone,
  Hash,
  CreditCard,
  Lock,
  ArrowRight,
} from "lucide-react";
import { toast } from "sonner";
import { AuthSplitShell } from "@/components/portals/AuthSplitShell";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { SCHOOL_INFO } from "@/lib/school-info";

function getSafeRedirect(prefix: string, fallback: string): string {
  if (typeof window === "undefined") return fallback;
  const param = new URLSearchParams(window.location.search).get("redirect");
  if (param && param.startsWith(prefix) && !param.startsWith("//")) {
    return param;
  }
  return fallback;
}

export default function StudentLoginPage() {
  const router = useRouter();
  const [schoolId, setSchoolId] = useState("");
  const [studentId, setStudentId] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();

    const trimmedSchoolId = schoolId.trim();
    const trimmedStudentId = studentId.trim();
    const trimmedPassword = password.trim();

    if (!trimmedSchoolId || !trimmedStudentId || !trimmedPassword) {
      toast.error("Please fill in all fields");
      return;
    }

    setLoading(true);

    try {
      const res = await fetch("/api/auth/student-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          schoolId: trimmedSchoolId,
          studentId: trimmedStudentId,
          password: trimmedPassword,
        }),
      });

      const data = await res.json();

      if (res.ok) {
        toast.success("Login successful!");
        router.push(
          getSafeRedirect("/student-portal/", "/student-portal/dashboard")
        );
        router.refresh();
      } else {
        toast.error(data.error || "Invalid credentials");
      }
    } catch {
      toast.error("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthSplitShell
      activeRole="student"
      eyebrow="Result Checker"
      eyebrowIcon={BookOpen}
      titlePrefix="Student"
      titleAccent="Portal"
      subtitle="Enter your School ID, Card ID, and password to view your academic report cards."
      heroImage="/classroom.jpg"
      heroImageAlt="Students learning at The Benedictine Academy"
      editorialHeading="Your Academic Journey, Clearly Recorded."
      editorialSubcopy="Access verified termly report cards, attendance summaries, and teacher remarks securely from home or on mobile."
      footerNote={
        <p className="flex flex-wrap items-center justify-center gap-1">
          <span>Forgot your password? Contact the school office:</span>
          <a
            href={SCHOOL_INFO.phone.href}
            className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
          >
            <Phone className="size-3" aria-hidden="true" />
            {SCHOOL_INFO.phone.display}
          </a>
        </p>
      }
    >
      <form onSubmit={handleLogin} className="space-y-4" noValidate>
        <div className="space-y-1.5">
          <Label
            htmlFor="school-id"
            className="text-xs font-semibold text-foreground"
          >
            School ID
          </Label>
          <div className="relative">
            <Hash
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="school-id"
              type="text"
              value={schoolId}
              onChange={(e) => setSchoolId(e.target.value)}
              placeholder="e.g. TBA/2026/0123"
              className="h-11 pl-10"
              required
              autoComplete="off"
              disabled={loading}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label
            htmlFor="card-id"
            className="text-xs font-semibold text-foreground"
          >
            Card ID
          </Label>
          <div className="relative">
            <CreditCard
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="card-id"
              type="text"
              value={studentId}
              onChange={(e) => setStudentId(e.target.value)}
              placeholder="e.g. TBA/STU/2026/001"
              className="h-11 pl-10"
              required
              autoComplete="username"
              disabled={loading}
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label
            htmlFor="password"
            className="text-xs font-semibold text-foreground"
          >
            Password
          </Label>
          <div className="relative">
            <Lock
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="password"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Enter your password"
              className="h-11 pr-10 pl-10"
              required
              autoComplete="current-password"
              disabled={loading}
            />
            <button
              type="button"
              onClick={() => setShowPassword((v) => !v)}
              className="absolute top-1/2 right-2.5 -translate-y-1/2 rounded-md p-1.5 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              aria-label={showPassword ? "Hide password" : "Show password"}
            >
              {showPassword ? (
                <EyeOff className="size-4" aria-hidden="true" />
              ) : (
                <Eye className="size-4" aria-hidden="true" />
              )}
            </button>
          </div>
        </div>

        <Button
          type="submit"
          disabled={loading}
          className="group mt-2 h-11 w-full gap-2 font-semibold"
        >
          {loading ? (
            <>
              <Loader2 className="size-4 animate-spin" aria-hidden="true" />
              Signing in...
            </>
          ) : (
            <>
              <span>Sign In</span>
              <ArrowRight
                className="size-4 transition-transform group-hover:translate-x-0.5"
                aria-hidden="true"
              />
            </>
          )}
        </Button>
      </form>
    </AuthSplitShell>
  );
}
