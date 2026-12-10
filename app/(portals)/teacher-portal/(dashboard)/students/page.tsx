import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedTeacher } from "@/lib/teacher-auth";
import TeacherStudentsClient from "./TeacherStudentsClient";

export const dynamic = "force-dynamic";

export default async function TeacherStudentsPage() {
  const teacher = await getAuthenticatedTeacher();
  if (!teacher) redirect("/teacher-portal/login");

  const activeSession = await prisma.academicSession.findFirst({
    where: { isActive: true },
    select: { id: true, year: true, term: true },
  });

  const students =
    teacher.assignedClasses.length > 0
      ? await prisma.student.findMany({
          where: { class: { in: teacher.assignedClasses } },
          orderBy: [{ class: "asc" }, { lastName: "asc" }, { firstName: "asc" }],
          select: {
            id: true,
            studentId: true,
            firstName: true,
            lastName: true,
            class: true,
            studentType: true,
            ...(activeSession
              ? {
                  resultSummaries: {
                    where: { sessionId: activeSession.id },
                    select: { percentageAvg: true },
                    take: 1,
                  },
                }
              : {}),
          },
        })
      : [];

  const formatted = students.map((s) => {
    const summaries =
      "resultSummaries" in s && Array.isArray(s.resultSummaries)
        ? (s.resultSummaries as { percentageAvg: number | null }[])
        : [];
    return {
      id: s.id,
      studentId: s.studentId,
      firstName: s.firstName,
      lastName: s.lastName,
      class: s.class,
      studentType: s.studentType,
      hasActiveResult: summaries.length > 0,
      activeAverage: summaries[0]?.percentageAvg ?? null,
    };
  });

  return (
    <TeacherStudentsClient
      students={formatted}
      assignedClasses={teacher.assignedClasses}
      activeSession={activeSession}
    />
  );
}
