import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  getAuthenticatedTeacher,
  isSubjectValidForStudent,
} from "@/lib/teacher-auth";
import TeacherStudentsClient from "./TeacherStudentsClient";

export const dynamic = "force-dynamic";

export default async function TeacherStudentsPage() {
  const teacher = await getAuthenticatedTeacher();
  if (!teacher) redirect("/teacher-portal/login");

  const activeSession = await prisma.academicSession.findFirst({
    where: { isActive: true },
    select: { id: true, year: true, term: true },
  });

  const rawStudents =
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
                    select: { percentageAvg: true, totalCumulative: true },
                    take: 1,
                  },
                }
              : {}),
          },
        })
      : [];

  // Filter non-homeroom SSS 2/3 students to those eligible for at least one of this teacher's subjects
  const students = rawStudents.filter((s) => {
    if (teacher.homeroomClass === s.class) return true;
    if (!teacher.hasExplicitSubjectAssignments) return true;
    const classAssigns = teacher.assignments.filter((a) => a.className === s.class);
    return classAssigns.some((a) =>
      isSubjectValidForStudent(
        { level: a.subjectLevel, stream: a.subjectStream },
        s.class,
        s.studentType
      )
    );
  });

  const assignedSubjectIds = Array.from(
    new Set(teacher.assignments.map((a) => a.subjectId))
  );

  const teacherScopedResults =
    activeSession &&
    teacher.hasExplicitSubjectAssignments &&
    assignedSubjectIds.length > 0 &&
    students.length > 0
      ? await prisma.result.findMany({
          where: {
            sessionId: activeSession.id,
            studentId: { in: students.map((s) => s.id) },
            subjectId: { in: assignedSubjectIds },
          },
          select: { studentId: true, subjectId: true },
        })
      : [];

  const recordedByStudent = new Map<string, Set<string>>();
  for (const r of teacherScopedResults) {
    const set = recordedByStudent.get(r.studentId) ?? new Set<string>();
    set.add(r.subjectId);
    recordedByStudent.set(r.studentId, set);
  }

  const formatted = students.map((s) => {
    const summaries =
      "resultSummaries" in s && Array.isArray(s.resultSummaries)
        ? (s.resultSummaries as {
            percentageAvg: number | null;
            totalCumulative: number | null;
          }[])
        : [];
    const summary = summaries[0];
    const hasCompletedAvg =
      summary && (summary.totalCumulative ?? 0) > 0 && summary.percentageAvg !== null;

    let hasActiveResult = summaries.length > 0;
    if (teacher.hasExplicitSubjectAssignments) {
      const classAssigns = teacher.assignments.filter(
        (a) => a.className === s.class
      );
      if (classAssigns.length > 0) {
        const recorded = recordedByStudent.get(s.id);
        hasActiveResult = Boolean(
          recorded && classAssigns.some((a) => recorded.has(a.subjectId))
        );
      }
    }

    return {
      id: s.id,
      studentId: s.studentId,
      firstName: s.firstName,
      lastName: s.lastName,
      class: s.class,
      studentType: s.studentType,
      hasActiveResult,
      activeAverage: hasCompletedAvg ? summary.percentageAvg : null,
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
