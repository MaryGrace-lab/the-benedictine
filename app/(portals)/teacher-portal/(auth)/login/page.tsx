"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Eye,
  EyeOff,
  Loader2,
  GraduationCap,
  Mail,
  Lock,
  ArrowRight,
  Phone,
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

export default function TeacherLoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmedEmail = email.trim().toLowerCase();
    const trimmedPassword = password.trim();

    if (!trimmedEmail || !trimmedPassword) {
      toast.error("Please fill in all fields");
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmedEmail)) {
      toast.error("Please enter a valid email address");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/teacher-login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          email: trimmedEmail,
          password: trimmedPassword,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        toast.success("Welcome back!");
        router.push(
          getSafeRedirect("/teacher-portal/", "/teacher-portal/dashboard")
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
      activeRole="teacher"
      eyebrow="Faculty Workspace"
      eyebrowIcon={GraduationCap}
      titlePrefix="Teacher"
      titleAccent="Portal"
      subtitle="Sign in to record assessments, bulk upload scores, and manage your assigned classes."
      heroImage="/secondary.jpg"
      heroImageAlt="The Benedictine Academy Secondary School Faculty"
      editorialHeading="Empowering Faculty With Effortless Grading."
      editorialSubcopy="Scoped directly to your assigned classes and subjects—record continuous assessments, exams, attendance, and student feedback with clarity."
      footerNote={
        <p className="flex flex-wrap items-center justify-center gap-1">
          <span>Need account access? Contact the school office:</span>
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
          <Label htmlFor="email" className="text-xs font-semibold text-foreground">
            Email Address
          </Label>
          <div className="relative">
            <Mail
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <Input
              id="email"
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email Address"
              className="h-11 pl-10"
              required
              autoComplete="email"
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
