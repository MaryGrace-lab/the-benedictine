// app/api/students/promote/route.ts
// Bulk Student Promotion & Graduation API — Admin Only
// Handles JSS/SSS promotion, SSS 3 Graduation, stream assignment for SSS 2/3,
// and automatic stream clearing when moving into JSS, SSS 1, or Graduated.

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/teacher-auth";
import { revalidateAllPortals } from "@/lib/revalidation";
import {
  ALL_STUDENT_CLASSES,
  STUDENT_STREAMS,
  GRADUATED_CLASS,
  requiresStream,
} from "@/lib/constants";
import { z } from "zod";

const PromoteSchema = z.object({
  studentIds: z.array(z.string().min(1)).min(1, "Select at least one student"),
  targetClass: z.enum(ALL_STUDENT_CLASSES, {
    message: "Invalid target class",
  }),
  studentType: z.enum(STUDENT_STREAMS).nullable().optional(),
});

export async function POST(req: Request) {
  try {
    const admin = await getAuthenticatedAdmin();
    if (!admin) {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 401 }
      );
    }

    const body = await req.json();
    const validation = PromoteSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json(
        { error: validation.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const { studentIds, targetClass, studentType } = validation.data;

    const selectedStudents = await prisma.student.findMany({
      where: { studentId: { in: studentIds } },
      select: { id: true, studentId: true, class: true, studentType: true },
    });

    if (selectedStudents.length === 0) {
      return NextResponse.json(
        { error: "No matching students found" },
        { status: 404 }
      );
    }

    const needsStream = requiresStream(targetClass);

    // If promoting into SSS 2/3, check if any selected student lacks a stream and none was supplied
    if (needsStream && !studentType) {
      const missingStreamCount = selectedStudents.filter(
        (s) => !s.studentType
      ).length;
      if (missingStreamCount > 0) {
        return NextResponse.json(
          {
            error: `${missingStreamCount} selected student(s) do not have a department stream yet. Choose a Department (Science, Art, or Commercial) when promoting into ${targetClass}.`,
          },
          { status: 400 }
        );
      }
    }

    let promoted = 0;

    if (needsStream) {
      if (studentType) {
        // Apply chosen stream to all promoted students
        const result = await prisma.student.updateMany({
          where: { id: { in: selectedStudents.map((s) => s.id) } },
          data: { class: targetClass, studentType },
        });
        promoted = result.count;
      } else {
        // All selected students already have a valid stream — preserve their individual streams
        const result = await prisma.student.updateMany({
          where: { id: { in: selectedStudents.map((s) => s.id) } },
          data: { class: targetClass },
        });
        promoted = result.count;
      }
    } else if (targetClass === GRADUATED_CLASS) {
      // Preserve studentType on graduated students for alumni records while moving them out of active classes
      const result = await prisma.student.updateMany({
        where: { id: { in: selectedStudents.map((s) => s.id) } },
        data: { class: GRADUATED_CLASS },
      });
      promoted = result.count;
    } else {
      // Moving to JSS 1–3 or SSS 1: clear any stale stream automatically
      const result = await prisma.student.updateMany({
        where: { id: { in: selectedStudents.map((s) => s.id) } },
        data: { class: targetClass, studentType: null },
      });
      promoted = result.count;
    }

    revalidateAllPortals();

    const verb =
      targetClass === GRADUATED_CLASS
        ? `marked as ${GRADUATED_CLASS}`
        : `moved to ${targetClass}${needsStream && studentType ? ` (${studentType})` : ""}`;

    return NextResponse.json({
      success: true,
      promoted,
      message: `${promoted} student${promoted === 1 ? "" : "s"} ${verb}.`,
    });
  } catch (error) {
    console.error("Promotion error:", error);
    return NextResponse.json(
      { error: "Failed to promote students" },
      { status: 500 }
    );
  }
}
