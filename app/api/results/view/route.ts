// app/api/results/view/route.ts
// Result View API — Admin, Teacher, or Student (own results only)

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getStudentFromSession, hasResultsUnlock } from "@/lib/jwt";
import {
  getAuthenticatedAdmin,
  getAuthenticatedTeacher,
  teacherCanAccessClass,
} from "@/lib/teacher-auth";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const requestedStudentId = searchParams.get("studentId");
    const sessionId = searchParams.get("sessionId");

    if (!requestedStudentId || !sessionId) {
      return NextResponse.json(
        { error: "Missing studentId or sessionId" },
        { status: 400 }
      );
    }

    // Resolve actors independently (Admin -> Teacher -> Student) so stale cookies never cause false 403s
    const [admin, teacher, studentSession] = await Promise.all([
      getAuthenticatedAdmin(),
      getAuthenticatedTeacher(),
      getStudentFromSession(),
    ]);

    if (!admin && !teacher && !studentSession) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const student = await prisma.student.findUnique({
      where: { studentId: requestedStudentId },
      select: {
        id: true,
        studentId: true,
        firstName: true,
        lastName: true,
        class: true,
        studentType: true,
        guardianName: true,
      },
    });

    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    // Authorization check
    const authorizedAsAdmin = Boolean(admin);
    const authorizedAsTeacher =
      teacher !== null && teacherCanAccessClass(teacher, student.class);
    const authorizedAsOwnerStudent =
      studentSession !== null && studentSession === requestedStudentId;

    if (!authorizedAsAdmin && !authorizedAsTeacher && !authorizedAsOwnerStudent) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    // Enforce Result PIN gate when caller is accessing solely as the student
    if (!authorizedAsAdmin && !authorizedAsTeacher && authorizedAsOwnerStudent) {
      const unlocked = await hasResultsUnlock(studentSession!);
      if (!unlocked) {
        return NextResponse.json(
          { error: "Result PIN verification required" },
          { status: 403 }
        );
      }
    }

    const session = await prisma.academicSession.findUnique({
      where: { id: sessionId },
    });

    if (!session) {
      return NextResponse.json(
        { error: "Academic session not found" },
        { status: 404 }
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

    if (!resultSummary && results.length === 0) {
      return NextResponse.json(
        { error: "No results compiled for this student in this session" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      {
        student: {
          name: `${student.firstName} ${student.lastName}`,
          class: resultSummary?.studentClass ?? student.class,
          studentId: student.studentId,
          studentType: resultSummary?.studentType ?? student.studentType,
          guardianName: student.guardianName,
        },
        session: { id: session.id, year: session.year, term: session.term },
        results,
        socialBehaviour,
        attendance,
        summary: resultSummary,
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
