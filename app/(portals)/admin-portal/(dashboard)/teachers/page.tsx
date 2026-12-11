import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/teacher-auth";
import { preferCatalogueSubjects } from "@/lib/subjects";
import ManageTeachersClient from "./ManageTeachersClient";

export const dynamic = "force-dynamic";

export default async function ManageTeachersPage() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    redirect("/admin-portal/login");
  }

  const [teachers, subjects] = await Promise.all([
    prisma.user.findMany({
      where: { role: "TEACHER" },
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        name: true,
        email: true,
        assignedClass: true,
        createdAt: true,
        assignments: {
          include: {
            subject: {
              select: { id: true, name: true, level: true, stream: true },
            },
          },
          orderBy: [{ className: "asc" }, { subject: { name: "asc" } }],
        },
      },
    }),
    prisma.subject.findMany({
      orderBy: [{ level: "asc" }, { name: "asc" }],
      select: { id: true, name: true, level: true, stream: true },
    }),
  ]);

  return (
    <ManageTeachersClient
      initialTeachers={teachers.map((t) => ({
        ...t,
        createdAt: t.createdAt.toISOString(),
      }))}
      allSubjects={preferCatalogueSubjects(subjects)}
    />
  );
}
