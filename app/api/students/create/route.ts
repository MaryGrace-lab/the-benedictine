// app/api/students/create/route.ts
// Student Creation API — Admin Only

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/teacher-auth";
import { revalidateAllPortals } from "@/lib/revalidation";
import {
  generateInitialStudentPassword,
  generateStudentPin,
  hashPin,
  hashPassword,
  validatePasswordStrength,
} from "@/lib/auth";
import {
  SCHOOL_CLASSES,
  STUDENT_STREAMS,
  requiresStream,
} from "@/lib/constants";
import { z } from "zod";

const CreateStudentSchema = z.object({
  firstName: z.string().trim().min(1, "First name is required").max(50),
  lastName: z.string().trim().min(1, "Last name is required").max(50),
  gender: z.enum(["MALE", "FEMALE"]).nullable().optional(),
  schoolId: z.string().trim().min(1, "School ID is required").max(50),
  studentId: z.string().trim().min(1, "Card ID is required").max(30),
  studentClass: z.enum(SCHOOL_CLASSES, { message: "Invalid class" }),
  studentType: z.enum(STUDENT_STREAMS).nullable().optional(),
  guardianName: z.string().trim().max(100).nullable().optional(),
  guardianPhone: z.string().trim().max(25).nullable().optional(),
  password: z.string().trim().min(8).max(72).optional(),
  pin: z.string().trim().regex(/^\d{4,6}$/, "PIN must be 4–6 digits").optional(),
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
    const validation = CreateStudentSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          error:
            validation.error.issues[0]?.message || "Validation failed",
          details: validation.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const {
      firstName,
      lastName,
      gender,
      schoolId,
      studentId,
      studentClass,
      studentType,
      guardianName,
      guardianPhone,
      password: customPassword,
      pin: customPin,
    } = validation.data;

    // Enforce class/stream invariant
    const needsStream = requiresStream(studentClass);
    if (needsStream && !studentType) {
      return NextResponse.json(
        { error: `Department / stream is required for ${studentClass} students.` },
        { status: 400 }
      );
    }
    const resolvedStudentType = needsStream ? (studentType ?? null) : null;

    // Case-insensitive duplicate Card ID check
    const existing = await prisma.student.findFirst({
      where: { studentId: { equals: studentId, mode: "insensitive" } },
      select: { id: true },
    });
    if (existing) {
      return NextResponse.json(
        { error: "A student with this Card ID already exists." },
        { status: 409 }
      );
    }

    // Generate or use trimmed custom password
    let plaintextPassword: string;
    let hashedPasswordValue: string;

    if (customPassword) {
      const strength = validatePasswordStrength(customPassword);
      if (!strength.valid) {
        return NextResponse.json({ error: strength.message }, { status: 400 });
      }
      hashedPasswordValue = await hashPassword(customPassword);
      plaintextPassword = customPassword;
    } else {
      const generated = await generateInitialStudentPassword(lastName, studentId);
      hashedPasswordValue = generated.hashed;
      plaintextPassword = generated.plaintext;
    }

    // Generate or use custom PIN
    let plaintextPin: string;
    let hashedPinValue: string;

    if (customPin) {
      hashedPinValue = await hashPin(customPin);
      plaintextPin = customPin;
    } else {
      plaintextPin = generateStudentPin();
      hashedPinValue = await hashPin(plaintextPin);
    }

    const student = await prisma.student.create({
      data: {
        studentId,
        schoolId,
        firstName,
        lastName,
        gender: gender || null,
        class: studentClass,
        studentType: resolvedStudentType,
        password: hashedPasswordValue,
        pin: hashedPinValue,
        passwordResetRequired: false,
        guardianName: guardianName || null,
        guardianPhone: guardianPhone || null,
      },
    });

    revalidateAllPortals(student.studentId);

    return NextResponse.json({
      success: true,
      student: {
        id: student.id,
        studentId: student.studentId,
        schoolId: student.schoolId,
        name: `${student.firstName} ${student.lastName}`,
        gender: student.gender,
        class: student.class,
        studentType: student.studentType,
      },
      cardDetails: {
        studentId: student.studentId,
        schoolId: student.schoolId,
        temporaryPassword: plaintextPassword,
        pin: plaintextPin,
        instruction:
          "Login with your School ID, Card ID and password. Enter the PIN to view results.",
      },
    });
  } catch (error: unknown) {
    console.error("Student creation error:", error);

    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "P2002"
    ) {
      return NextResponse.json(
        { error: "A student with this Card ID already exists." },
        { status: 409 }
      );
    }

    return NextResponse.json(
      { error: "Failed to create student profile" },
      { status: 500 }
    );
  }
}
