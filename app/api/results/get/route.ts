// app/api/results/get/route.ts
// Get Results API — Admin & Teacher
// Fetches existing results for editing, strictly enforcing DB-verified teacher class & subject scope.
// Unions current active class subjects with any existing historical Result subjects for that session
// so promoted students or archived subjects can still be viewed, edited, or cleared cleanly.

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  resolveStaffActor,
  teacherCanAccessClass,
  teacherCanEditHomeroomFields,
  getTeacherAllowedSubjectIds,
} from "@/lib/teacher-auth";
import { selectSubjectsForClass, subjectWhereForClass } from "@/lib/subjects";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const studentId = searchParams.get("studentId");
    const sessionId = searchParams.get("sessionId");
    const rawPortalRole = searchParams.get("portalRole");
    const preferRole =
      rawPortalRole === "ADMIN" || rawPortalRole === "TEACHER"
        ? rawPortalRole
        : undefined;

    const actor = await resolveStaffActor(preferRole);
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!studentId || !sessionId) {
      return NextResponse.json(
        { error: "Missing studentId or sessionId" },
        { status: 400 }
      );
    }

    const [student, session] = await Promise.all([
      prisma.student.findUnique({
        where: { studentId },
        select: {
          id: true,
          studentId: true,
          firstName: true,
          lastName: true,
          class: true,
          studentType: true,
        },
      }),
      prisma.academicSession.findUnique({
        where: { id: sessionId },
        select: { id: true, year: true, term: true, isActive: true },
      }),
    ]);

    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    if (!session) {
      return NextResponse.json(
        { error: "Academic session not found" },
        { status: 404 }
      );
    }

    const isAdmin = actor.kind === "ADMIN";
    if (!isAdmin && !teacherCanAccessClass(actor.teacher, student.class)) {
      return NextResponse.json(
        { error: "Access denied for this student's class" },
        { status: 403 }
      );
    }

    const [results, socialBehaviour, attendance, resultSummary] =
      await Promise.all([
        prisma.result.findMany({
          where: { studentId: student.id, sessionId },
          include: { subject: true },
          orderBy: { subject: { name: "asc" } },
        }),
        prisma.socialBehaviour.findUnique({
          where: { studentId_sessionId: { studentId: student.id, sessionId } },
        }),
        prisma.attendance.findUnique({
          where: { studentId_sessionId: { studentId: student.id, sessionId } },
        }),
        prisma.resultSummary.findUnique({
          where: { studentId_sessionId: { studentId: student.id, sessionId } },
        }),
      ]);

    // Use historical class/stream snapshot when editing a closed past session if available
    const effectiveClass =
      !session.isActive && resultSummary?.studentClass
        ? resultSummary.studentClass
        : student.class;
    const effectiveStream =
      !session.isActive && resultSummary?.studentClass
        ? resultSummary.studentType
        : student.studentType;

    const subjectWhere = subjectWhereForClass(effectiveClass, effectiveStream);
    const rawSubjects = await prisma.subject.findMany({
      where: subjectWhere,
      orderBy: { name: "asc" },
    });

    const activeClassSubjects = selectSubjectsForClass(rawSubjects, effectiveClass);

    // Union with any existing recorded Result subjects (preserves historical / archived / pre-promotion subjects)
    const subjectMap = new Map<
      string,
      { id: string; name: string; stream: string | null; isArchived?: boolean }
    >();
    for (const s of activeClassSubjects) {
      subjectMap.set(s.id, { id: s.id, name: s.name, stream: s.stream });
    }
    for (const r of results) {
      if (!subjectMap.has(r.subjectId)) {
        subjectMap.set(r.subjectId, {
          id: r.subject.id,
          name: r.subject.name,
          stream: r.subject.stream,
          isArchived: !r.subject.isActive,
        });
      }
    }
    const allSubjects = Array.from(subjectMap.values()).sort((a, b) =>
      a.name.localeCompare(b.name)
    );

    const allowedSubjectIds = isAdmin
      ? null
      : getTeacherAllowedSubjectIds(actor.teacher, student.class);

    const editableSubjects =
      allowedSubjectIds === null
        ? allSubjects
        : allSubjects.filter((s) => allowedSubjectIds.has(s.id));

    const editableResults =
      allowedSubjectIds === null
        ? results
        : results.filter((r) => allowedSubjectIds.has(r.subjectId));

    const canEditSession = isAdmin || session.isActive;
    const canEditHomeroom =
      canEditSession &&
      (isAdmin || teacherCanEditHomeroomFields(actor.teacher, student.class));

    const hasExistingResults = isAdmin
      ? Boolean(resultSummary || results.length > 0 || attendance || socialBehaviour)
      : teacherCanEditHomeroomFields(actor.teacher, student.class)
        ? Boolean(
            editableResults.length > 0 ||
              attendance ||
              socialBehaviour ||
              resultSummary?.classTeacherComment ||
              resultSummary?.evaluation ||
              resultSummary?.noInClass !== null
          )
        : editableResults.length > 0;

    return NextResponse.json(
      {
        student: {
          id: student.id,
          studentId: student.studentId,
          name: `${student.firstName} ${student.lastName}`,
          class: effectiveClass,
          studentType: effectiveStream,
        },
        session: {
          id: session.id,
          year: session.year,
          term: session.term,
          isActive: session.isActive,
        },
        hasExistingResults,
        results: editableResults,
        socialBehaviour,
        attendance,
        resultSummary,
        subjects: editableSubjects,
        permissions: {
          canEditSession,
          canEditHomeroom,
          canEditAdminFields: isAdmin,
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Failed to fetch results:", error);
    return NextResponse.json(
      { error: "Failed to fetch results" },
      { status: 500 }
    );
  }
}
