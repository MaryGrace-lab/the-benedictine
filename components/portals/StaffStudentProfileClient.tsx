"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ArrowLeft,
  Award,
  BookOpen,
  FilePenLine,
  FileText,
  Loader2,
  Phone,
  TrendingUp,
  User,
} from "lucide-react";
import { toast } from "sonner";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  ReportCardView,
  type ReportCardData,
} from "@/components/portals/ReportCardView";
import { formatTerm, formatStream, formatScore } from "@/lib/constants";
import { calculateGrade } from "@/lib/grading";

export interface ProfileHistoryItem {
  sessionId: string;
  session: { id: string; year: string; term: string; isActive: boolean };
  totalCumulative: number | null;
  totalScore: number | null;
  percentageAvg: number | null;
  remark: string | null;
  subjectsCount: number;
  uploadedBy: string | null;
  updatedAt: string;
}

interface Props {
  role: "ADMIN" | "TEACHER";
  student: {
    id: string;
    studentId: string;
    schoolId?: string | null;
    firstName: string;
    lastName: string;
    gender?: string | null;
    class: string;
    studentType: string | null;
    guardianName: string | null;
    guardianPhone: string | null;
  };
  history: ProfileHistoryItem[];
}

function gradeBadgeVariant(
  grade: string | null
): "success" | "default" | "warning" | "destructive" | "secondary" {
  if (grade === "A") return "success";
  if (grade === "B") return "default";
  if (grade === "C") return "warning";
  if (grade === "F") return "destructive";
  return "secondary";
}

