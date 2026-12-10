// app/api/teachers/edit/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/teacher-auth";
import { validatePasswordStrength } from "@/lib/auth";
import { SCHOOL_CLASSES } from "@/lib/constants";
import { revalidateAllPortals } from "@/lib/revalidation";
import bcrypt from "bcryptjs";
import { z } from "zod";

const AssignmentSchema = z.object({
  className: z.enum(SCHOOL_CLASSES),
  subjectId: z.string().min(1),
});

const EditTeacherSchema = z.object({
  teacherId: z.string().min(1, "Teacher ID is required"),
  name: z.string().trim().min(2).max(100).optional(),
  email: z.string().trim().email().toLowerCase().optional(),
  password: z.string().max(72).optional(),
  assignedClass: z.enum(SCHOOL_CLASSES).nullable().optional(),
  assignments: z.array(AssignmentSchema).optional(),
});

export async function PUT(req: Request) {
  try {
    const admin = await getAuthenticatedAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = EditTeacherSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const { teacherId, name, email, password, assignedClass, assignments } =
      parsed.data;

    const teacher = await prisma.user.findUnique({ where: { id: teacherId } });
    if (!teacher || teacher.role !== "TEACHER") {
      return NextResponse.json({ error: "Teacher not found" }, { status: 404 });
    }

    const updateData: {
      name?: string;
      email?: string;
      assignedClass?: string | null;
      password?: string;
    } = {};

    if (name) updateData.name = name;
    if (email) updateData.email = email;
    if (assignedClass !== undefined) updateData.assignedClass = assignedClass;

    if (password && password.trim().length > 0) {
      const strength = validatePasswordStrength(password.trim());
      if (!strength.valid) {
        return NextResponse.json({ error: strength.message }, { status: 400 });
      }
      updateData.password = await bcrypt.hash(password.trim(), 10);
    }

    await prisma.user.update({
      where: { id: teacherId },
      data: updateData,
    });

    // Replace class/subject assignments if explicitly sent
    if (assignments !== undefined) {
      await prisma.teacherAssignment.deleteMany({
        where: { teacherId },
      });

      const uniqueAssignments = Array.from(
        new Map(
          assignments.map((a) => [`${a.className}::${a.subjectId}`, a])
        ).values()
      );

      if (uniqueAssignments.length > 0) {
        await prisma.teacherAssignment.createMany({
          data: uniqueAssignments.map((a) => ({
            teacherId,
            className: a.className,
            subjectId: a.subjectId,
          })),
          skipDuplicates: true,
        });
      }
    }

    const updated = await prisma.user.findUnique({
      where: { id: teacherId },
      select: {
        id: true,
        name: true,
        email: true,
        assignedClass: true,
        createdAt: true,
        assignments: {
          include: {
            subject: {
              select: { id: true, name: true, level: true, stream: true },
            },
          },
          orderBy: [{ className: "asc" }, { subject: { name: "asc" } }],
        },
      },
    });

    revalidateAllPortals();

    return NextResponse.json({
      success: true,
      teacher: updated,
    });
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "P2002"
    ) {
      return NextResponse.json(
        { error: "Email already in use" },
        { status: 409 }
      );
    }
    console.error("Failed to update teacher:", error);
    return NextResponse.json(
      { error: "Failed to update teacher" },
      { status: 500 }
    );
  }
}
