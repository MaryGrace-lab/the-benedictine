import { redirect, notFound } from "next/navigation";
import { prisma } from "@/lib/prisma";
import {
  getAuthenticatedTeacher,
  teacherCanAccessClass,
} from "@/lib/teacher-auth";
import { StaffStudentProfileClient } from "@/components/portals/StaffStudentProfileClient";

export const dynamic = "force-dynamic";

export default async function TeacherStudentProfilePage({
  params,
}: {
  params: Promise<{ studentId: string[] }>;
}) {
  const teacher = await getAuthenticatedTeacher();
  if (!teacher) redirect("/teacher-portal/login");

  const { studentId: segments } = await params;
  const studentId = decodeURIComponent(segments.join("/"));

  const student = await prisma.student.findUnique({
    where: { studentId },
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
    },
  });

  if (!student) {
    notFound();
  }

  // Enforce strict DB-verified teacher class scoping
  if (!teacherCanAccessClass(teacher, student.class)) {
    redirect("/teacher-portal/students");
  }

  const summaries = await prisma.resultSummary.findMany({
    where: { studentId: student.id },
    orderBy: { updatedAt: "desc" },
    include: {
      session: { select: { id: true, year: true, term: true, isActive: true } },
      uploadedBy: { select: { name: true } },
    },
  });

  const sessionIds = summaries.map((s) => s.sessionId);
  const counts =
    sessionIds.length > 0
      ? await prisma.result.groupBy({
          by: ["sessionId"],
          where: { studentId: student.id, sessionId: { in: sessionIds } },
          _count: { id: true },
        })
      : [];
  const countsMap = new Map(counts.map((c) => [c.sessionId, c._count.id]));

  return (
    <StaffStudentProfileClient
      role="TEACHER"
      student={student}
      history={summaries.map((s) => ({
        sessionId: s.sessionId,
        session: s.session,
        totalCumulative: s.totalCumulative,
        totalScore: s.totalScore,
        percentageAvg: s.percentageAvg,
        remark: s.remark,
        subjectsCount: countsMap.get(s.sessionId) || 0,
        uploadedBy: s.uploadedBy?.name ?? null,
        updatedAt: s.updatedAt.toISOString(),
      }))}
    />
  );
}
