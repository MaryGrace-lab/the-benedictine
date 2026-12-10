// app/api/results/get/route.ts
// Get Results API — Admin & Teacher
// Fetches existing results for editing, strictly enforcing DB-verified teacher class & subject scope.

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  resolveStaffActor,
  teacherCanAccessClass,
  teacherCanEditHomeroomFields,
  getTeacherAllowedSubjectIds,
} from "@/lib/teacher-auth";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const studentId = searchParams.get("studentId");
    const sessionId = searchParams.get("sessionId");
    const preferRole = searchParams.get("portalRole") as
      | "ADMIN"
      | "TEACHER"
      | null;

    const actor = await resolveStaffActor(preferRole || undefined);
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!studentId || !sessionId) {
      return NextResponse.json(
        { error: "Missing studentId or sessionId" },
        { status: 400 }
      );
    }

    const student = await prisma.student.findUnique({
      where: { studentId },
      select: {
        id: true,
        studentId: true,
        firstName: true,
        lastName: true,
        class: true,
        studentType: true,
      },
    });

    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    const isAdmin = actor.kind === "ADMIN";
    if (!isAdmin && !teacherCanAccessClass(actor.teacher, student.class)) {
      return NextResponse.json(
        { error: "Access denied for this student's class" },
        { status: 403 }
      );
    }

    // Determine valid subjects for this student's level and stream
    const level = student.class.toUpperCase().startsWith("SSS") ? "SSS" : "JSS";
    const stream = student.studentType || undefined;

    const subjectWhere: Record<string, unknown> = { level };
    if (stream && level === "SSS") {
      subjectWhere.OR = [{ stream }, { stream: "ALL" }];
    }

    const [results, socialBehaviour, attendance, resultSummary, allSubjects] =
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
        prisma.subject.findMany({
          where: subjectWhere,
          orderBy: { name: "asc" },
        }),
      ]);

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

    const canEditHomeroom =
      isAdmin || teacherCanEditHomeroomFields(actor.teacher, student.class);

    return NextResponse.json(
      {
        student: {
          id: student.id,
          studentId: student.studentId,
          name: `${student.firstName} ${student.lastName}`,
          class: student.class,
          studentType: student.studentType,
        },
        hasExistingResults: Boolean(resultSummary || results.length > 0),
        results: editableResults,
        socialBehaviour,
        attendance,
        resultSummary,
        subjects: editableSubjects.map((s) => ({
          id: s.id,
          name: s.name,
          stream: s.stream,
        })),
        permissions: {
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
