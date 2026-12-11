import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/teacher-auth";
import { SCHOOL_CLASSES, GRADUATED_CLASS } from "@/lib/constants";
import DashboardClient from "./DashboardClient";

export const dynamic = "force-dynamic";

export default async function AdminDashboardPage() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    redirect("/admin-portal/login");
  }

  const [
    totalStudents,
    totalTeachers,
    activeSession,
    classCounts,
    recentSummaries,
  ] = await Promise.all([
    prisma.student.count({ where: { class: { not: GRADUATED_CLASS } } }),
    prisma.user.count({ where: { role: "TEACHER" } }),
    prisma.academicSession.findFirst({
      where: { isActive: true },
      select: { id: true, year: true, term: true },
    }),
    prisma.student.groupBy({
      by: ["class"],
      where: { class: { not: GRADUATED_CLASS } },
      _count: { id: true },
    }),
    prisma.resultSummary.findMany({
      orderBy: { updatedAt: "desc" },
      take: 250,
      include: {
        student: {
          select: {
            id: true,
            studentId: true,
            firstName: true,
            lastName: true,
            class: true,
          },
        },
        session: {
          select: { id: true, year: true, term: true, isActive: true },
        },
        uploadedBy: {
          select: { name: true, role: true },
        },
      },
    }),
  ]);

  // Active session result completion tracking (parallelized in 1 stage)
  let activeSessionUploadedCount = 0;
  let uploadedByClassMap: Record<string, number> = {};
  let pendingStudents: {
    studentId: string;
    name: string;
    class: string;
  }[] = [];

  if (activeSession) {
    const [activeSummaries, pending] = await Promise.all([
      prisma.resultSummary.findMany({
        where: {
          sessionId: activeSession.id,
          student: { class: { not: GRADUATED_CLASS } },
        },
        select: {
          studentId: true,
          student: { select: { class: true } },
        },
      }),
      prisma.student.findMany({
        where: {
          class: { not: GRADUATED_CLASS },
          resultSummaries: {
            none: { sessionId: activeSession.id },
          },
        },
        orderBy: [{ class: "asc" }, { lastName: "asc" }],
        select: { studentId: true, firstName: true, lastName: true, class: true },
      }),
    ]);

    activeSessionUploadedCount = activeSummaries.length;
    uploadedByClassMap = {};

    for (const s of activeSummaries) {
      const cls = s.student.class;
      uploadedByClassMap[cls] = (uploadedByClassMap[cls] || 0) + 1;
    }

    pendingStudents = pending.map((p) => ({
      studentId: p.studentId,
      name: `${p.firstName} ${p.lastName}`,
      class: p.class,
    }));
  }

  const classCountMap = new Map(classCounts.map((c) => [c.class, c._count.id]));
  const classBreakdown = SCHOOL_CLASSES.map((cls) => {
    const total = classCountMap.get(cls) || 0;
    const uploaded = uploadedByClassMap[cls] || 0;
    return {
      className: cls,
      totalStudents: total,
      uploadedStudents: uploaded,
      completionPct: total > 0 ? Math.round((uploaded / total) * 100) : 0,
    };
  });

  const formattedRecent = recentSummaries.map((r) => ({
    id: r.id,
    studentId: r.student.studentId,
    studentName: `${r.student.firstName} ${r.student.lastName}`,
    studentClass: r.student.class,
    sessionId: r.session.id,
    sessionYear: r.session.year,
    sessionTerm: r.session.term,
    percentageAvg:
      (r.totalCumulative ?? 0) > 0 && r.percentageAvg !== null
        ? r.percentageAvg
        : null,
    uploadedByName: r.uploadedBy?.name ?? "Staff",
    uploadedByRole: r.uploadedBy?.role ?? null,
    updatedAt: r.updatedAt.toISOString(),
  }));

  return (
    <DashboardClient
      adminName={admin.name}
      stats={{
        totalStudents,
        totalTeachers,
        activeSessionUploadedCount,
        completionPct:
          totalStudents > 0
            ? Math.round((activeSessionUploadedCount / totalStudents) * 100)
            : 0,
      }}
      activeSession={activeSession}
      classBreakdown={classBreakdown}
      recentResults={formattedRecent}
      pendingStudents={pendingStudents}
    />
  );
}
