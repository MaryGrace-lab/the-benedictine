// Server Component — pure presentation with zero client hooks
import React from "react";
import Link from "next/link";
import {
  FileCheck2,
  Award,
  TrendingUp,
  Bell,
  UserCircle,
  Settings,
  ArrowRight,
  CalendarDays,
  BookOpen,
  Lock,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { formatStream, formatTerm, formatScore } from "@/lib/constants";
import { calculateGrade, GradeLabel } from "@/lib/grading";

interface Props {
  student: {
    firstName: string;
    lastName: string;
    class: string;
    studentId: string;
    studentType: string | null;
  };
  activeSession: { id: string; year: string; term: string } | null;
  isResultsUnlocked: boolean;
  featuredResult: {
    sessionId: string;
    sessionLabel: string;
    isActiveTerm: boolean;
    percentageAvg: number | null;
    remark: string | null;
    totalScore: number | null;
    totalCumulative: number | null;
  } | null;
  totalSessions: number;
  bestAverage: number | null;
  notifications: {
    id: string;
    sessionId: string;
    type: "new" | "updated";
    sessionLabel: string;
    average: number | null;
    timestamp: string;
  }[];
}

export default function StudentDashboardClient({
  student,
  activeSession,
  isResultsUnlocked,
  featuredResult,
  totalSessions,
  bestAverage,
  notifications,
}: Props) {
  const featuredGrade =
    isResultsUnlocked &&
    featuredResult &&
    (featuredResult.totalCumulative ?? 0) > 0 &&
    featuredResult.percentageAvg !== null &&
    featuredResult.percentageAvg !== undefined
      ? calculateGrade(featuredResult.percentageAvg)
      : null;

  return (
    <div className="space-y-6">
      {/* Mobile-First Welcome Card */}
      <Card className="bg-gradient-to-br from-primary/10 via-card to-brand-gold/10 border-primary/20">
        <CardContent className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5 min-w-0">
            <div className="flex h-12 w-12 sm:h-14 sm:w-14 shrink-0 items-center justify-center rounded-2xl bg-primary text-primary-foreground text-base sm:text-lg font-bold shadow-sm">
              {student.firstName[0]}
              {student.lastName[0]}
            </div>
            <div className="min-w-0 space-y-1">
              <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-foreground truncate">
                Hello, {student.firstName}!
              </h1>
              <div className="flex flex-wrap items-center gap-1.5 text-xs">
                <Badge variant="secondary">{student.class}</Badge>
                {student.studentType && (
                  <Badge variant="outline">
                    {formatStream(student.studentType)}
                  </Badge>
                )}
                <span className="font-mono text-muted-foreground">
                  {student.studentId}
                </span>
              </div>
            </div>
          </div>

          <Button asChild size="lg" className="w-full sm:w-auto gap-2 shrink-0">
            <Link href="/student-portal/results">
              <FileCheck2 className="h-4 w-4" />
              Check My Results
              <ArrowRight className="h-4 w-4" />
            </Link>
          </Button>
        </CardContent>
      </Card>

      {/* Responsive KPI Strip (stacks cleanly on 375px phones) */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="py-5">
          <CardContent className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Latest Average
              </p>
              <p className="text-2xl sm:text-3xl font-bold text-foreground mt-1 tabular-nums">
                {!isResultsUnlocked && totalSessions > 0
                  ? "Locked"
                  : formatScore(featuredResult?.percentageAvg, "%")}
              </p>
              {!isResultsUnlocked && totalSessions > 0 ? (
                <p className="text-xs text-muted-foreground mt-0.5 inline-flex items-center gap-1">
                  <Lock className="h-3 w-3" aria-hidden="true" />
                  Unlock with Result PIN
                </p>
              ) : featuredGrade ? (
                <p className="text-xs text-muted-foreground mt-0.5">
                  Grade {featuredGrade} · {GradeLabel[featuredGrade]}
                </p>
              ) : null}
            </div>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <TrendingUp className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="py-5">
          <CardContent className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Best Average
              </p>
              <p className="text-2xl sm:text-3xl font-bold text-foreground mt-1 tabular-nums">
                {!isResultsUnlocked && totalSessions > 0
                  ? "Locked"
                  : formatScore(bestAverage, "%")}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                Across {totalSessions} term{totalSessions === 1 ? "" : "s"}
              </p>
            </div>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-brand-gold/15 text-primary">
              <Award className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="py-5">
          <CardContent className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Current Session
              </p>
              <p className="text-lg sm:text-xl font-bold text-foreground mt-1 truncate">
                {activeSession ? activeSession.year : "—"}
              </p>
              <p className="text-xs text-muted-foreground mt-0.5">
                {activeSession ? formatTerm(activeSession.term) : "Not active"}
              </p>
            </div>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
              <CalendarDays className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Latest Result Highlight Card */}
      {featuredResult ? (
        <Card>
          <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <CardTitle className="text-base sm:text-lg flex items-center gap-2 flex-wrap">
                <span>Latest Compiled Performance</span>
                <Badge variant={featuredResult.isActiveTerm ? "success" : "secondary"}>
                  {featuredResult.sessionLabel}
                </Badge>
              </CardTitle>
              <CardDescription>
                Summary of your most recent official terminal report sheet.
              </CardDescription>
            </div>
            <Button asChild size="sm" variant="outline" className="w-full sm:w-auto gap-1.5">
              <Link href={`/student-portal/results?session=${encodeURIComponent(featuredResult.sessionId)}`}>
                Open Full Report Card
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
          </CardHeader>
          <CardContent className="space-y-4">
            {!isResultsUnlocked ? (
              <div className="rounded-xl border border-primary/20 bg-primary/5 p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Lock className="h-5 w-5" aria-hidden="true" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-foreground">
                      Result Summary Locked
                    </p>
                    <p className="text-xs text-muted-foreground leading-relaxed">
                      Enter your 6-digit Result PIN to view your scores,
                      averages, and full terminal report card.
                    </p>
                  </div>
                </div>
                <Button asChild size="sm" className="shrink-0 gap-1.5">
                  <Link
                    href={`/student-portal/results/unlock?session=${encodeURIComponent(featuredResult.sessionId)}`}
                  >
                    Enter Result PIN
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </Button>
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-xl border border-border bg-muted/40 p-3.5">
                    <p className="text-xs text-muted-foreground font-medium">
                      Total Score
                    </p>
                    <p className="text-lg font-bold text-foreground mt-0.5 tabular-nums">
                      {formatScore(featuredResult.totalScore)} /{" "}
                      {formatScore(featuredResult.totalCumulative)}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-muted/40 p-3.5">
                    <p className="text-xs text-muted-foreground font-medium">
                      Percentage Average
                    </p>
                    <p className="text-lg font-bold text-foreground mt-0.5 tabular-nums">
                      {formatScore(featuredResult.percentageAvg, "%")}
                    </p>
                  </div>
                  <div className="rounded-xl border border-border bg-muted/40 p-3.5">
                    <p className="text-xs text-muted-foreground font-medium">
                      Grade Standing
                    </p>
                    <p className="text-lg font-bold text-foreground mt-0.5">
                      {featuredGrade
                        ? `${featuredGrade} — ${GradeLabel[featuredGrade]}`
                        : "In Progress"}
                    </p>
                  </div>
                </div>

                {featuredResult.remark && (
                  <div className="rounded-xl border border-primary/20 bg-primary/5 p-3.5 text-sm">
                    <p className="text-xs font-semibold uppercase tracking-wider text-primary mb-1">
                      Performance Remark
                    </p>
                    <p className="text-foreground font-medium leading-relaxed">
                      {featuredResult.remark}
                    </p>
                  </div>
                )}
              </>
            )}
          </CardContent>
        </Card>
      ) : (
        <Card className="border-dashed">
          <CardContent className="py-10 text-center space-y-2">
            <BookOpen className="h-8 w-8 mx-auto text-muted-foreground/60" />
            <p className="text-sm font-semibold text-foreground">
              No Results Published Yet
            </p>
            <p className="text-xs text-muted-foreground max-w-sm mx-auto">
              Once your teachers upload and compile your term scores, they will
              appear here automatically.
            </p>
          </CardContent>
        </Card>
      )}

      {/* Quick Actions & Result Updates */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <Bell className="h-4 w-4 text-primary" />
              Recent Result Updates
            </CardTitle>
            <CardDescription>
              Tap any term below to view, print, or download your report card.
            </CardDescription>
          </CardHeader>
          <CardContent>
            {notifications.length === 0 ? (
              <p className="text-sm text-muted-foreground py-4">
                No term updates yet.
              </p>
            ) : (
              <div className="divide-y divide-border">
                {notifications.map((n) => (
                  <Link
                    key={n.id}
                    href={`/student-portal/results?session=${encodeURIComponent(n.sessionId)}`}
                    className="py-3 flex items-center justify-between gap-3 hover:bg-accent/40 -mx-2 px-2 rounded-lg transition-colors"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-foreground truncate">
                        {n.sessionLabel}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {n.type === "updated"
                          ? "Result updated"
                          : "New result published"}{" "}
                        ·{" "}
                        {new Date(n.timestamp).toLocaleDateString(undefined, {
                          month: "short",
                          day: "numeric",
                          year: "numeric",
                        })}
                      </p>
                    </div>
                    <Badge variant="secondary" className="shrink-0">
                      {!isResultsUnlocked ? (
                        <span className="inline-flex items-center gap-1">
                          <Lock className="h-3 w-3" aria-hidden="true" />
                          PIN Required
                        </span>
                      ) : (
                        formatScore(n.average, "%")
                      )}
                    </Badge>
                  </Link>
                ))}
              </div>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-base">Quick Navigation</CardTitle>
          </CardHeader>
          <CardContent className="grid grid-cols-1 gap-2.5">
            <Button
              asChild
              variant="outline"
              className="justify-between h-12 px-4"
            >
              <Link href="/student-portal/results">
                <span className="flex items-center gap-2.5">
                  <FileCheck2 className="h-4 w-4 text-primary" />
                  View &amp; Print Report Cards
                </span>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="justify-between h-12 px-4"
            >
              <Link href="/student-portal/profile">
                <span className="flex items-center gap-2.5">
                  <UserCircle className="h-4 w-4 text-primary" />
                  My Academic Profile
                </span>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </Link>
            </Button>
            <Button
              asChild
              variant="outline"
              className="justify-between h-12 px-4"
            >
              <Link href="/student-portal/settings">
                <span className="flex items-center gap-2.5">
                  <Settings className="h-4 w-4 text-primary" />
                  Theme &amp; Display Preferences
                </span>
                <ArrowRight className="h-4 w-4 text-muted-foreground" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
