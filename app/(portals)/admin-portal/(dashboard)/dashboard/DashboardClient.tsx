"use client";

import React from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Users,
  GraduationCap,
  CheckCircle2,
  CalendarDays,
  Upload,
  UserPlus,
  FileSpreadsheet,
  FilePenLine,
  RefreshCw,
  Clock,
  ArrowUpRight,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from "recharts";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { formatTerm, formatScore } from "@/lib/constants";
import { calculateGrade } from "@/lib/grading";

interface ClassBreakdown {
  className: string;
  totalStudents: number;
  uploadedStudents: number;
  completionPct: number;
}

interface RecentResult {
  id: string;
  studentId: string;
  studentName: string;
  studentClass: string;
  sessionId: string;
  sessionYear: string;
  sessionTerm: string;
  percentageAvg: number | null;
  uploadedByName: string;
  uploadedByRole: string | null;
  updatedAt: string;
}

interface Props {
  adminName: string;
  stats: {
    totalStudents: number;
    totalTeachers: number;
    activeSessionUploadedCount: number;
    completionPct: number;
  };
  activeSession: { id: string; year: string; term: string } | null;
  classBreakdown: ClassBreakdown[];
  recentResults: RecentResult[];
  pendingStudents: { studentId: string; name: string; class: string }[];
}

const PAGE_SIZE = 10;

function usePagination<T>(items: T[]) {
  const [page, setPage] = React.useState(1);
  const pageCount = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
  // Keep the page in range when the list shrinks after a refresh.
  const current = Math.min(page, pageCount);
  const start = (current - 1) * PAGE_SIZE;
  return {
    page: current,
    pageCount,
    setPage,
    start,
    rows: items.slice(start, start + PAGE_SIZE),
    total: items.length,
  };
}

function TablePagination({
  page,
  pageCount,
  setPage,
  start,
  shown,
  total,
  label,
}: {
  page: number;
  pageCount: number;
  setPage: (p: number) => void;
  start: number;
  shown: number;
  total: number;
  label: string;
}) {
  if (total <= PAGE_SIZE) return null;
  return (
    <nav
      aria-label={label}
      className="mt-4 flex flex-col items-center justify-between gap-3 sm:flex-row"
    >
      <p className="text-xs text-muted-foreground" aria-live="polite">
        Showing {start + 1}–{start + shown} of {total}
      </p>
      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          onClick={() => setPage(page - 1)}
          disabled={page <= 1}
          aria-label="Previous page"
        >
          <ChevronLeft className="h-4 w-4" />
          <span className="hidden sm:inline">Previous</span>
        </Button>
        <span className="text-xs font-medium text-foreground tabular-nums">
          Page {page} of {pageCount}
        </span>
        <Button
          variant="outline"
          size="sm"
          onClick={() => setPage(page + 1)}
          disabled={page >= pageCount}
          aria-label="Next page"
        >
          <span className="hidden sm:inline">Next</span>
          <ChevronRight className="h-4 w-4" />
        </Button>
      </div>
    </nav>
  );
}

function getGradeVariant(avg: number | null): "success" | "default" | "warning" | "destructive" | "secondary" {
  if (avg === null || avg === undefined) return "secondary";
  const g = calculateGrade(avg);
  if (g === "A") return "success";
  if (g === "B") return "default";
  if (g === "C") return "warning";
  return "destructive";
}

