// app/api/results/delete/route.ts
// Delete Results API — Admin & Teacher
// - ADMIN: may wipe a full session's records (results, behaviour, attendance, summary) for any session.
// - Homeroom Teacher (active session only): may delete their own allowed subject scores + homeroom fields
//   (attendance, socialBehaviour, classTeacherComment, noInClass, evaluation) without wiping other teachers'
//   subjects or Admin-only fields (headTeacherComment, fees, books, nextTermBegins, parentName).
// - Subject Teacher (active session only): may delete only scores for their own assigned subjects and
//   recomputes ResultSummary without wiping Homeroom or Admin fields.

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { calculateResultSummary } from "@/lib/grading";
import {
  resolveStaffActor,
  teacherCanAccessClass,
  teacherCanEditHomeroomFields,
  getTeacherAllowedSubjectIds,
} from "@/lib/teacher-auth";
import { revalidateAllPortals } from "@/lib/revalidation";

const DeleteSchema = z.object({
  studentId: z.string().min(1),
  sessionId: z.string().min(1),
  portalRole: z.enum(["ADMIN", "TEACHER"]).optional(),
});

function hasAdminSummaryFields(summary: {
  nextTermFees: string | null;
  outstandingFees: string | null;
  books: string | null;
  nextTermBegins: string | null;
  headTeacherComment: string | null;
  parentName: string | null;
}): boolean {
  return Boolean(
    summary.nextTermFees ||
      summary.outstandingFees ||
      summary.books ||
      summary.nextTermBegins ||
      summary.headTeacherComment ||
      summary.parentName
  );
}