export function StaffStudentProfileClient({ role, student, history }: Props) {
  const portalPrefix = role === "ADMIN" ? "/admin-portal" : "/teacher-portal";
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [loadingReport, setLoadingReport] = useState(false);
  const [reportData, setReportData] = useState<ReportCardData | null>(null);

  const validAverages = history
    .map((h) => h.percentageAvg)
    .filter((v): v is number => v !== null && v !== undefined);

  const bestAvg =
    validAverages.length > 0 ? Math.max(...validAverages) : null;
  const latestAvg = history.length > 0 ? history[0].percentageAvg : null;

  const openReportCard = async (sessionId: string) => {
    setReportModalOpen(true);
    setLoadingReport(true);
    setReportData(null);
    try {
      const params = new URLSearchParams({
        studentId: student.studentId,
        sessionId,
      });
      const res = await fetch(`/api/results/view?${params.toString()}`, {
        cache: "no-store",
      });
      const data = await res.json();
      if (!res.ok) {
        toast.error(data.error || "Could not load report card");
        setReportModalOpen(false);
        return;
      }
      setReportData(data);
    } catch {
      toast.error("Network error loading report card");
      setReportModalOpen(false);
    } finally {
      setLoadingReport(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Button asChild variant="outline" size="sm" className="gap-1.5">
          <Link href={`${portalPrefix}/students`}>
            <ArrowLeft className="h-4 w-4" />
            Back to Students
          </Link>
        </Button>
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm" className="gap-1.5">
            <Link
              href={`${portalPrefix}/results/upload?studentId=${encodeURIComponent(student.studentId)}`}
            >
              <FilePenLine className="h-4 w-4" />
              Upload / Edit Results
            </Link>
          </Button>
        </div>
      </div>

      {/* Student Identity Header */}
      <Card>
        <CardContent className="pt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-4">
            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-primary/15 text-primary text-lg font-bold">
              {student.firstName[0]}
              {student.lastName[0]}
            </div>
            <div className="space-y-1">
              <h1 className="text-xl sm:text-2xl font-bold text-foreground">
                {student.firstName} {student.lastName}
              </h1>
              <div className="flex flex-wrap items-center gap-2 text-xs">
                <Badge variant="secondary">{student.class}</Badge>
                {student.studentType && (
                  <Badge variant="outline">
                    {formatStream(student.studentType)}
                  </Badge>
                )}
                <span className="font-mono text-muted-foreground">
                  Card ID: {student.studentId}
                </span>
                {student.schoolId && (
                  <span className="font-mono text-muted-foreground">
                    · School ID: {student.schoolId}
                  </span>
                )}
              </div>
            </div>
          </div>

          {(student.guardianName || student.guardianPhone) && (
            <div className="rounded-xl border border-border bg-muted/40 px-4 py-3 text-xs space-y-1">
              <p className="font-semibold text-foreground flex items-center gap-1.5">
                <User className="h-3.5 w-3.5 text-primary" />
                {student.guardianName || "Guardian"}
              </p>
              {student.guardianPhone && (
                <p className="text-muted-foreground flex items-center gap-1.5">
                  <Phone className="h-3.5 w-3.5 text-primary" />
                  {student.guardianPhone}
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Summary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <Card className="py-5">
          <CardContent className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase text-muted-foreground">
                Terms Recorded
              </p>
              <p className="text-2xl font-bold text-foreground mt-1 tabular-nums">
                {history.length}
              </p>
            </div>
            <BookOpen className="h-5 w-5 text-primary" />
          </CardContent>
        </Card>

        <Card className="py-5">
          <CardContent className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase text-muted-foreground">
                Latest Average
              </p>
              <p className="text-2xl font-bold text-foreground mt-1 tabular-nums">
                {formatScore(latestAvg, "%")}
              </p>
            </div>
            <TrendingUp className="h-5 w-5 text-primary" />
          </CardContent>
        </Card>

        <Card className="py-5">
          <CardContent className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase text-muted-foreground">
                Best Performance
              </p>
              <p className="text-2xl font-bold text-foreground mt-1 tabular-nums">
                {formatScore(bestAvg, "%")}
              </p>
            </div>
            <Award className="h-5 w-5 text-brand-gold" />
          </CardContent>
        </Card>
      </div>

      {/* Academic History */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base sm:text-lg">
            Academic Result History
          </CardTitle>
          <CardDescription>
            View, print, download, or edit compiled term report cards for this
            student.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          {history.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
              No results recorded for this student yet.
            </div>
          ) : (
            history.map((item) => {
              const grade =
                item.percentageAvg !== null && item.percentageAvg !== undefined
                  ? calculateGrade(item.percentageAvg)
                  : null;
              return (
                <div
                  key={item.sessionId}
                  className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 rounded-xl border border-border bg-card p-4"
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-semibold text-foreground">
                        {item.session.year} · {formatTerm(item.session.term)}
                      </p>
                      {item.session.isActive && (
                        <Badge variant="success">Active</Badge>
                      )}
                      <Badge variant={gradeBadgeVariant(grade)}>
                        {formatScore(item.percentageAvg, "%")}
                        {grade ? ` (${grade})` : ""}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground">
                      {item.subjectsCount} subject
                      {item.subjectsCount === 1 ? "" : "s"} · Score:{" "}
                      {formatScore(item.totalScore)} /{" "}
                      {formatScore(item.totalCumulative)}
                      {item.uploadedBy ? ` · Updated by ${item.uploadedBy}` : ""}
                    </p>
                    {item.remark && (
                      <p className="text-xs text-foreground/80 italic">
                        {item.remark}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="default"
                      onClick={() => openReportCard(item.sessionId)}
                      className="gap-1.5"
                    >
                      <FileText className="h-3.5 w-3.5" />
                      View Report Card
                    </Button>
                    <Button asChild size="sm" variant="outline" className="gap-1.5">
                      <Link
                        href={`${portalPrefix}/results/edit?studentId=${encodeURIComponent(student.studentId)}&sessionId=${encodeURIComponent(item.sessionId)}`}
                      >
                        <FilePenLine className="h-3.5 w-3.5" />
                        Edit
                      </Link>
                    </Button>
                  </div>
                </div>
              );
            })
          )}
        </CardContent>
      </Card>

      {/* Report Card Modal */}
      <Dialog open={reportModalOpen} onOpenChange={setReportModalOpen}>
        <DialogContent className="max-w-4xl">
          <DialogHeader>
            <DialogTitle>Official Student Report Card</DialogTitle>
          </DialogHeader>
          {loadingReport ? (
            <div className="py-16 flex items-center justify-center gap-2 text-sm text-muted-foreground">
              <Loader2 className="h-5 w-5 animate-spin text-primary" />
              Loading report card...
            </div>
          ) : reportData ? (
            <ReportCardView data={reportData} />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
