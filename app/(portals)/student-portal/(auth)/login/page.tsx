"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, EyeOff, Loader2, BookOpen, ArrowLeft, Phone } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { toast } from "sonner";
import InstallPrompt from "@/components/ui/InstallPrompt";
import { ThemeToggle } from "@/components/portals/ThemeToggle";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";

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
        router.push("/student-portal/dashboard");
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
    <div className="min-h-screen flex flex-col items-center justify-center p-4 relative bg-background">
      <div className="absolute inset-0 z-0">
        <Image
          src="/1.jpg"
          alt="The Benedictine Academy Campus"
          fill
          sizes="100vw"
          className="object-cover"
          priority
        />
        <div className="absolute inset-0 bg-black/65 backdrop-blur-[2px]" />
      </div>

      <div className="fixed top-4 right-4 z-20">
        <ThemeToggle />
      </div>

      <div className="relative z-10 flex w-full max-w-md flex-col items-center gap-4 py-6">
        <Card className="w-full shadow-2xl border-border/80">
          <CardHeader className="text-center space-y-3 pb-2">
            <div className="mx-auto relative h-16 w-16 rounded-2xl overflow-hidden border border-border shadow-sm bg-card">
              <Image
                src="/logo.jpg"
                alt="The Benedictine Academy Logo"
                fill
                className="object-cover"
                priority
                sizes="64px"
              />
            </div>
            <div className="space-y-1">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-semibold text-primary">
                <BookOpen className="h-3.5 w-3.5" />
                Result Checker
              </div>
              <CardTitle className="text-2xl font-bold">Student Portal</CardTitle>
              <CardDescription>
                Enter your School ID, Card ID, and password to continue
              </CardDescription>
            </div>
          </CardHeader>

          <CardContent className="pt-4">
            <form onSubmit={handleLogin} className="space-y-4" noValidate>
              <div className="space-y-1.5">
                <Label htmlFor="school-id">School ID</Label>
                <Input
                  id="school-id"
                  type="text"
                  value={schoolId}
                  onChange={(e) => setSchoolId(e.target.value)}
                  placeholder="e.g. TBA/2026/0123"
                  required
                  autoComplete="off"
                  disabled={loading}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="card-id">Card ID</Label>
                <Input
                  id="card-id"
                  type="text"
                  value={studentId}
                  onChange={(e) => setStudentId(e.target.value)}
                  placeholder="e.g. TBA/STU/2026/001"
                  required
                  autoComplete="username"
                  disabled={loading}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="password">Password</Label>
                <div className="relative">
                  <Input
                    id="password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="pr-10"
                    required
                    autoComplete="current-password"
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1"
                    aria-label={showPassword ? "Hide password" : "Show password"}
                  >
                    {showPassword ? (
                      <EyeOff className="h-4 w-4" />
                    ) : (
                      <Eye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>

              <Button type="submit" disabled={loading} className="w-full h-11">
                {loading ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Signing in...
                  </>
                ) : (
                  "Sign In"
                )}
              </Button>
            </form>

            <div className="mt-6 space-y-2 text-center text-xs text-muted-foreground">
              <p className="flex items-center justify-center gap-1 flex-wrap">
                <span>Forgot your password? Contact the school office:</span>
                <a
                  href="tel:+2347059443788"
                  className="inline-flex items-center gap-1 font-medium text-primary hover:underline"
                >
                  <Phone className="h-3 w-3" />
                  +234 705 944 3788
                </a>
              </p>
              <div>
                <Link
                  href="/"
                  className="inline-flex items-center gap-1.5 text-sm text-muted-foreground hover:text-primary font-medium transition-colors"
                >
                  <ArrowLeft className="h-3.5 w-3.5" />
                  Back to Home
                </Link>
              </div>
            </div>
          </CardContent>
        </Card>

        <InstallPrompt />
      </div>
    </div>
  );
}
