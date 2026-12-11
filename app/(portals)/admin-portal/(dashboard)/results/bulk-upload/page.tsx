import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/teacher-auth";
import { SCHOOL_CLASSES, GRADUATED_CLASS } from "@/lib/constants";
import { BulkResultUploader } from "@/components/portals/BulkResultUploader";

export const dynamic = "force-dynamic";

export default async function AdminBulkUploadPage() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) redirect("/admin-portal/login");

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
    <BulkResultUploader
      role="ADMIN"
      students={students}
      sessions={sessions}
      availableClasses={[...SCHOOL_CLASSES]}
    />
  );
}
