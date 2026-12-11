import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/teacher-auth";
import ManageSubjectsClient from "./ManageSubjectsClient";

export const dynamic = "force-dynamic";

export default async function ManageSubjectsPage() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    redirect("/admin-portal/login");
  }

  const subjects = await prisma.subject.findMany({
    orderBy: [{ isActive: "desc" }, { level: "asc" }, { stream: "asc" }, { name: "asc" }],
    select: {
      id: true,
      name: true,
      level: true,
      stream: true,
      isActive: true,
      _count: {
        select: {
          results: true,
          teacherAssignments: true,
        },
      },
    },
  });

  return <ManageSubjectsClient initialSubjects={subjects} />;
}
