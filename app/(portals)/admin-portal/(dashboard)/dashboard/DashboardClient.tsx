"use client";

import React from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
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
  Search,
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
import { Progress } from "@/components/ui/progress";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ChartCardSkeleton } from "@/components/portals/skeletons";
import { formatTerm, formatScore, SCHOOL_CLASSES } from "@/lib/constants";
import { calculateGrade } from "@/lib/grading";
import type { ClassBreakdownItem } from "./ClassCompletionChart";

const ClassCompletionChart = dynamic(() => import("./ClassCompletionChart"), {
  ssr: false,
  loading: () => <ChartCardSkeleton />,
});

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
  classBreakdown: ClassBreakdownItem[];
  recentResults: RecentResult[];
  pendingStudents: { studentId: string; name: string; class: string }[];
}

const PAGE_SIZE = 10;

function usePagination<T>(items: T[]) {
  const [page, setPage] = React.useState(1);
  const pageCount = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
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
          <ChevronLeft className="size-4" aria-hidden="true" />
          <span className="hidden sm:inline">Previous</span>
        </Button>
        <span className="text-xs font-medium tabular-nums text-foreground">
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
          <ChevronRight className="size-4" aria-hidden="true" />
        </Button>
      </div>
    </nav>
  );
}

function getGradeVariant(
  avg: number | null
): "success" | "default" | "warning" | "destructive" | "secondary" {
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
  const [searchQuery, setSearchQuery] = React.useState("");
  const [classFilter, setClassFilter] = React.useState("ALL");

  const filteredRecent = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return recentResults.filter((item) => {
      if (classFilter !== "ALL" && item.studentClass !== classFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.studentName.toLowerCase().includes(q) ||
        item.studentId.toLowerCase().includes(q) ||
        item.uploadedByName.toLowerCase().includes(q)
      );
    });
  }, [recentResults, searchQuery, classFilter]);

  const filteredPending = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return pendingStudents.filter((item) => {
      if (classFilter !== "ALL" && item.class !== classFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.name.toLowerCase().includes(q) ||
        item.studentId.toLowerCase().includes(q)
      );
    });
  }, [pendingStudents, searchQuery, classFilter]);

  const recentPage = usePagination(filteredRecent);
  const pendingPage = usePagination(filteredPending);

  const handleRefresh = () => {
    setRefreshing(true);
    router.refresh();
    window.setTimeout(() => setRefreshing(false), 500);
  };

  return (
    <div className="space-y-6">
      {/* ── Welcome Header & Quick Actions ── */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-foreground sm:text-3xl">
            Welcome back, {adminName}
          </h1>
          <p className="mt-1 text-sm text-muted-foreground">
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
              className={`size-4 ${refreshing ? "animate-spin" : ""}`}
              aria-hidden="true"
            />
            Sync Now
          </Button>
          <Button asChild size="sm" className="gap-1.5">
            <Link href="/admin-portal/students/create">
              <UserPlus className="size-4" aria-hidden="true" />
              Add Students
            </Link>
          </Button>
          <Button asChild variant="secondary" size="sm" className="gap-1.5">
            <Link href="/admin-portal/results/bulk-upload">
              <FileSpreadsheet className="size-4" aria-hidden="true" />
              Bulk Upload
            </Link>
          </Button>
        </div>
      </div>

      {/* ── Clickable KPI Cards ── */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Link href="/admin-portal/students" className="group block">
          <Card className="h-full py-5 transition-colors hover:border-primary/40">
            <CardContent className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Total Students
                </p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-foreground sm:text-3xl">
                  {stats.totalStudents}
                </p>
              </div>
              <div className="flex size-11 items-center justify-center rounded-xl bg-primary/10 text-primary transition-transform group-hover:scale-105">
                <Users className="size-5" aria-hidden="true" />
              </div>
            </CardContent>
          </Card>
        </Link>

        <Card className="py-5">
          <CardContent className="space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Active Term Uploaded
                </p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-foreground sm:text-3xl">
                  {stats.activeSessionUploadedCount}
                  <span className="text-sm font-medium text-muted-foreground">
                    {" "}
                    / {stats.totalStudents}
                  </span>
                </p>
              </div>
              <div className="flex size-11 items-center justify-center rounded-xl bg-success/15 text-success">
                <CheckCircle2 className="size-5" aria-hidden="true" />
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

        <Link href="/admin-portal/teachers" className="group block">
          <Card className="h-full py-5 transition-colors hover:border-primary/40">
            <CardContent className="flex items-center justify-between gap-3">
              <div>
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Active Teachers
                </p>
                <p className="mt-1 text-2xl font-bold tabular-nums text-foreground sm:text-3xl">
                  {stats.totalTeachers}
                </p>
              </div>
              <div className="flex size-11 items-center justify-center rounded-xl bg-brand-gold/20 text-primary transition-transform group-hover:scale-105">
                <GraduationCap className="size-5" aria-hidden="true" />
              </div>
            </CardContent>
          </Card>
        </Link>

        <Link href="/admin-portal/sessions" className="group block">
          <Card className="h-full py-5 transition-colors hover:border-primary/40">
            <CardContent className="flex items-center justify-between gap-3">
              <div className="min-w-0">
                <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">
                  Active Session
                </p>
                {activeSession ? (
                  <>
                    <p className="mt-1 truncate text-lg font-bold text-foreground sm:text-xl">
                      {activeSession.year}
                    </p>
                    <Badge variant="success" className="mt-1">
                      {formatTerm(activeSession.term)}
                    </Badge>
                  </>
                ) : (
                  <p className="mt-1.5 text-sm font-semibold text-destructive">
                    No active session
                  </p>
                )}
              </div>
              <div className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary transition-transform group-hover:scale-105">
                <CalendarDays className="size-5" aria-hidden="true" />
              </div>
            </CardContent>
          </Card>
        </Link>
      </div>

      {/* ── Class Result Progress & Lazy Chart ── */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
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
            <ClassCompletionChart data={classBreakdown} />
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
                    className="font-semibold text-foreground transition-colors hover:text-primary"
                  >
                    {item.className}
                  </Link>
                  <span className="tabular-nums text-muted-foreground">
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
        <CardHeader className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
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
                <Upload className="size-3.5" aria-hidden="true" />
                Upload Single
              </Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="gap-1.5">
              <Link href="/admin-portal/results/edit">
                <FilePenLine className="size-3.5" aria-hidden="true" />
                Edit Results
              </Link>
            </Button>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Quick Search & Class Filter */}
          <div className="flex flex-col gap-2.5 sm:flex-row">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
                aria-hidden="true"
              />
              <Input
                type="search"
                aria-label="Filter results by student name, ID, or uploader"
                placeholder="Search student name, Card ID, or staff..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-9"
              />
            </div>
            <Select value={classFilter} onValueChange={setClassFilter}>
              <SelectTrigger
                aria-label="Filter tracking by class"
                className="w-full sm:w-44"
              >
                <SelectValue placeholder="All Classes" />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="ALL">All Classes</SelectItem>
                {SCHOOL_CLASSES.map((cls) => (
                  <SelectItem key={cls} value={cls}>
                    {cls}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <Tabs defaultValue="uploaded">
            <TabsList className="grid w-full grid-cols-2 sm:inline-flex sm:w-auto">
              <TabsTrigger value="uploaded" className="gap-1.5">
                <CheckCircle2 className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  Recent
                  <span className="sr-only sm:not-sr-only"> Uploads</span> (
                  {filteredRecent.length})
                </span>
              </TabsTrigger>
              <TabsTrigger value="pending" className="gap-1.5">
                <Clock className="size-3.5 shrink-0" aria-hidden="true" />
                <span className="truncate">
                  Pending
                  <span className="sr-only sm:not-sr-only"> Active Term</span> (
                  {filteredPending.length})
                </span>
              </TabsTrigger>
            </TabsList>

            <TabsContent value="uploaded">
              {filteredRecent.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
                  No uploaded results match your current filter.
                </div>
              ) : (
                <>
                  {/* Mobile Cards */}
                  <div className="space-y-2.5 md:hidden">
                    {recentPage.rows.map((item) => (
                      <div
                        key={item.id}
                        className="rounded-xl border border-border bg-muted/20 p-3.5 space-y-2.5"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="min-w-0">
                            <Link
                              href={`/admin-portal/students/${item.studentId}`}
                              className="block truncate font-semibold text-foreground hover:text-primary"
                            >
                              {item.studentName}
                            </Link>
                            <p className="font-mono text-xs text-muted-foreground">
                              {item.studentId} · {item.studentClass}
                            </p>
                          </div>
                          <Badge
                            variant={getGradeVariant(item.percentageAvg)}
                            className="shrink-0"
                          >
                            {formatScore(item.percentageAvg, "%")}
                            {item.percentageAvg !== null &&
                            item.percentageAvg !== undefined
                              ? ` (${calculateGrade(item.percentageAvg)})`
                              : ""}
                          </Badge>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
                          <span>
                            {item.sessionYear} · {formatTerm(item.sessionTerm)} · By{" "}
                            <strong className="text-foreground">
                              {item.uploadedByName}
                            </strong>
                          </span>
                          <div className="flex gap-1.5">
                            <Button asChild size="sm" variant="ghost">
                              <Link
                                href={`/admin-portal/students/${item.studentId}`}
                              >
                                View
                              </Link>
                            </Button>
                            <Button asChild size="sm" variant="outline">
                              <Link
                                href={`/admin-portal/results/edit?studentId=${encodeURIComponent(item.studentId)}&sessionId=${encodeURIComponent(item.sessionId)}`}
                              >
                                Edit
                              </Link>
                            </Button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden md:block">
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
                                className="block font-semibold text-foreground transition-colors hover:text-primary"
                              >
                                {item.studentName}
                              </Link>
                              <span className="font-mono text-xs text-muted-foreground">
                                {item.studentId}
                              </span>
                            </TableCell>
                            <TableCell>
                              <Badge variant="secondary">
                                {item.studentClass}
                              </Badge>
                            </TableCell>
                            <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
                              {item.sessionYear} · {formatTerm(item.sessionTerm)}
                            </TableCell>
                            <TableCell>
                              <Badge
                                variant={getGradeVariant(item.percentageAvg)}
                              >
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
                            <TableCell className="whitespace-nowrap text-xs text-muted-foreground">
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
                            <TableCell className="whitespace-nowrap text-right">
                              <div className="inline-flex items-center gap-1">
                                <Button asChild variant="ghost" size="sm">
                                  <Link
                                    href={`/admin-portal/students/${item.studentId}`}
                                    className="gap-1"
                                  >
                                    View
                                    <ArrowUpRight className="size-3.5" aria-hidden="true" />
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
                  </div>
                </>
              )}
              <TablePagination
                {...recentPage}
                shown={recentPage.rows.length}
                label="Recent uploads pagination"
              />
            </TabsContent>

            <TabsContent value="pending">
              {!activeSession ? (
                <div className="flex flex-col items-center gap-2 rounded-xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
                  <AlertCircle className="size-5 text-warning" aria-hidden="true" />
                  <span>
                    No active academic session selected. Activate a session in{" "}
                    <Link
                      href="/admin-portal/sessions"
                      className="font-medium text-primary underline"
                    >
                      Sessions
                    </Link>{" "}
                    to track pending results.
                  </span>
                </div>
              ) : filteredPending.length === 0 ? (
                <div className="rounded-xl border border-dashed border-success/40 bg-success/5 py-10 text-center text-sm font-medium text-success">
                  {pendingStudents.length === 0
                    ? `All enrolled students have compiled results for ${activeSession.year} (${formatTerm(activeSession.term)})!`
                    : "No pending students match your current filter."}
                </div>
              ) : (
                <>
                  {/* Mobile Cards */}
                  <div className="space-y-2.5 md:hidden">
                    {pendingPage.rows.map((stu) => (
                      <div
                        key={stu.studentId}
                        className="flex items-center justify-between gap-3 rounded-xl border border-border bg-muted/20 p-3.5"
                      >
                        <div className="min-w-0">
                          <p className="truncate font-semibold text-foreground">
                            {stu.name}
                          </p>
                          <p className="font-mono text-xs text-muted-foreground">
                            {stu.studentId} · {stu.class}
                          </p>
                        </div>
                        <Button asChild size="sm" variant="outline" className="shrink-0">
                          <Link
                            href={`/admin-portal/results/upload?studentId=${encodeURIComponent(stu.studentId)}`}
                          >
                            Upload
                          </Link>
                        </Button>
                      </div>
                    ))}
                  </div>

                  {/* Desktop Table */}
                  <div className="hidden md:block">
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
                  </div>
                </>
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
