// app/api/students/profile/route.ts
// Student Profile API — Admin & Scoped Teacher Only

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { calculateGrade } from "@/lib/grading";
import { resolveStaffActor, teacherCanAccessClass } from "@/lib/teacher-auth";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const studentId = searchParams.get("studentId");
    const preferRole = searchParams.get("portalRole") as
      | "ADMIN"
      | "TEACHER"
      | null;

    const actor = await resolveStaffActor(preferRole || undefined);

    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (!studentId) {
      return NextResponse.json(
        { error: "Student ID is required" },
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
        gender: true,
        class: true,
        studentType: true,
        guardianName: true,
        guardianPhone: true,
        createdAt: true,
      },
    });

    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    // Security: Teachers may ONLY view profiles of students in their assigned classes
    if (
      actor.kind === "TEACHER" &&
      !teacherCanAccessClass(actor.teacher, student.class)
    ) {
      return NextResponse.json({ error: "Access denied" }, { status: 403 });
    }

    const resultHistory = await prisma.resultSummary.findMany({
      where: { studentId: student.id },
      orderBy: { updatedAt: "desc" },
      include: {
        session: { select: { id: true, year: true, term: true, isActive: true } },
        uploadedBy: { select: { name: true, role: true } },
      },
    });

    const sessionIds = resultHistory.map((r) => r.sessionId);
    const resultCounts =
      sessionIds.length > 0
        ? await prisma.result.groupBy({
            by: ["sessionId"],
            where: { studentId: student.id, sessionId: { in: sessionIds } },
            _count: { id: true },
          })
        : [];

    const countsMap: Record<string, number> = {};
    resultCounts.forEach((r) => {
      countsMap[r.sessionId] = r._count.id;
    });

    const history = resultHistory.map((r) => ({
      sessionId: r.sessionId,
      session: r.session,
      totalCumulative: r.totalCumulative,
      totalScore: r.totalScore,
      percentageAvg: r.percentageAvg,
      grade:
        r.percentageAvg !== null && r.percentageAvg !== undefined
          ? calculateGrade(r.percentageAvg)
          : null,
      remark: r.remark,
      subjects: countsMap[r.sessionId] || 0,
      uploadedBy: r.uploadedBy?.name ?? null,
      updatedAt: r.updatedAt,
    }));

    const validAverages = history
      .map((h) => h.percentageAvg)
      .filter((v): v is number => v !== null && v !== undefined);

    return NextResponse.json(
      {
        student,
        history,
        totalSessions: history.length,
        bestPerformance:
          validAverages.length > 0 ? Math.max(...validAverages) : null,
        latestPerformance:
          history.length > 0 ? history[0].percentageAvg : null,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Profile fetch error:", error);
    return NextResponse.json(
      { error: "Failed to fetch profile" },
      { status: 500 }
    );
  }
}
