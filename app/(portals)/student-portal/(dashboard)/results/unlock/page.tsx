import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { prisma } from "@/lib/prisma";
import { hasResultsUnlock } from "@/lib/jwt";
import { getAuthenticatedStudent } from "@/lib/teacher-auth";
import { UnlockPinForm } from "./UnlockPinForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Unlock Report Card",
  description: "Enter your 6-digit Result PIN to access your official terminal report cards.",
};

export default async function UnlockResultsPage({
  searchParams,
}: {
  searchParams: Promise<{ session?: string }>;
}) {
  const [student, params] = await Promise.all([
    getAuthenticatedStudent(),
    searchParams,
  ]);

  if (!student) {
    redirect("/student-portal/login");
  }

  const [unlocked, pinRecord] = await Promise.all([
    hasResultsUnlock(student.studentId),
    prisma.student.findUnique({
      where: { id: student.id },
      select: { pin: true },
    }),
  ]);

  // Already unlocked: forward straight to the requested session report card
  if (unlocked) {
    const dest = params.session
      ? `/student-portal/results?session=${encodeURIComponent(params.session)}`
      : "/student-portal/results";
    redirect(dest);
  }

  return (
    <UnlockPinForm
      targetSession={params.session}
      hasPin={Boolean(pinRecord?.pin)}
    />
  );
}