function hasHomeroomSummaryFields(summary: {
  noInClass: number | null;
  evaluation: string | null;
  classTeacherComment: string | null;
}): boolean {
  return Boolean(
    summary.noInClass !== null ||
      summary.evaluation !== null ||
      summary.classTeacherComment
  );
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const validation = DeleteSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: "Invalid request data" },
        { status: 400 }
      );
    }

    const { studentId, sessionId, portalRole } = validation.data;
    const actor = await resolveStaffActor(portalRole);

    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const [student, session] = await Promise.all([
      prisma.student.findUnique({ where: { studentId } }),
      prisma.academicSession.findUnique({ where: { id: sessionId } }),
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
    if (!isAdmin) {
      if (!session.isActive) {
        return NextResponse.json(
          {
            error:
              "Only an Administrator can delete results for a closed academic session.",
          },
          { status: 403 }
        );
      }
      if (!teacherCanAccessClass(actor.teacher, student.class)) {
        return NextResponse.json({ error: "Access denied" }, { status: 403 });
      }
    }

    // ── ADMIN: Full term wipe ──
    if (isAdmin) {
      const [existingResult, existingSummary, existingBehaviour, existingAttendance] =
        await Promise.all([
          prisma.result.findFirst({ where: { studentId: student.id, sessionId } }),
          prisma.resultSummary.findUnique({
            where: { studentId_sessionId: { studentId: student.id, sessionId } },
          }),
          prisma.socialBehaviour.findUnique({
            where: { studentId_sessionId: { studentId: student.id, sessionId } },
          }),
          prisma.attendance.findUnique({
            where: { studentId_sessionId: { studentId: student.id, sessionId } },
          }),
        ]);

      if (
        !existingResult &&
        !existingSummary &&
        !existingBehaviour &&
        !existingAttendance
      ) {
        return NextResponse.json(
          { error: "No results found for this student in the selected session" },
          { status: 404 }
        );
      }

      await prisma.$transaction([
        prisma.result.deleteMany({ where: { studentId: student.id, sessionId } }),
        prisma.socialBehaviour.deleteMany({
          where: { studentId: student.id, sessionId },
        }),
        prisma.attendance.deleteMany({
          where: { studentId: student.id, sessionId },
        }),
        prisma.resultSummary.deleteMany({
          where: { studentId: student.id, sessionId },
        }),
      ]);

      revalidateAllPortals(student.studentId);

      return NextResponse.json({
        success: true,
        message: `All results for ${student.firstName} ${student.lastName} in this session have been deleted.`,
      });
    }

    // ── TEACHER: Scoped deletion (never deletes other teachers' subjects or Admin-only fields) ──
    const isHomeroom = teacherCanEditHomeroomFields(actor.teacher, student.class);
    const allowedSubjectIds = getTeacherAllowedSubjectIds(
      actor.teacher,
      student.class
    );

    const subjectIdList = allowedSubjectIds ? Array.from(allowedSubjectIds) : null;

    let deletedScoresCount = 0;
    if (subjectIdList === null) {
      // Legacy homeroom-only teacher with no explicit subject assignments
      const deleted = await prisma.result.deleteMany({
        where: { studentId: student.id, sessionId },
      });
      deletedScoresCount = deleted.count;
    } else if (subjectIdList.length > 0) {
      const deleted = await prisma.result.deleteMany({
        where: {
          studentId: student.id,
          sessionId,
          subjectId: { in: subjectIdList },
        },
      });
      deletedScoresCount = deleted.count;
    } else if (!isHomeroom) {
      return NextResponse.json(
        { error: "You have no assigned subjects to delete for this class." },
        { status: 403 }
      );
    }

    let clearedHomeroom = false;
    if (isHomeroom) {
      const [delBehaviour, delAttendance] = await prisma.$transaction([
        prisma.socialBehaviour.deleteMany({
          where: { studentId: student.id, sessionId },
        }),
        prisma.attendance.deleteMany({
          where: { studentId: student.id, sessionId },
        }),
      ]);
      if (delBehaviour.count > 0 || delAttendance.count > 0) {
        clearedHomeroom = true;
      }
    }

    const [remaining, existingSummary] = await Promise.all([
      prisma.result.findMany({
        where: { studentId: student.id, sessionId },
        select: { total: true },
      }),
      prisma.resultSummary.findUnique({
        where: { studentId_sessionId: { studentId: student.id, sessionId } },
      }),
    ]);

    const hadHomeroomSummary =
      isHomeroom && existingSummary && hasHomeroomSummaryFields(existingSummary);

    if (deletedScoresCount === 0 && !clearedHomeroom && !hadHomeroomSummary) {
      return NextResponse.json(
        {
          error: isHomeroom
            ? "No scores or homeroom records found for your scope in this session."
            : "No results found in your assigned subjects for this session.",
        },
        { status: 404 }
      );
    }

    if (existingSummary) {
      const keepForAdmin = hasAdminSummaryFields(existingSummary);
      const keepForHomeroom = !isHomeroom && hasHomeroomSummaryFields(existingSummary);

      if (remaining.length === 0 && !keepForAdmin && !keepForHomeroom) {
        await prisma.resultSummary.deleteMany({
          where: { studentId: student.id, sessionId },
        });
      } else {
        const summary = calculateResultSummary(remaining.map((r) => r.total));
        await prisma.resultSummary.update({
          where: { studentId_sessionId: { studentId: student.id, sessionId } },
          data: {
            totalCumulative: summary.totalCumulative,
            totalScore: summary.totalScore,
            percentageAvg: summary.percentageAvg,
            remark: summary.remark,
            ...(isHomeroom
              ? {
                  noInClass: null,
                  evaluation: null,
                  classTeacherComment: null,
                }
              : {}),
          },
        });
      }
    }

    revalidateAllPortals(student.studentId);

    const parts: string[] = [];
    if (deletedScoresCount > 0) {
      parts.push(
        `${deletedScoresCount} subject score${deletedScoresCount === 1 ? "" : "s"}`
      );
    }
    if (clearedHomeroom || hadHomeroomSummary) {
      parts.push("homeroom attendance, behaviour & comment");
    }

    return NextResponse.json({
      success: true,
      message: `Cleared ${parts.join(" and ")} for ${student.firstName} ${student.lastName}.`,
    });
  } catch (error) {
    console.error("Delete results error:", error);
    return NextResponse.json(
      { error: "Failed to delete results" },
      { status: 500 }
    );
  }
}