export default function DashboardClient({
  adminName,
  stats,
  activeSession,
  classBreakdown,
  recentResults,
  pendingStudents,
}: Props) {
  const router = useRouter();
  const [refreshing, setRefreshing] = React.useState(false);
  const recentPage = usePagination(recentResults);
  const pendingPage = usePagination(pendingStudents);

  const handleRefresh = () => {
    setRefreshing(true);
    router.refresh();
    window.setTimeout(() => setRefreshing(false), 500);
  };

  return (
    <div className="space-y-6">
      {/* ── Welcome Header & Quick Actions ── */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Welcome back, {adminName}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Live overview of student enrollment, teacher result uploads, and
            active term progress.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={handleRefresh}
            disabled={refreshing}
            className="gap-1.5"
          >
            <RefreshCw
              className={`h-4 w-4 ${refreshing ? "animate-spin" : ""}`}
            />
            Sync Now
          </Button>
          <Button asChild size="sm" className="gap-1.5">
            <Link href="/admin-portal/students/create">
              <UserPlus className="h-4 w-4" />
              Add Students
            </Link>
          </Button>
          <Button asChild variant="secondary" size="sm" className="gap-1.5">
            <Link href="/admin-portal/results/bulk-upload">
              <FileSpreadsheet className="h-4 w-4" />
              Bulk Upload
            </Link>
          </Button>
        </div>
      </div>

      {/* ── KPI Cards ── */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="py-5">
          <CardContent className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Total Students
              </p>
              <p className="text-2xl sm:text-3xl font-bold text-foreground mt-1 tabular-nums">
                {stats.totalStudents}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Users className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="py-5">
          <CardContent className="space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Active Term Uploaded
                </p>
                <p className="text-2xl sm:text-3xl font-bold text-foreground mt-1 tabular-nums">
                  {stats.activeSessionUploadedCount}
                  <span className="text-sm font-medium text-muted-foreground">
                    {" "}
                    / {stats.totalStudents}
                  </span>
                </p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-success/15 text-success">
                <CheckCircle2 className="h-5 w-5" />
              </div>
            </div>
            <div className="space-y-1">
              <Progress value={stats.completionPct} />
              <p className="text-[11px] text-muted-foreground">
                {stats.completionPct}% of students have results compiled
              </p>
            </div>
          </CardContent>
        </Card>

        <Card className="py-5">
          <CardContent className="flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Active Teachers
              </p>
              <p className="text-2xl sm:text-3xl font-bold text-foreground mt-1 tabular-nums">
                {stats.totalTeachers}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-gold/15 text-primary">
              <GraduationCap className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="py-5">
          <CardContent className="flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                Active Session
              </p>
              {activeSession ? (
                <>
                  <p className="text-lg sm:text-xl font-bold text-foreground mt-1 truncate">
                    {activeSession.year}
                  </p>
                  <Badge variant="success" className="mt-1">
                    {formatTerm(activeSession.term)}
                  </Badge>
                </>
              ) : (
                <p className="text-sm font-semibold text-destructive mt-1.5">
                  No active session
                </p>
              )}
            </div>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
              <CalendarDays className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* ── Class Result Progress & Chart ── */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-7">
          <CardHeader>
            <CardTitle className="text-base sm:text-lg">
              Class Result Completion
            </CardTitle>
            <CardDescription>
              {activeSession
                ? `Enrolled students vs results uploaded for ${activeSession.year} (${formatTerm(activeSession.term)})`
                : "Activate an academic session to track per-class upload progress"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart
                  data={classBreakdown}
                  margin={{ top: 8, right: 8, left: -16, bottom: 0 }}
                >
                  <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
                  <XAxis
                    dataKey="className"
                    tick={{ fontSize: 12 }}
                    className="fill-muted-foreground"
                  />
                  <YAxis
                    allowDecimals={false}
                    tick={{ fontSize: 12 }}
                    className="fill-muted-foreground"
                  />
                  <Tooltip
                    contentStyle={{
                      backgroundColor: "var(--card)",
                      borderColor: "var(--border)",
                      borderRadius: "12px",
                      color: "var(--foreground)",
                    }}
                  />
                  <Bar
                    dataKey="totalStudents"
                    name="Enrolled"
                    fill="var(--chart-2)"
                    radius={[6, 6, 0, 0]}
                  />
                  <Bar
                    dataKey="uploadedStudents"
                    name="Results Uploaded"
                    fill="var(--chart-1)"
                    radius={[6, 6, 0, 0]}
                  />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </CardContent>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader>
            <CardTitle className="text-base sm:text-lg">
              Per-Class Tracker
            </CardTitle>
            <CardDescription>
              Real-time teacher &amp; admin upload coverage by class
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-3.5">
            {classBreakdown.map((item) => (
              <div key={item.className} className="space-y-1.5">
                <div className="flex items-center justify-between text-xs sm:text-sm">
                  <Link
                    href={`/admin-portal/students?class=${encodeURIComponent(item.className)}`}
                    className="font-semibold text-foreground hover:text-primary transition-colors"
                  >
                    {item.className}
                  </Link>
                  <span className="text-muted-foreground tabular-nums">
                    <strong className="text-foreground">
                      {item.uploadedStudents}
                    </strong>{" "}
                    / {item.totalStudents} ({item.completionPct}%)
                  </span>
                </div>
                <Progress value={item.completionPct} />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* ── Uploaded Results Feed & Pending Tracker ── */}
      <Card>
        <CardHeader className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <CardTitle className="text-base sm:text-lg">
              Result Upload Tracking
            </CardTitle>
            <CardDescription>
              Automatically updates whenever teachers or admins upload or edit
              student results.
            </CardDescription>
          </div>
          <div className="flex flex-wrap gap-2">
            <Button asChild variant="outline" size="sm" className="gap-1.5">
              <Link href="/admin-portal/results/upload">
                <Upload className="h-3.5 w-3.5" />
                Upload Single
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="gap-1.5">
              <Link href="/admin-portal/results/edit">
                <FilePenLine className="h-3.5 w-3.5" />
                Edit Results
              </Link>
            </Button>
          </div>
        </CardHeader>

        <CardContent>
          <Tabs defaultValue="uploaded">
            <TabsList className="w-full sm:w-auto">
              <TabsTrigger value="uploaded" className="gap-1.5">
                <CheckCircle2 className="h-3.5 w-3.5" />
                Recent Uploads ({recentResults.length})
              </TabsTrigger>
              <TabsTrigger value="pending" className="gap-1.5">
                <Clock className="h-3.5 w-3.5" />
                Pending Active Term ({pendingStudents.length})
              </TabsTrigger>
            </TabsList>

            <TabsContent value="uploaded">
              {recentResults.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
                  No results have been uploaded yet.
                </div>
              ) : (
                <Table ariaLabel="Recent student result uploads">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Class</TableHead>
                      <TableHead>Session</TableHead>
                      <TableHead>Average</TableHead>
                      <TableHead>Uploaded By</TableHead>
                      <TableHead>Updated</TableHead>
                      <TableHead className="text-right">Actions</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {recentPage.rows.map((item) => (
                      <TableRow key={item.id}>
                        <TableCell>
                          <Link
                            href={`/admin-portal/students/${item.studentId}`}
                            className="font-semibold text-foreground hover:text-primary transition-colors block"
                          >
                            {item.studentName}
                          </Link>
                          <span className="text-xs font-mono text-muted-foreground">
                            {item.studentId}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">{item.studentClass}</Badge>
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {item.sessionYear} · {formatTerm(item.sessionTerm)}
                        </TableCell>
                        <TableCell>
                          <Badge variant={getGradeVariant(item.percentageAvg)}>
                            {formatScore(item.percentageAvg, "%")}
                            {item.percentageAvg !== null &&
                            item.percentageAvg !== undefined
                              ? ` (${calculateGrade(item.percentageAvg)})`
                              : ""}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs">
                          <span className="font-medium text-foreground">
                            {item.uploadedByName}
                          </span>
                          {item.uploadedByRole && (
                            <span className="ml-1.5 text-[10px] uppercase tracking-wider text-muted-foreground">
                              ({item.uploadedByRole})
                            </span>
                          )}
                        </TableCell>
                        <TableCell className="text-xs text-muted-foreground whitespace-nowrap">
                          {new Date(item.updatedAt).toLocaleDateString(
                            undefined,
                            {
                              month: "short",
                              day: "numeric",
                              hour: "2-digit",
                              minute: "2-digit",
                            }
                          )}
                        </TableCell>
                        <TableCell className="text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1">
                            <Button asChild variant="ghost" size="sm">
                              <Link
                                href={`/admin-portal/students/${item.studentId}`}
                                className="gap-1"
                              >
                                View
                                <ArrowUpRight className="h-3.5 w-3.5" />
                              </Link>
                            </Button>
                            <Button asChild variant="outline" size="sm">
                              <Link
                                href={`/admin-portal/results/edit?studentId=${encodeURIComponent(item.studentId)}&sessionId=${encodeURIComponent(item.sessionId)}`}
                              >
                                Edit
                              </Link>
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
              <TablePagination
                {...recentPage}
                shown={recentPage.rows.length}
                label="Recent uploads pagination"
              />
            </TabsContent>

            <TabsContent value="pending">
              {!activeSession ? (
                <div className="rounded-xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground flex flex-col items-center gap-2">
                  <AlertCircle className="h-5 w-5 text-warning" />
                  <span>
                    No active academic session selected. Activate a session in{" "}
                    <Link
                      href="/admin-portal/sessions"
                      className="text-primary underline font-medium"
                    >
                      Sessions
                    </Link>{" "}
                    to track pending results.
                  </span>
                </div>
              ) : pendingStudents.length === 0 ? (
                <div className="rounded-xl border border-dashed border-success/40 bg-success/5 py-10 text-center text-sm text-success font-medium">
                  All enrolled students have compiled results for{" "}
                  {activeSession.year} ({formatTerm(activeSession.term)})!
                </div>
              ) : (
                <Table ariaLabel="Students pending result uploads">
                  <TableHeader>
                    <TableRow>
                      <TableHead>Student</TableHead>
                      <TableHead>Card ID</TableHead>
                      <TableHead>Class</TableHead>
                      <TableHead className="text-right">Action</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {pendingPage.rows.map((stu) => (
                      <TableRow key={stu.studentId}>
                        <TableCell className="font-semibold text-foreground">
                          {stu.name}
                        </TableCell>
                        <TableCell className="font-mono text-xs text-muted-foreground">
                          {stu.studentId}
                        </TableCell>
                        <TableCell>
                          <Badge variant="secondary">{stu.class}</Badge>
                        </TableCell>
                        <TableCell className="text-right">
                          <Button asChild size="sm" variant="outline">
                            <Link
                              href={`/admin-portal/results/upload?studentId=${encodeURIComponent(stu.studentId)}`}
                            >
                              Upload Result
                            </Link>
                          </Button>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              )}
              {activeSession && (
                <TablePagination
                  {...pendingPage}
                  shown={pendingPage.rows.length}
                  label="Pending students pagination"
                />
              )}
            </TabsContent>
          </Tabs>
        </CardContent>
      </Card>
    </div>
  );
}
