import { redirect } from "next/navigation";
import Link from "next/link";
import { FileText, ArrowLeft } from "lucide-react";
import { hasResultsUnlock } from "@/lib/jwt";
import { getAuthenticatedStudent } from "@/lib/teacher-auth";
import { prisma } from "@/lib/prisma";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { ReportCardView } from "@/components/portals/ReportCardView";
import { compareSessionsDesc } from "@/lib/constants";
import SessionSelector from "./SessionSelector";

export const dynamic = "force-dynamic";

export default async function StudentResultsPage({
  searchParams,
}: {
  searchParams: Promise<{ session?: string }>;
}) {
  const [studentProfile, params] = await Promise.all([
    getAuthenticatedStudent(),
    searchParams,
  ]);

  if (!studentProfile) {
    redirect("/student-portal/login");
  }

  // PIN gate protection — preserve ?session= across unlock redirect
  const unlocked = await hasResultsUnlock(studentProfile.studentId);
  if (!unlocked) {
    const unlockUrl = params.session
      ? `/student-portal/results/unlock?session=${encodeURIComponent(params.session)}`
      : "/student-portal/results/unlock";
    redirect(unlockUrl);
  }

  const rawSessions = await prisma.academicSession.findMany({
    where: {
      resultSummaries: {
        some: { studentId: studentProfile.id },
      },
    },
    select: { id: true, year: true, term: true, isActive: true, createdAt: true },
  });

  const availableSessions = [...rawSessions].sort((a, b) => {
    if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
    return compareSessionsDesc(a, b);
  });

  if (!availableSessions.length) {
    return (
      <div className="space-y-4">
        <Card className="max-w-lg mx-auto my-8">
          <CardContent className="py-12 text-center space-y-4">
            <FileText className="h-12 w-12 mx-auto text-muted-foreground/50" />
            <div className="space-y-1">
              <h2 className="text-lg font-bold text-foreground">
                No Results Available Yet
              </h2>
              <p className="text-sm text-muted-foreground">
                Your term results have not been published yet. Please check back
                after your teachers compile your grades.
              </p>
            </div>
            <Button asChild variant="outline" className="gap-1.5">
              <Link href="/student-portal/dashboard">
                <ArrowLeft className="h-4 w-4" />
                Back to Dashboard
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const selectedSessionId = params.session || availableSessions[0].id;
  const activeSession =
    availableSessions.find((s) => s.id === selectedSessionId) ||
    availableSessions[0];

  const [results, socialBehaviour, attendance, resultSummary] =
    await Promise.all([
      prisma.result.findMany({
        where: { studentId: studentProfile.id, sessionId: activeSession.id },
        include: { subject: { select: { id: true, name: true } } },
        orderBy: { subject: { name: "asc" } },
      }),
      prisma.socialBehaviour.findUnique({
        where: {
          studentId_sessionId: {
            studentId: studentProfile.id,
            sessionId: activeSession.id,
          },
        },
      }),
      prisma.attendance.findUnique({
        where: {
          studentId_sessionId: {
            studentId: studentProfile.id,
            sessionId: activeSession.id,
          },
        },
      }),
      prisma.resultSummary.findUnique({
        where: {
          studentId_sessionId: {
            studentId: studentProfile.id,
            sessionId: activeSession.id,
          },
        },
      }),
    ]);

  return (
    <div className="space-y-5">
      <div className="no-print flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <SessionSelector
          sessions={availableSessions}
          currentSessionId={activeSession.id}
        />
        <Button asChild variant="ghost" size="sm" className="w-fit gap-1.5">
          <Link href="/student-portal/dashboard">
            <ArrowLeft className="h-4 w-4" />
            Dashboard
          </Link>
        </Button>
      </div>

      <ReportCardView
        data={{
          student: {
            name: `${studentProfile.firstName} ${studentProfile.lastName}`,
            studentId: studentProfile.studentId,
            class: resultSummary?.studentClass ?? studentProfile.class,
            studentType: resultSummary?.studentType ?? studentProfile.studentType,
            guardianName: studentProfile.guardianName,
          },
          session: {
            year: activeSession.year,
            term: activeSession.term,
          },
          results: results.map((r) => ({
            id: r.id,
            subject: r.subject,
            firstTest: r.firstTest,
            secondTest: r.secondTest,
            exam: r.exam,
            total: r.total,
            grade: r.grade,
          })),
          socialBehaviour: socialBehaviour
            ? (socialBehaviour as unknown as Record<string, unknown>)
            : null,
          attendance,
          summary: resultSummary,
        }}
      />
    </div>
  );
}
