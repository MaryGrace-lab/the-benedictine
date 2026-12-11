import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasResultsUnlock } from "@/lib/jwt";
import { getAuthenticatedStudent } from "@/lib/teacher-auth";
import { formatTerm, compareSessionsDesc } from "@/lib/constants";
import StudentDashboardClient from "./StudentDashboardClient";

export const dynamic = "force-dynamic";

export default async function StudentDashboardPage() {
  const student = await getAuthenticatedStudent();
  if (!student) {
    redirect("/student-portal/login");
  }

  const [activeSession, rawSummaries, isResultsUnlocked] = await Promise.all([
    prisma.academicSession.findFirst({
      where: { isActive: true },
      select: { id: true, year: true, term: true },
    }),
    prisma.resultSummary.findMany({
      where: { studentId: student.id },
      include: {
        session: {
          select: { id: true, year: true, term: true, isActive: true, createdAt: true },
        },
      },
    }),
    hasResultsUnlock(student.studentId),
  ]);

  // Sort chronologically by academic year & term (newest first), never by updatedAt
  const resultSummaries = [...rawSummaries].sort((a, b) =>
    compareSessionsDesc(a.session, b.session)
  );

  const activeTermResult = activeSession
    ? resultSummaries.find((r) => r.sessionId === activeSession.id) ?? null
    : null;
  const featuredSummary = activeTermResult ?? resultSummaries[0] ?? null;

  const validAverages = resultSummaries
    .filter((r) => (r.totalCumulative ?? 0) > 0 && r.percentageAvg !== null)
    .map((r) => r.percentageAvg as number);
  const bestAverage =
    isResultsUnlocked && validAverages.length > 0
      ? Math.max(...validAverages)
      : null;

  const notifications = resultSummaries.slice(0, 5).map((r) => {
    const isUpdate =
      r.updatedAt.getTime() - r.createdAt.getTime() > 5 * 60 * 1000;
    const hasCompletedScores = (r.totalCumulative ?? 0) > 0;
    return {
      id: r.id,
      sessionId: r.session.id,
      type: isUpdate ? ("updated" as const) : ("new" as const),
      sessionLabel: `${r.session.year} · ${formatTerm(r.session.term)}`,
      average: isResultsUnlocked && hasCompletedScores ? r.percentageAvg : null,
      timestamp: r.updatedAt.toISOString(),
    };
  });

  const featuredHasScores =
    featuredSummary !== null && (featuredSummary.totalCumulative ?? 0) > 0;

  return (
    <StudentDashboardClient
      student={{
        firstName: student.firstName,
        lastName: student.lastName,
        class: student.class,
        studentId: student.studentId,
        studentType: student.studentType,
      }}
      activeSession={activeSession}
      isResultsUnlocked={isResultsUnlocked}
      featuredResult={
        featuredSummary
          ? {
              sessionId: featuredSummary.session.id,
              sessionLabel: `${featuredSummary.session.year} · ${formatTerm(featuredSummary.session.term)}`,
              isActiveTerm: Boolean(
                activeSession && featuredSummary.sessionId === activeSession.id
              ),
              percentageAvg:
                isResultsUnlocked && featuredHasScores
                  ? featuredSummary.percentageAvg
                  : null,
              remark: isResultsUnlocked ? featuredSummary.remark : null,
              totalScore:
                isResultsUnlocked && featuredHasScores
                  ? featuredSummary.totalScore
                  : null,
              totalCumulative:
                isResultsUnlocked && featuredHasScores
                  ? featuredSummary.totalCumulative
                  : null,
            }
          : null
      }
      totalSessions={resultSummaries.length}
      bestAverage={bestAverage}
      notifications={notifications}
    />
  );
}
