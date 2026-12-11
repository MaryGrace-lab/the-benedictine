import { redirect } from "next/navigation";
import Link from "next/link";
import { prisma } from "@/lib/prisma";
import {
  getAuthenticatedTeacher,
  isSubjectValidForStudent,
} from "@/lib/teacher-auth";
import {
  Users,
  BookOpen,
  CheckCircle2,
  Upload,
  FileSpreadsheet,
  FilePenLine,
  ShieldCheck,
  CalendarDays,
  ArrowUpRight,
} from "lucide-react";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { formatTerm, formatScore } from "@/lib/constants";

export const dynamic = "force-dynamic";

export default async function TeacherDashboardPage() {
  const teacher = await getAuthenticatedTeacher();
  if (!teacher) {
    redirect("/teacher-portal/login");
  }

  const [activeSession, rawStudents] = await Promise.all([
    prisma.academicSession.findFirst({
      where: { isActive: true },
      select: { id: true, year: true, term: true },
    }),
    teacher.assignedClasses.length > 0
      ? prisma.student.findMany({
          where: { class: { in: teacher.assignedClasses } },
          orderBy: [{ class: "asc" }, { lastName: "asc" }],
          select: {
            id: true,
            studentId: true,
            firstName: true,
            lastName: true,
            class: true,
            studentType: true,
          },
        })
      : Promise.resolve([]),
  ]);

  // Filter non-homeroom SSS 2/3 students to those eligible for at least one of this teacher's subjects
  const students = rawStudents.filter((s) => {
    if (teacher.homeroomClass === s.class) return true;
    if (!teacher.hasExplicitSubjectAssignments) return true;
    const classAssigns = teacher.assignments.filter((a) => a.className === s.class);
    return classAssigns.some((a) =>
      isSubjectValidForStudent(
        { level: a.subjectLevel, stream: a.subjectStream },
        s.class,
        s.studentType
      )
    );
  });

  const studentDbIds = students.map((s) => s.id);
  const assignedSubjectIds = Array.from(
    new Set(teacher.assignments.map((a) => a.subjectId))
  );

  const [uploadedSummaries, teacherScopedResults] =
    activeSession && studentDbIds.length > 0
      ? await Promise.all([
          prisma.resultSummary.findMany({
            where: {
              sessionId: activeSession.id,
              studentId: { in: studentDbIds },
            },
            orderBy: { updatedAt: "desc" },
            include: {
              student: {
                select: {
                  studentId: true,
                  firstName: true,
                  lastName: true,
                  class: true,
                },
              },
            },
          }),
          teacher.hasExplicitSubjectAssignments && assignedSubjectIds.length > 0
            ? prisma.result.findMany({
                where: {
                  sessionId: activeSession.id,
                  studentId: { in: studentDbIds },
                  subjectId: { in: assignedSubjectIds },
                },
                select: { studentId: true, subjectId: true },
              })
            : Promise.resolve([]),
        ])
      : [[], []];

  // For Subject Teachers with explicit assignments, track students who have at least one score
  // in THIS teacher's assigned subjects for that class (not just any other teacher's upload)
  const studentRecordedSubjects = new Map<string, Set<string>>();
  for (const r of teacherScopedResults) {
    const set = studentRecordedSubjects.get(r.studentId) ?? new Set<string>();
    set.add(r.subjectId);
    studentRecordedSubjects.set(r.studentId, set);
  }

  const summaryStudentSet = new Set(uploadedSummaries.map((s) => s.studentId));

  const isStudentUploadedForTeacher = (s: (typeof students)[number]): boolean => {
    if (!teacher.hasExplicitSubjectAssignments) {
      return summaryStudentSet.has(s.id);
    }
    const classAssigns = teacher.assignments.filter((a) => a.className === s.class);
    if (classAssigns.length === 0) {
      // Homeroom-only class for this teacher
      return summaryStudentSet.has(s.id);
    }
    const recorded = studentRecordedSubjects.get(s.id);
    if (!recorded || recorded.size === 0) return false;
    return classAssigns.some((a) => recorded.has(a.subjectId));
  };

  let uploadedCount = 0;
  const uploadedByClass: Record<string, number> = {};
  for (const s of students) {
    if (isStudentUploadedForTeacher(s)) {
      uploadedCount++;
      uploadedByClass[s.class] = (uploadedByClass[s.class] || 0) + 1;
    }
  }

  const classProgress = teacher.assignedClasses.map((cls) => {
    const total = students.filter((s) => s.class === cls).length;
    const uploaded = uploadedByClass[cls] || 0;
    return {
      className: cls,
      total,
      uploaded,
      pct: total > 0 ? Math.round((uploaded / total) * 100) : 0,
    };
  });

  const overallPct =
    students.length > 0 ? Math.round((uploadedCount / students.length) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Welcome, {teacher.name}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            Upload and manage results for your assigned classes and subjects.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button asChild size="sm" className="gap-1.5">
            <Link href="/teacher-portal/results/upload">
              <Upload className="h-4 w-4" />
              Upload Result
            </Link>
          </Button>
          <Button asChild size="sm" variant="secondary" className="gap-1.5">
            <Link href="/teacher-portal/results/bulk-upload">
              <FileSpreadsheet className="h-4 w-4" />
              Bulk Upload
            </Link>
          </Button>
          <Button asChild size="sm" variant="outline" className="gap-1.5">
            <Link href="/teacher-portal/results/edit">
              <FilePenLine className="h-4 w-4" />
              Edit Results
            </Link>
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card className="py-5">
          <CardContent className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase text-muted-foreground">
                Designated Students
              </p>
              <p className="text-2xl sm:text-3xl font-bold text-foreground mt-1 tabular-nums">
                {students.length}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-primary/10 text-primary">
              <Users className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="py-5">
          <CardContent className="space-y-2">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-xs font-medium uppercase text-muted-foreground">
                  My Active Term Progress
                </p>
                <p className="text-2xl sm:text-3xl font-bold text-foreground mt-1 tabular-nums">
                  {uploadedCount}
                  <span className="text-sm font-medium text-muted-foreground">
                    {" "}
                    / {students.length}
                  </span>
                </p>
              </div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-success/15 text-success">
                <CheckCircle2 className="h-5 w-5" />
              </div>
            </div>
            <Progress value={overallPct} />
          </CardContent>
        </Card>

        <Card className="py-5">
          <CardContent className="flex items-center justify-between">
            <div>
              <p className="text-xs font-medium uppercase text-muted-foreground">
                Assigned Scope
              </p>
              <p className="text-lg font-bold text-foreground mt-1">
                {teacher.assignedClasses.length} Class
                {teacher.assignedClasses.length === 1 ? "" : "es"}
              </p>
              <p className="text-xs text-muted-foreground">
                {teacher.hasExplicitSubjectAssignments
                  ? `${teacher.assignments.length} assigned subject(s)`
                  : teacher.homeroomClass
                    ? "Form Teacher (all subjects)"
                    : "Not assigned yet"}
              </p>
            </div>
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-gold/15 text-primary">
              <BookOpen className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>

        <Card className="py-5">
          <CardContent className="flex items-center justify-between">
            <div className="min-w-0">
              <p className="text-xs font-medium uppercase text-muted-foreground">
                Active Session
              </p>
              {activeSession ? (
                <>
                  <p className="text-lg font-bold text-foreground mt-1 truncate">
                    {activeSession.year}
                  </p>
                  <Badge variant="success" className="mt-1">
                    {formatTerm(activeSession.term)}
                  </Badge>
                </>
              ) : (
                <p className="text-sm font-semibold text-destructive mt-1">
                  None active
                </p>
              )}
            </div>
            <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-secondary text-primary">
              <CalendarDays className="h-5 w-5" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Assignments + Class Progress */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="text-base">
              My Assigned Classes &amp; Subjects
            </CardTitle>
            <CardDescription>
              Result uploads are automatically scoped to these assignments.
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {teacher.homeroomClass && (
              <div className="rounded-xl border border-success/30 bg-success/10 p-3.5 flex items-center gap-2.5 text-sm">
                <ShieldCheck className="h-5 w-5 text-success shrink-0" />
                <div>
                  <p className="font-semibold text-foreground">
                    Form Teacher — {teacher.homeroomClass}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    You can record Attendance, Social Behaviour, and Class
                    Teacher comments for {teacher.homeroomClass}.
                  </p>
                </div>
              </div>
            )}

            {teacher.assignments.length > 0 ? (
              <div className="flex flex-wrap gap-2">
                {teacher.assignments.map((a) => (
                  <Badge key={a.id} variant="secondary" className="py-1 px-2.5">
                    <strong>{a.className}</strong>: {a.subjectName}
                  </Badge>
                ))}
              </div>
            ) : teacher.homeroomClass ? (
              <p className="text-xs text-muted-foreground">
                You currently have access to all valid subjects in{" "}
                <strong>{teacher.homeroomClass}</strong>.
              </p>
            ) : (
              <p className="text-sm text-muted-foreground">
                No classes or subjects have been assigned to your account yet.
                Please contact the Administrator.
              </p>
            )}
          </CardContent>
        </Card>

        <Card className="lg:col-span-6">
          <CardHeader>
            <CardTitle className="text-base">Class Upload Progress</CardTitle>
            <CardDescription>
              {teacher.hasExplicitSubjectAssignments
                ? "Eligible students with your assigned subject scores uploaded this term"
                : "Students with compiled results in the active session"}
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {classProgress.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                No assigned classes to track yet.
              </p>
            ) : (
              classProgress.map((c) => (
                <div key={c.className} className="space-y-1.5">
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-semibold text-foreground">
                      {c.className}
                    </span>
                    <span className="text-xs text-muted-foreground tabular-nums">
                      <strong className="text-foreground">{c.uploaded}</strong>{" "}
                      / {c.total} ({c.pct}%)
                    </span>
                  </div>
                  <Progress value={c.pct} />
                </div>
              ))
            )}
          </CardContent>
        </Card>
      </div>

      {/* Recent Uploads in Assigned Classes */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base">
              Recently Compiled Students
            </CardTitle>
            <CardDescription>
              Updates reflect immediately in the Admin Dashboard as well.
            </CardDescription>
          </div>
          <Button asChild variant="outline" size="sm">
            <Link href="/teacher-portal/students">View All Students</Link>
          </Button>
        </CardHeader>
        <CardContent>
          {uploadedSummaries.length === 0 ? (
            <div className="rounded-xl border border-dashed border-border py-10 text-center text-sm text-muted-foreground">
              No results uploaded for the active session yet.
            </div>
          ) : (
            <div className="divide-y divide-border">
              {uploadedSummaries.slice(0, 8).map((item) => (
                <div
                  key={item.id}
                  className="py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <p className="font-semibold text-sm text-foreground">
                      {item.student.firstName} {item.student.lastName}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {item.student.class} ·{" "}
                      <span className="font-mono">
                        {item.student.studentId}
                      </span>
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <Badge
                      variant={
                        (item.totalCumulative ?? 0) > 0 &&
                        item.percentageAvg !== null
                          ? "success"
                          : "secondary"
                      }
                    >
                      {(item.totalCumulative ?? 0) > 0 &&
                      item.percentageAvg !== null
                        ? `Avg: ${formatScore(item.percentageAvg, "%")}`
                        : "In Progress"}
                    </Badge>
                    <Button asChild size="sm" variant="ghost">
                      <Link
                        href={`/teacher-portal/students/${item.student.studentId}`}
                        className="gap-1"
                      >
                        Profile
                        <ArrowUpRight className="h-3.5 w-3.5" />
                      </Link>
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
