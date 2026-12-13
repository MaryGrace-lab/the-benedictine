// app/api/teachers/create/route.ts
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

const CreateTeacherSchema = z.object({
  name: z.string().trim().min(2, "Full name is required").max(100),
  email: z.string().trim().email("Valid email is required").toLowerCase(),
  password: z
    .string()
    .trim()
    .min(8, "Password must be at least 8 characters")
    .max(72),
  assignedClass: z.enum(SCHOOL_CLASSES).nullable().optional(),
  assignments: z.array(AssignmentSchema).optional().default([]),
});

export async function POST(req: Request) {
  try {
    const admin = await getAuthenticatedAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = CreateTeacherSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const { name, email, password, assignedClass, assignments } = parsed.data;

    if (!assignedClass && assignments.length === 0) {
      return NextResponse.json(
        {
          error:
            "Assign at least a Homeroom Class or one Class/Subject assignment.",
        },
        { status: 400 }
      );
    }

    const strength = validatePasswordStrength(password);
    if (!strength.valid) {
      return NextResponse.json({ error: strength.message }, { status: 400 });
    }

    const existing = await prisma.user.findUnique({ where: { email } });
    if (existing) {
      return NextResponse.json(
        { error: "Email already in use" },
        { status: 409 }
      );
    }

    // Prevent two teachers from holding Form Teacher rights for the same class
    if (assignedClass) {
      const existingFormTeacher = await prisma.user.findFirst({
        where: { role: Role.TEACHER, assignedClass },
        select: { id: true, name: true },
      });
      if (existingFormTeacher) {
        return NextResponse.json(
          {
            error: `${existingFormTeacher.name} is already assigned as Form Teacher for ${assignedClass}. Unassign them first before reassigning.`,
          },
          { status: 409 }
        );
      }
    }

    // A Form Teacher may only hold subjects in their own Form Class
    if (assignedClass && assignments.some((a) => a.className !== assignedClass)) {
      return NextResponse.json(
        {
          error: `A Form Teacher can only be assigned subjects in their Form Class (${assignedClass}).`,
        },
        { status: 400 }
      );
    }

    // Deduplicate & validate every (className, subjectId) pair against live active DB subjects
    const uniqueAssignments = Array.from(
      new Map(
        assignments.map((a) => [`${a.className}::${a.subjectId}`, a])
      ).values()
    );

    if (uniqueAssignments.length > 0) {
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

    const hashedPassword = await bcrypt.hash(password, 10);
    const teacher = await prisma.user.create({
      data: {
        name,
        email,
        password: hashedPassword,
        role: Role.TEACHER,
        assignedClass: assignedClass ?? null,
        assignments:
          uniqueAssignments.length > 0
            ? {
                createMany: {
                  data: uniqueAssignments.map((a) => ({
                    className: a.className,
                    subjectId: a.subjectId,
                  })),
                  skipDuplicates: true,
                },
              }
            : undefined,
      },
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
        },
      },
    });

    revalidateAllPortals();

    return NextResponse.json({
      success: true,
      teacher,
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
    console.error("Failed to create teacher:", error);
    return NextResponse.json(
      { error: "Failed to create teacher" },
      { status: 500 }
    );
  }
}
