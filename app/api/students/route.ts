// app/api/students/route.ts
// Students List API — Role-Based Access with DB-Verified Teacher Scoping

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { resolveStaffActor, teacherCanAccessClass } from "@/lib/teacher-auth";
import { SCHOOL_CLASSES } from "@/lib/constants";
import { z } from "zod";

const classSchema = z.enum(SCHOOL_CLASSES, { message: "Invalid class" });

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const classFilter = searchParams.get("class");
    const search = searchParams.get("search");
    const preferRole = searchParams.get("portalRole") as
      | "ADMIN"
      | "TEACHER"
      | null;

    const actor = await resolveStaffActor(preferRole || undefined);

    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const whereClause: Record<string, unknown> = {};

    if (actor.kind === "TEACHER") {
      if (actor.teacher.assignedClasses.length === 0) {
        return NextResponse.json(
          { students: [], count: 0 },
          { headers: { "Cache-Control": "no-store" } }
        );
      }

      if (classFilter) {
        const parsed = classSchema.safeParse(classFilter);
        if (!parsed.success || !teacherCanAccessClass(actor.teacher, parsed.data)) {
          return NextResponse.json(
            { error: "Access denied for requested class" },
            { status: 403 }
          );
        }
        whereClause.class = parsed.data;
      } else {
        whereClause.class = { in: actor.teacher.assignedClasses };
      }
    } else if (classFilter) {
      const parsed = classSchema.safeParse(classFilter);
      if (!parsed.success) {
        return NextResponse.json(
          { error: "Invalid class parameter" },
          { status: 400 }
        );
      }
      whereClause.class = parsed.data;
    }

    if (search && search.trim()) {
      const searchTerm = search.trim();
      whereClause.OR = [
        { firstName: { contains: searchTerm, mode: "insensitive" } },
        { lastName: { contains: searchTerm, mode: "insensitive" } },
        { studentId: { contains: searchTerm, mode: "insensitive" } },
      ];
    }

    const activeSession = await prisma.academicSession.findFirst({
      where: { isActive: true },
      select: { id: true },
    });

    const students = await prisma.student.findMany({
      where: whereClause,
      orderBy: [{ class: "asc" }, { lastName: "asc" }, { firstName: "asc" }],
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
        ...(activeSession
          ? {
              resultSummaries: {
                where: { sessionId: activeSession.id },
                select: {
                  percentageAvg: true,
                  updatedAt: true,
                },
                take: 1,
              },
            }
          : {}),
      },
      take: 500,
    });

    const formatted = students.map((s) => {
      const summaries =
        "resultSummaries" in s && Array.isArray(s.resultSummaries)
          ? (s.resultSummaries as { percentageAvg: number | null; updatedAt: Date }[])
          : [];
      return {
        id: s.id,
        studentId: s.studentId,
        firstName: s.firstName,
        lastName: s.lastName,
        gender: s.gender,
        class: s.class,
        studentType: s.studentType,
        guardianName: s.guardianName,
        guardianPhone: s.guardianPhone,
        createdAt: s.createdAt,
        hasActiveResult: summaries.length > 0,
        activeAverage: summaries[0]?.percentageAvg ?? null,
      };
    });

    return NextResponse.json(
      {
        students: formatted,
        count: formatted.length,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Failed to fetch students:", error);
    return NextResponse.json(
      { error: "Failed to fetch students" },
      { status: 500 }
    );
  }
}
