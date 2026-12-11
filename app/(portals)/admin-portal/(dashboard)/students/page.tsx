import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/teacher-auth";
import ViewStudentsClient from "./ViewStudentsClient";

export const dynamic = "force-dynamic";

export default async function AdminStudentsPage({
  searchParams,
}: {
  searchParams: Promise<{ class?: string }>;
}) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    redirect("/admin-portal/login");
  }

  const params = await searchParams;
  const initialClassFilter = params.class || "";

  const activeSession = await prisma.academicSession.findFirst({
    where: { isActive: true },
    select: { id: true, year: true, term: true },
  });

  const students = await prisma.student.findMany({
    orderBy: [{ class: "asc" }, { lastName: "asc" }, { firstName: "asc" }],
    select: {
      id: true,
      studentId: true,
      schoolId: true,
      firstName: true,
      lastName: true,
      gender: true,
      class: true,
      studentType: true,
      guardianName: true,
      guardianPhone: true,
      createdAt: true,
      ...(activeSession
        ? {
            resultSummaries: {
              where: { sessionId: activeSession.id },
              select: { percentageAvg: true, totalCumulative: true },
              take: 1,
            },
          }
        : {}),
    },
  });

  const formatted = students.map((s) => {
    const summaries =
      "resultSummaries" in s && Array.isArray(s.resultSummaries)
        ? (s.resultSummaries as {
            percentageAvg: number | null;
            totalCumulative: number | null;
          }[])
        : [];
    const activeSum = summaries[0];
    const hasCompletedAvg =
      activeSum &&
      (activeSum.totalCumulative ?? 0) > 0 &&
      activeSum.percentageAvg !== null;
    return {
      id: s.id,
      studentId: s.studentId,
      schoolId: s.schoolId,
      firstName: s.firstName,
      lastName: s.lastName,
      gender: s.gender,
      class: s.class,
      studentType: s.studentType,
      guardianName: s.guardianName,
      guardianPhone: s.guardianPhone,
      createdAt: s.createdAt.toISOString(),
      hasActiveResult: summaries.length > 0,
      activeAverage: hasCompletedAvg ? activeSum.percentageAvg : null,
    };
  });

  return (
    <ViewStudentsClient
      initialStudents={formatted}
      initialClassFilter={initialClassFilter}
      activeSession={activeSession}
    />
  );
}
