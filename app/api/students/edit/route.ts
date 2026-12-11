// app/api/students/edit/route.ts
// Student Edit API — Admin Only (Zod-validated, supports schoolId & enforces class/stream invariant)

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/teacher-auth";
import { revalidateAllPortals } from "@/lib/revalidation";
import {
  ALL_STUDENT_CLASSES,
  STUDENT_STREAMS,
  requiresStream,
} from "@/lib/constants";
import { Prisma } from "@prisma/client";
import { z } from "zod";

const EditStudentSchema = z.object({
  originalStudentId: z.string().trim().min(1, "Original Student ID is required"),
  firstName: z.string().trim().min(1, "First name is required").max(50).optional(),
  lastName: z.string().trim().min(1, "Last name is required").max(50).optional(),
  gender: z.enum(["MALE", "FEMALE"]).nullable().optional(),
  studentId: z.string().trim().min(1, "Card ID is required").max(30).optional(),
  schoolId: z.string().trim().min(1, "School ID is required").max(50).optional(),
  studentClass: z.enum(ALL_STUDENT_CLASSES, { message: "Invalid class" }).optional(),
  studentType: z.enum(STUDENT_STREAMS).nullable().optional(),
  guardianName: z.string().trim().max(100).nullable().optional(),
  guardianPhone: z.string().trim().max(25).nullable().optional(),
});

export async function PUT(req: Request) {
  try {
    const admin = await getAuthenticatedAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = EditStudentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid student data" },
        { status: 400 }
      );
    }

    const {
      originalStudentId,
      firstName,
      lastName,
      gender,
      studentId,
      schoolId,
      studentClass,
      studentType,
      guardianName,
      guardianPhone,
    } = parsed.data;

    const existing = await prisma.student.findUnique({
      where: { studentId: originalStudentId },
    });

    if (!existing) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    const nextStudentId = studentId ?? existing.studentId;
    if (nextStudentId.toLowerCase() !== originalStudentId.toLowerCase()) {
      const duplicate = await prisma.student.findFirst({
        where: {
          id: { not: existing.id },
          studentId: { equals: nextStudentId, mode: "insensitive" },
        },
        select: { id: true },
      });
      if (duplicate) {
        return NextResponse.json(
          { error: "A student with this Card ID already exists" },
          { status: 409 }
        );
      }
    }

    const nextClass = studentClass ?? existing.class;
    const needsStream = requiresStream(nextClass);
    const candidateStream =
      studentType !== undefined ? studentType : existing.studentType;

    if (needsStream && !candidateStream) {
      return NextResponse.json(
        { error: `Department / stream is required for ${nextClass} students.` },
        { status: 400 }
      );
    }

    const resolvedStream = needsStream ? candidateStream : null;

    const updateData: Prisma.StudentUpdateInput = {
      studentId: nextStudentId,
      schoolId: schoolId !== undefined ? schoolId : existing.schoolId,
      firstName: firstName ?? existing.firstName,
      lastName: lastName ?? existing.lastName,
      gender: gender !== undefined ? gender : existing.gender,
      class: nextClass,
      studentType: resolvedStream,
      guardianName:
        guardianName !== undefined ? guardianName || null : existing.guardianName,
      guardianPhone:
        guardianPhone !== undefined ? guardianPhone || null : existing.guardianPhone,
    };

    const updated = await prisma.student.update({
      where: { id: existing.id },
      data: updateData,
    });

    revalidateAllPortals(updated.studentId);
    if (originalStudentId !== updated.studentId) {
      revalidateAllPortals(originalStudentId);
    }

    return NextResponse.json({
      success: true,
      student: {
        id: updated.id,
        studentId: updated.studentId,
        schoolId: updated.schoolId,
        firstName: updated.firstName,
        lastName: updated.lastName,
        gender: updated.gender,
        class: updated.class,
        studentType: updated.studentType,
        guardianName: updated.guardianName,
        guardianPhone: updated.guardianPhone,
      },
    });
  } catch (error: unknown) {
    console.error("Student edit error:", error);
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "P2002"
    ) {
      return NextResponse.json(
        { error: "A student with this Card ID already exists" },
        { status: 409 }
      );
    }
    return NextResponse.json(
      { error: "Failed to update student" },
      { status: 500 }
    );
  }
}
