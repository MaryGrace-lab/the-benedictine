// app/api/results/delete/route.ts
// Delete Results API — Admin & Teacher
// Admins & Homeroom Class Teachers can delete a full session's results.
// Subject Teachers can only delete scores for their own assigned subjects and recompute the summary.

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

    const student = await prisma.student.findUnique({ where: { studentId } });
    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    const isAdmin = actor.kind === "ADMIN";
    if (!isAdmin && !teacherCanAccessClass(actor.teacher, student.class)) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const canDeleteFullTerm =
      isAdmin || teacherCanEditHomeroomFields(actor.teacher, student.class);

    if (canDeleteFullTerm) {
      const [existingResult, existingSummary] = await Promise.all([
        prisma.result.findFirst({ where: { studentId: student.id, sessionId } }),
        prisma.resultSummary.findUnique({
          where: { studentId_sessionId: { studentId: student.id, sessionId } },
        }),
      ]);

      if (!existingResult && !existingSummary) {
        return NextResponse.json(
          { error: "No results found for this student in the selected session" },
          { status: 404 }
        );
      }

      await prisma.result.deleteMany({
        where: { studentId: student.id, sessionId },
      });
      await prisma.socialBehaviour.deleteMany({
        where: { studentId: student.id, sessionId },
      });
      await prisma.attendance.deleteMany({
        where: { studentId: student.id, sessionId },
      });
      await prisma.resultSummary.deleteMany({
        where: { studentId: student.id, sessionId },
      });

      revalidateAllPortals(student.studentId);

      return NextResponse.json({
        success: true,
        message: `All results for ${student.firstName} ${student.lastName} in this session have been deleted.`,
      });
    }

    // Subject teacher: only delete results for their assigned subjects
    const allowedSubjectIds = getTeacherAllowedSubjectIds(
      actor.teacher,
      student.class
    );
    const subjectIdList = allowedSubjectIds ? Array.from(allowedSubjectIds) : [];

    if (subjectIdList.length === 0) {
      return NextResponse.json(
        { error: "You have no assigned subjects to delete for this class." },
        { status: 403 }
      );
    }

    const deleted = await prisma.result.deleteMany({
      where: {
        studentId: student.id,
        sessionId,
        subjectId: { in: subjectIdList },
      },
    });

    if (deleted.count === 0) {
      return NextResponse.json(
        { error: "No results found in your assigned subjects for this session." },
        { status: 404 }
      );
    }

    // Recompute or remove summary based on remaining results
    const remaining = await prisma.result.findMany({
      where: { studentId: student.id, sessionId },
      select: { total: true },
    });

    if (remaining.length === 0) {
      await prisma.resultSummary.deleteMany({
        where: { studentId: student.id, sessionId },
      });
    } else {
      const summary = calculateResultSummary(remaining.map((r) => r.total));
      await prisma.resultSummary.updateMany({
        where: { studentId: student.id, sessionId },
        data: {
          totalCumulative: summary.totalCumulative,
          totalScore: summary.totalScore,
          percentageAvg: summary.percentageAvg,
          remark: summary.remark,
        },
      });
    }

    revalidateAllPortals(student.studentId);

    return NextResponse.json({
      success: true,
      message: `Deleted ${deleted.count} subject score${deleted.count === 1 ? "" : "s"} for ${student.firstName} ${student.lastName}.`,
    });
  } catch (error) {
    console.error("Delete results error:", error);
    return NextResponse.json(
      { error: "Failed to delete results" },
      { status: 500 }
    );
  }
}
