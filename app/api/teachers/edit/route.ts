// app/api/teachers/edit/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getAuthenticatedAdmin,
  isSubjectValidForStudent,
} from "@/lib/teacher-auth";
import { validatePasswordStrength } from "@/lib/auth";
import { SCHOOL_CLASSES } from "@/lib/constants";
import { revalidateAllPortals } from "@/lib/revalidation";
import bcrypt from "bcryptjs";
import { Role } from "@prisma/client";
import { z } from "zod";

const AssignmentSchema = z.object({
  className: z.enum(SCHOOL_CLASSES),
  subjectId: z.string().min(1),
});

const EditTeacherSchema = z.object({
  teacherId: z.string().min(1, "Teacher ID is required"),
  name: z.string().trim().min(2).max(100).optional(),
  email: z.string().trim().email().toLowerCase().optional(),
  password: z.string().trim().max(72).optional(),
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

    const teacher = await prisma.user.findUnique({
      where: { id: teacherId },
      include: { _count: { select: { assignments: true } } },
    });
    if (!teacher || teacher.role !== "TEACHER") {
      return NextResponse.json({ error: "Teacher not found" }, { status: 404 });
    }

    const finalAssignedClass =
      assignedClass !== undefined ? assignedClass : teacher.assignedClass;
    const finalAssignmentCount =
      assignments !== undefined ? assignments.length : teacher._count.assignments;

    if (!finalAssignedClass && finalAssignmentCount === 0) {
      return NextResponse.json(
        {
          error:
            "A teacher must have at least a Homeroom Class or one Class/Subject assignment.",
        },
        { status: 400 }
      );
    }

    // Prevent two teachers from holding Form Teacher rights for the same class
    if (finalAssignedClass) {
      const existingFormTeacher = await prisma.user.findFirst({
        where: {
          role: Role.TEACHER,
          assignedClass: finalAssignedClass,
          id: { not: teacherId },
        },
        select: { id: true, name: true },
      });
      if (existingFormTeacher) {
        return NextResponse.json(
          {
            error: `${existingFormTeacher.name} is already assigned as Form Teacher for ${finalAssignedClass}. Unassign them first before reassigning.`,
          },
          { status: 409 }
        );
      }
    }

    // A Form Teacher may only hold subjects in their own Form Class
    if (finalAssignedClass) {
      const hasOutsideAssignment =
        assignments !== undefined
          ? assignments.some((a) => a.className !== finalAssignedClass)
          : (await prisma.teacherAssignment.count({
              where: { teacherId, className: { not: finalAssignedClass } },
            })) > 0;
      if (hasOutsideAssignment) {
        return NextResponse.json(
          {
            error: `A Form Teacher can only be assigned subjects in their Form Class (${finalAssignedClass}).`,
          },
          { status: 400 }
        );
      }
    }

    // Validate assignments against live DB subjects & class compatibility before mutating
    const uniqueAssignments =
      assignments !== undefined
        ? Array.from(
            new Map(
              assignments.map((a) => [`${a.className}::${a.subjectId}`, a])
            ).values()
          )
        : undefined;

    if (uniqueAssignments && uniqueAssignments.length > 0) {
      const subjectIds = Array.from(
        new Set(uniqueAssignments.map((a) => a.subjectId))
      );
      const dbSubjects = await prisma.subject.findMany({
        where: { id: { in: subjectIds } },
        select: { id: true, name: true, level: true, stream: true, isActive: true },
      });
      const subjectMap = new Map(dbSubjects.map((s) => [s.id, s]));

      for (const a of uniqueAssignments) {
        const subj = subjectMap.get(a.subjectId);
        if (!subj || !subj.isActive) {
          return NextResponse.json(
            { error: "One or more selected subjects do not exist or are archived." },
            { status: 400 }
          );
        }
        if (!isSubjectValidForStudent(subj, a.className, null)) {
          return NextResponse.json(
            {
              error: `Subject "${subj.name}" is not valid for ${a.className}.`,
            },
            { status: 400 }
          );
        }
      }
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

    if (password && password.length > 0) {
      const strength = validatePasswordStrength(password);
      if (!strength.valid) {
        return NextResponse.json({ error: strength.message }, { status: 400 });
      }
      updateData.password = await bcrypt.hash(password, 10);
    }

    // Atomic replacement of profile + assignments so an error never wipes existing assignments
    await prisma.$transaction([
      prisma.user.update({
        where: { id: teacherId },
        data: updateData,
      }),
      ...(uniqueAssignments !== undefined
        ? [
            prisma.teacherAssignment.deleteMany({ where: { teacherId } }),
            ...(uniqueAssignments.length > 0
              ? [
                  prisma.teacherAssignment.createMany({
                    data: uniqueAssignments.map((a) => ({
                      teacherId,
                      className: a.className,
                      subjectId: a.subjectId,
                    })),
                    skipDuplicates: true,
                  }),
                ]
              : []),
          ]
        : []),
    ]);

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
