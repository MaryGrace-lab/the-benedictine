import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/teacher-auth";
import ManageSessionsClient from "./ManageSessionsClient";

export const dynamic = "force-dynamic";

export default async function ManageSessionsPage() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    redirect("/admin-portal/login");
  }

  const sessions = await prisma.academicSession.findMany({
    orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
    include: {
      _count: {
        select: { results: true, resultSummaries: true },
      },
    },
  });

  return (
    <ManageSessionsClient
      initialSessions={sessions.map((s) => ({
        ...s,
        createdAt: s.createdAt.toISOString(),
      }))}
    />
  );
}
