import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/teacher-auth";
import { AdmissionClient } from "./_components/AdmissionClient";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Admission Management",
  description: "Review and manage student admission applications.",
};

const PAGE_LIMIT = 20;

export default async function AdmissionPage() {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    redirect("/admin-portal/login");
  }

  const [applications, total, statusGroups] = await Promise.all([
    prisma.admissionApplication.findMany({
      take: PAGE_LIMIT,
      orderBy: { createdAt: "desc" },
      select: {
        id: true,
        registrationNumber: true,
        surname: true,
        firstName: true,
        gender: true,
        applyingClass: true,
        status: true,
        email: true,
        phoneNumber: true,
        submittedAt: true,
      },
    }),
    prisma.admissionApplication.count(),
    prisma.admissionApplication.groupBy({
      by: ["status"],
      _count: { id: true },
    }),
  ]);

  let allTotal = 0;
  let admitted = 0;
  let pending = 0;
  let rejected = 0;
  for (const row of statusGroups) {
    allTotal += row._count.id;
    if (row.status === "ADMITTED" || row.status === "ACCEPTED") {
      admitted += row._count.id;
    } else if (row.status === "REJECTED") {
      rejected += row._count.id;
    } else if (
      [
        "SUBMITTED",
        "UNDER_REVIEW",
        "AWAITING_TEST",
        "TEST_SCHEDULED",
        "TEST_COMPLETED",
        "INTERVIEW_SCHEDULED",
      ].includes(row.status)
    ) {
      pending += row._count.id;
    }
  }

  const serialized = applications.map((a) => ({
    ...a,
    registrationNumber: a.registrationNumber ?? "PENDING",
    submittedAt: a.submittedAt ? a.submittedAt.toISOString() : null,
  }));

  return (
    <AdmissionClient
      initialApplications={serialized}
      initialPagination={{
        total,
        totalPages: Math.max(1, Math.ceil(total / PAGE_LIMIT)),
      }}
      initialStats={{ total: allTotal, admitted, pending, rejected }}
    />
  );
}
