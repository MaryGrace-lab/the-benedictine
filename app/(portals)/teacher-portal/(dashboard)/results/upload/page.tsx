import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedTeacher } from "@/lib/teacher-auth";
import { SingleResultEditor } from "@/components/portals/SingleResultEditor";

export const dynamic = "force-dynamic";

export default async function TeacherUploadResultsPage({
  searchParams,
}: {
  searchParams: Promise<{ studentId?: string; sessionId?: string }>;
}) {
  const teacher = await getAuthenticatedTeacher();
  if (!teacher) redirect("/teacher-portal/login");

  const params = await searchParams;
  const [students, sessions] = await Promise.all([
    teacher.assignedClasses.length > 0
      ? prisma.student.findMany({
          where: { class: { in: teacher.assignedClasses } },
          orderBy: [{ class: "asc" }, { lastName: "asc" }, { firstName: "asc" }],
          select: {
            studentId: true,
            firstName: true,
            lastName: true,
            class: true,
            studentType: true,
          },
        })
      : Promise.resolve([]),
    prisma.academicSession.findMany({
      where: { isActive: true },
      orderBy: [{ createdAt: "desc" }],
      select: { id: true, year: true, term: true, isActive: true },
    }),
  ]);

  return (
    <SingleResultEditor
      role="TEACHER"
      mode="upload"
      students={students}
      sessions={sessions}
      initialStudentId={params.studentId}
      initialSessionId={params.sessionId}
    />
  );
}
