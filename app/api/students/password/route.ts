// app/api/students/password/route.ts
// Admin-Only Student Credential Reset API (Reset Password and/or Regenerate 6-digit Result PIN)

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/teacher-auth";
import {
  generateInitialStudentPassword,
  generateStudentPin,
  hashPassword,
  hashPin,
  validatePasswordStrength,
} from "@/lib/auth";
import { revalidateAllPortals } from "@/lib/revalidation";
import { z } from "zod";

const ResetCredentialsSchema = z.object({
  studentId: z.string().trim().min(1, "Student Card ID is required"),
  resetPassword: z.boolean().default(true),
  resetPin: z.boolean().default(true),
  customPassword: z.string().trim().max(72).optional(),
  customPin: z
    .string()
    .trim()
    .regex(/^\d{6}$/, "Custom Result PIN must be exactly 6 digits")
    .optional(),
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
    const parsed = ResetCredentialsSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid request" },
        { status: 400 }
      );
    }

    const { studentId, resetPassword, resetPin, customPassword, customPin } =
      parsed.data;

    if (!resetPassword && !resetPin) {
      return NextResponse.json(
        { error: "Select at least one credential to reset (Password or Result PIN)." },
        { status: 400 }
      );
    }

    const student = await prisma.student.findUnique({
      where: { studentId },
      select: {
        id: true,
        studentId: true,
        schoolId: true,
        firstName: true,
        lastName: true,
        class: true,
        studentType: true,
      },
    });

    if (!student) {
      return NextResponse.json({ error: "Student not found" }, { status: 404 });
    }

    const updateData: { password?: string; pin?: string } = {};
    let newPassword: string | null = null;
    let newPin: string | null = null;

    if (resetPassword) {
      if (customPassword && customPassword.length > 0) {
        const strength = validatePasswordStrength(customPassword);
        if (!strength.valid) {
          return NextResponse.json({ error: strength.message }, { status: 400 });
        }
        updateData.password = await hashPassword(customPassword);
        newPassword = customPassword;
      } else {
        const generated = await generateInitialStudentPassword(
          student.lastName,
          student.studentId
        );
        updateData.password = generated.hashed;
        newPassword = generated.plaintext;
      }
    }

    if (resetPin) {
      const pinValue = customPin || generateStudentPin();
      updateData.pin = await hashPin(pinValue);
      newPin = pinValue;
    }

    await prisma.student.update({
      where: { id: student.id },
      data: updateData,
    });

    revalidateAllPortals(student.studentId);

    return NextResponse.json({
      success: true,
      student: {
        studentId: student.studentId,
        schoolId: student.schoolId,
        name: `${student.firstName} ${student.lastName}`,
        class: student.class,
        studentType: student.studentType,
      },
      credentials: {
        password: newPassword,
        pin: newPin,
      },
      message:
        resetPassword && resetPin
          ? "Password and Result PIN regenerated."
          : resetPassword
            ? "Student password reset successfully."
            : "Student Result PIN regenerated.",
    });
  } catch (error) {
    console.error("Student credential reset error:", error);
    return NextResponse.json(
      { error: "Failed to reset student credentials" },
      { status: 500 }
    );
  }
}
