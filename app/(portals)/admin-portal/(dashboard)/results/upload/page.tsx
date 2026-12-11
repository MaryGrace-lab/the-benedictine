import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/teacher-auth";
import { GRADUATED_CLASS } from "@/lib/constants";
import { SingleResultEditor } from "@/components/portals/SingleResultEditor";

export const dynamic = "force-dynamic";

export default async function AdminUploadResultsPage({
  searchParams,
}: {
  searchParams: Promise<{ studentId?: string; sessionId?: string }>;
}) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) redirect("/admin-portal/login");

  const params = await searchParams;
  const [students, sessions] = await Promise.all([
    prisma.student.findMany({
      where: { class: { not: GRADUATED_CLASS } },
      orderBy: [{ class: "asc" }, { lastName: "asc" }, { firstName: "asc" }],
      select: {
        studentId: true,
        firstName: true,
        lastName: true,
        class: true,
        studentType: true,
      },
    }),
    prisma.academicSession.findMany({
      orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
      select: { id: true, year: true, term: true, isActive: true },
    }),
  ]);

  return (
    <SingleResultEditor
      role="ADMIN"
      mode="upload"
      students={students}
      sessions={sessions}
      initialStudentId={params.studentId}
      initialSessionId={params.sessionId}
    />
  );
}
