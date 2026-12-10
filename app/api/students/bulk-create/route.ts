// app/api/students/bulk-create/route.ts
// Admin Bulk Student Registration API (CSV / Excel upload)

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/teacher-auth";
import {
  generateInitialStudentPassword,
  generateStudentPin,
  hashPin,
} from "@/lib/auth";
import { SCHOOL_CLASSES, STUDENT_STREAMS } from "@/lib/constants";
import { revalidateAllPortals } from "@/lib/revalidation";
import { z } from "zod";

const BulkStudentRowSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(50),
  lastName: z.string().trim().min(1, "Last name is required").max(50),
  studentId: z.string().trim().min(1, "Card ID is required").max(30),
  schoolId: z.string().trim().max(50).nullable().optional(),
  gender: z
    .enum(["MALE", "FEMALE"])
    .nullable()
    .optional(),
  studentClass: z.enum(SCHOOL_CLASSES),
  studentType: z.enum(STUDENT_STREAMS).nullable().optional(),
  guardianName: z.string().trim().max(100).nullable().optional(),
  guardianPhone: z.string().trim().max(25).nullable().optional(),
});

const BulkCreateStudentsSchema = z.object({
  students: z
    .array(BulkStudentRowSchema)
    .min(1, "Provide at least one student row")
    .max(250, "Maximum 250 students per upload batch"),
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
    const parsed = BulkCreateStudentsSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Invalid student data in bulk upload",
          details: parsed.error.issues.slice(0, 20),
        },
        { status: 400 }
      );
    }

    const rows = parsed.data.students;

    // Check existing studentIds in a single query
    const cardIds = rows.map((r) => r.studentId);
    const existing = await prisma.student.findMany({
      where: { studentId: { in: cardIds } },
      select: { studentId: true },
    });
    const existingSet = new Set(existing.map((e) => e.studentId.toLowerCase()));
    const seenInBatch = new Set<string>();

    const created: {
      studentId: string;
      schoolId: string | null;
      firstName: string;
      lastName: string;
      class: string;
      studentType: string | null;
      temporaryPassword: string;
      pin: string;
    }[] = [];

    const failed: { row: number; studentId: string; reason: string }[] = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const key = row.studentId.toLowerCase();

      if (existingSet.has(key)) {
        failed.push({
          row: i + 1,
          studentId: row.studentId,
          reason: "Card ID already exists in database",
        });
        continue;
      }

      if (seenInBatch.has(key)) {
        failed.push({
          row: i + 1,
          studentId: row.studentId,
          reason: "Duplicate Card ID within uploaded file",
        });
        continue;
      }

      seenInBatch.add(key);

      try {
        const { hashed: hashedPassword, plaintext: temporaryPassword } =
          await generateInitialStudentPassword(row.lastName, row.studentId);
        const pin = generateStudentPin();
        const hashedPin = await hashPin(pin);

        const isStreamClass =
          row.studentClass === "SSS 2" || row.studentClass === "SSS 3";

        const student = await prisma.student.create({
          data: {
            studentId: row.studentId,
            schoolId: row.schoolId || null,
            firstName: row.firstName,
            lastName: row.lastName,
            gender: row.gender || null,
            class: row.studentClass,
            studentType: isStreamClass ? (row.studentType || null) : null,
            password: hashedPassword,
            pin: hashedPin,
            passwordResetRequired: true,
            guardianName: row.guardianName || null,
            guardianPhone: row.guardianPhone || null,
          },
        });

        created.push({
          studentId: student.studentId,
          schoolId: student.schoolId,
          firstName: student.firstName,
          lastName: student.lastName,
          class: student.class,
          studentType: student.studentType,
          temporaryPassword,
          pin,
        });
      } catch (err) {
        console.error(`Bulk student create failed for ${row.studentId}:`, err);
        failed.push({
          row: i + 1,
          studentId: row.studentId,
          reason: "Failed to save record",
        });
      }
    }

    if (created.length > 0) {
      revalidateAllPortals();
    }

    return NextResponse.json({
      success: true,
      createdCount: created.length,
      failedCount: failed.length,
      created,
      failed,
      message: `Created ${created.length} student${created.length === 1 ? "" : "s"}${failed.length > 0 ? `, ${failed.length} skipped/failed` : ""}.`,
    });
  } catch (error) {
    console.error("Bulk student create error:", error);
    return NextResponse.json(
      { error: "Failed to process bulk student upload" },
      { status: 500 }
    );
  }
}
