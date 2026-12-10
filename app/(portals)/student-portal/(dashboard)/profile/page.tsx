import { redirect } from "next/navigation";
import { getStudentFromSession } from "@/lib/jwt";
import { prisma } from "@/lib/prisma";
import {
  User,
  BookOpen,
  GraduationCap,
  CalendarDays,
  Lock,
  Phone,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatTerm, formatStream } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function StudentProfilePage() {
  const sessionStudentId = await getStudentFromSession();
  if (!sessionStudentId) {
    redirect("/student-portal/login");
  }

  const [student, activeSession] = await Promise.all([
    prisma.student.findUnique({
      where: { studentId: sessionStudentId },
      select: {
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
    }),
    prisma.academicSession.findFirst({
      where: { isActive: true },
      select: { year: true, term: true },
    }),
  ]);

  if (!student) {
    redirect("/student-portal/login");
  }

  const sessionLabel = activeSession
    ? `${activeSession.year} · ${formatTerm(activeSession.term)}`
    : "Not assigned";

  return (
    <div className="space-y-6 max-w-3xl">
      <div>
        <h1 className="text-2xl font-bold tracking-tight text-foreground">
          My Profile
        </h1>
        <p className="text-sm text-muted-foreground mt-1">
          Your personal and academic registration details.
        </p>
      </div>

      <Card>
        <CardContent className="pt-2 flex flex-col sm:flex-row items-center sm:items-start gap-5 text-center sm:text-left">
          <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-primary/15 text-primary text-2xl font-black border border-primary/20">
            {student.firstName[0]}
            {student.lastName[0]}
          </div>
          <div className="space-y-1.5">
            <h2 className="text-xl sm:text-2xl font-bold text-foreground">
              {student.firstName} {student.lastName}
            </h2>
            <p className="text-sm font-mono text-muted-foreground">
              {student.studentId}
            </p>
            <Badge variant="secondary" className="gap-1">
              <Lock className="h-3 w-3" />
              Verified School Record
            </Badge>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <GraduationCap className="h-4 w-4 text-primary" />
            Academic Information
          </CardTitle>
          <CardDescription>
            Contact the school office if any detail needs correction.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 text-sm">
          <div className="rounded-xl border border-border bg-muted/40 p-3.5">
            <p className="text-xs text-muted-foreground flex items-center gap-1.5">
              <BookOpen className="h-3.5 w-3.5" /> Card ID
            </p>
            <p className="font-mono font-semibold text-foreground mt-1">
              {student.studentId}
            </p>
          </div>

          {student.schoolId && (
            <div className="rounded-xl border border-border bg-muted/40 p-3.5">
              <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                <BookOpen className="h-3.5 w-3.5" /> School ID
              </p>
              <p className="font-mono font-semibold text-foreground mt-1">
                {student.schoolId}
              </p>
            </div>
          )}

          <div className="rounded-xl border border-border bg-muted/40 p-3.5">
            <p className="text-xs text-muted-foreground flex items-center gap-1.5">
              <User className="h-3.5 w-3.5" /> Class
            </p>
            <p className="font-semibold text-foreground mt-1">{student.class}</p>
          </div>

          <div className="rounded-xl border border-border bg-muted/40 p-3.5">
            <p className="text-xs text-muted-foreground flex items-center gap-1.5">
              <GraduationCap className="h-3.5 w-3.5" /> Department
            </p>
            <p className="font-semibold text-foreground mt-1">
              {student.studentType ? formatStream(student.studentType) : "General"}
            </p>
          </div>

          <div className="rounded-xl border border-border bg-muted/40 p-3.5">
            <p className="text-xs text-muted-foreground flex items-center gap-1.5">
              <CalendarDays className="h-3.5 w-3.5" /> Active Session
            </p>
            <p className="font-semibold text-foreground mt-1">{sessionLabel}</p>
          </div>

          {(student.guardianName || student.guardianPhone) && (
            <div className="rounded-xl border border-border bg-muted/40 p-3.5">
              <p className="text-xs text-muted-foreground flex items-center gap-1.5">
                <Phone className="h-3.5 w-3.5" /> Parent / Guardian
              </p>
              <p className="font-semibold text-foreground mt-1">
                {student.guardianName || "—"}
              </p>
              {student.guardianPhone && (
                <p className="text-xs text-muted-foreground mt-0.5">
                  {student.guardianPhone}
                </p>
              )}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
