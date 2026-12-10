import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getStudentFromSession } from "@/lib/jwt";
import { formatTerm } from "@/lib/constants";
import StudentDashboardClient from "./StudentDashboardClient";

export const dynamic = "force-dynamic";

export default async function StudentDashboardPage() {
  const sessionStudentId = await getStudentFromSession();
  if (!sessionStudentId) {
    redirect("/student-portal/login");
  }

  const [student, activeSession] = await Promise.all([
    prisma.student.findUnique({
      where: { studentId: sessionStudentId },
      select: {
        id: true,
        firstName: true,
        lastName: true,
        class: true,
        studentId: true,
        schoolId: true,
        studentType: true,
      },
    }),
    prisma.academicSession.findFirst({
      where: { isActive: true },
      select: { id: true, year: true, term: true },
    }),
  ]);

  if (!student) {
    redirect("/student-portal/login");
  }

  const resultSummaries = await prisma.resultSummary.findMany({
    where: { studentId: student.id },
    orderBy: { updatedAt: "desc" },
    include: {
      session: { select: { id: true, year: true, term: true, isActive: true } },
    },
  });

  // Prefer active session's result, otherwise fall back gracefully to the most recent compiled term
  const activeTermResult = activeSession
    ? resultSummaries.find((r) => r.sessionId === activeSession.id) ?? null
    : null;
  const featuredSummary = activeTermResult ?? resultSummaries[0] ?? null;

  const validAverages = resultSummaries
    .map((r) => r.percentageAvg)
    .filter((v): v is number => v !== null && v !== undefined);
  const bestAverage =
    validAverages.length > 0 ? Math.max(...validAverages) : null;

  const notifications = resultSummaries.slice(0, 5).map((r) => {
    const isUpdate =
      r.updatedAt.getTime() - r.createdAt.getTime() > 5 * 60 * 1000;
    return {
      id: r.id,
      sessionId: r.session.id,
      type: isUpdate ? ("updated" as const) : ("new" as const),
      sessionLabel: `${r.session.year} · ${formatTerm(r.session.term)}`,
      average: r.percentageAvg,
      timestamp: r.updatedAt.toISOString(),
    };
  });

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
      featuredResult={
        featuredSummary
          ? {
              sessionId: featuredSummary.session.id,
              sessionLabel: `${featuredSummary.session.year} · ${formatTerm(featuredSummary.session.term)}`,
              isActiveTerm: Boolean(
                activeSession && featuredSummary.sessionId === activeSession.id
              ),
              percentageAvg: featuredSummary.percentageAvg,
              remark: featuredSummary.remark,
              totalScore: featuredSummary.totalScore,
              totalCumulative: featuredSummary.totalCumulative,
            }
          : null
      }
      totalSessions={resultSummaries.length}
      bestAverage={bestAverage}
      notifications={notifications}
    />
  );
}
