// app/api/subjects/route.ts
// Subject Catalogue & Admin Subject Management API
// GET:    Returns active subjects (scoped by class/stream and teacher assignments).
//         Admins may pass ?includeInactive=true&withCounts=true for the management view.
// POST:   Admin-only — create a new subject (or reactivate an archived duplicate).
// PATCH:  Admin-only — rename, adjust stream/level (when unused), or archive/restore.
// DELETE: Admin-only — permanently delete unused subjects (0 results), or safely archive
//         subjects with existing student results while preserving historical report cards.

import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import {
  getAuthenticatedAdmin,
  resolveStaffActor,
  getTeacherAllowedSubjectIds,
} from "@/lib/teacher-auth";
import {
  selectSubjectsForClass,
  subjectWhereForClass,
} from "@/lib/subjects";
import { SUBJECT_SSS_STREAMS } from "@/lib/constants";
import { revalidateAllPortals } from "@/lib/revalidation";

const CreateSubjectSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Subject name must be at least 2 characters")
    .max(100, "Subject name is too long"),
  level: z.enum(["JSS", "SSS"]),
  stream: z.enum(SUBJECT_SSS_STREAMS).nullable().optional(),
});

const UpdateSubjectSchema = z.object({
  subjectId: z.string().min(1, "Subject ID is required"),
  name: z
    .string()
    .trim()
    .min(2, "Subject name must be at least 2 characters")
    .max(100, "Subject name is too long")
    .optional(),
  level: z.enum(["JSS", "SSS"]).optional(),
  stream: z.enum(SUBJECT_SSS_STREAMS).nullable().optional(),
  isActive: z.boolean().optional(),
});

const DeleteSubjectSchema = z.object({
  subjectId: z.string().min(1, "Subject ID is required"),
});

function normalizeLevelStream(
  level: "JSS" | "SSS",
  stream: string | null | undefined
): { ok: true; level: "JSS" | "SSS"; stream: string | null } | { ok: false; error: string } {
  if (level === "JSS") {
    return { ok: true, level: "JSS", stream: null };
  }
  if (!stream || !(SUBJECT_SSS_STREAMS as readonly string[]).includes(stream)) {
    return {
      ok: false,
      error: "SSS subjects must specify a valid group/stream (SSS 1, Shared, Science, Art, or Commercial).",
    };
  }
  return { ok: true, level: "SSS", stream };
}

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const level = searchParams.get("level");
    const stream = searchParams.get("stream");
    const className = searchParams.get("class");
    const includeInactive = searchParams.get("includeInactive") === "true";
    const withCounts = searchParams.get("withCounts") === "true";
    const rawPortalRole = searchParams.get("portalRole");
    const preferRole =
      rawPortalRole === "ADMIN" || rawPortalRole === "TEACHER"
        ? rawPortalRole
        : undefined;

    const actor = await resolveStaffActor(preferRole);
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const isAdmin = actor.kind === "ADMIN";
    const allowInactive = isAdmin && includeInactive;
    const allowCounts = isAdmin && withCounts;

    let where: Record<string, unknown> = {};
    if (className) {
      where = subjectWhereForClass(className, stream, {
        includeInactive: allowInactive,
      });
    } else {
      if (!allowInactive) where.isActive = true;
      if (level === "JSS" || level === "SSS") where.level = level;
      if (stream && where.level === "SSS") {
        where.OR = [{ stream }, { stream: "ALL" }];
      }
    }

    const rawSubjects = await prisma.subject.findMany({
      where,
      orderBy: [{ level: "asc" }, { stream: "asc" }, { name: "asc" }],
      select: {
        id: true,
        name: true,
        level: true,
        stream: true,
        isActive: true,
        ...(allowCounts
          ? {
              _count: {
                select: { results: true, teacherAssignments: true },
              },
            }
          : {}),
      },
    });

    let subjects = className
      ? selectSubjectsForClass(rawSubjects, className)
      : allowInactive
        ? rawSubjects
        : rawSubjects.filter((s) => s.isActive);

    // Scope subjects for teachers when a class is requested
    if (actor.kind === "TEACHER" && className) {
      const allowedIds = getTeacherAllowedSubjectIds(actor.teacher, className);
      if (allowedIds !== null) {
        subjects = subjects.filter((s) => allowedIds.has(s.id));
      }
    }

    return NextResponse.json(
      { subjects },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Failed to fetch subjects:", error);
    return NextResponse.json(
      { error: "Failed to fetch subjects" },
      { status: 500 }
    );
  }
}

export async function POST(req: Request) {
  try {
    const admin = await getAuthenticatedAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Admin access required" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = CreateSubjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid subject data" },
        { status: 400 }
      );
    }

    const normalized = normalizeLevelStream(parsed.data.level, parsed.data.stream);
    if (!normalized.ok) {
      return NextResponse.json({ error: normalized.error }, { status: 400 });
    }

    const cleanName = parsed.data.name.replace(/\s+/g, " ").trim();

    // Case-insensitive duplicate check (also handles PostgreSQL NULL stream uniqueness for JSS)
    const existing = await prisma.subject.findFirst({
      where: {
        level: normalized.level,
        stream: normalized.stream,
        name: { equals: cleanName, mode: "insensitive" },
      },
      include: {
        _count: { select: { results: true, teacherAssignments: true } },
      },
    });

    if (existing) {
      if (existing.isActive) {
        return NextResponse.json(
          { error: `"${existing.name}" already exists for this class group.` },
          { status: 409 }
        );
      }

      // Reactivate archived subject cleanly instead of duplicating
      const restored = await prisma.subject.update({
        where: { id: existing.id },
        data: { name: cleanName, isActive: true },
        include: {
          _count: { select: { results: true, teacherAssignments: true } },
        },
      });

      revalidateAllPortals();

      return NextResponse.json(
        {
          success: true,
          restored: true,
          subject: restored,
          message: `Restored previously archived subject "${restored.name}".`,
        },
        { status: 200 }
      );
    }

    const subject = await prisma.subject.create({
      data: {
        name: cleanName,
        level: normalized.level,
        stream: normalized.stream,
        isActive: true,
      },
      include: {
        _count: { select: { results: true, teacherAssignments: true } },
      },
    });

    revalidateAllPortals();

    return NextResponse.json(
      {
        success: true,
        subject,
        message: `Added subject "${subject.name}".`,
      },
      { status: 201 }
    );
  } catch (error) {
    console.error("Failed to create subject:", error);
    return NextResponse.json(
      { error: "Failed to create subject" },
      { status: 500 }
    );
  }
}

export async function PATCH(req: Request) {
  try {
    const admin = await getAuthenticatedAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Admin access required" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = UpdateSubjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid subject update" },
        { status: 400 }
      );
    }

    const { subjectId, name, level, stream, isActive } = parsed.data;

    const current = await prisma.subject.findUnique({
      where: { id: subjectId },
      include: {
        _count: { select: { results: true, teacherAssignments: true } },
      },
    });

    if (!current) {
      return NextResponse.json({ error: "Subject not found" }, { status: 404 });
    }

    const targetLevel = (level ?? current.level) as "JSS" | "SSS";
    const targetStreamInput =
      level === "JSS" ? null : stream !== undefined ? stream : current.stream;
    const normalized = normalizeLevelStream(targetLevel, targetStreamInput);
    if (!normalized.ok) {
      return NextResponse.json({ error: normalized.error }, { status: 400 });
    }

    const scopeChanged =
      normalized.level !== current.level || normalized.stream !== current.stream;

    if (scopeChanged && current._count.results > 0) {
      return NextResponse.json(
        {
          error:
            "Cannot change the level or stream of a subject that already has recorded student results. Create a new subject instead.",
        },
        { status: 409 }
      );
    }

    const nextName =
      name !== undefined ? name.replace(/\s+/g, " ").trim() : current.name;

    // Case-insensitive duplicate check excluding this subject
    const duplicate = await prisma.subject.findFirst({
      where: {
        id: { not: subjectId },
        level: normalized.level,
        stream: normalized.stream,
        name: { equals: nextName, mode: "insensitive" },
      },
    });

    if (duplicate) {
      return NextResponse.json(
        { error: `Another subject named "${duplicate.name}" already exists in this class group.` },
        { status: 409 }
      );
    }

    // If archiving or changing level/stream, remove teacher assignments that may no longer match
    if (isActive === false || scopeChanged) {
      await prisma.teacherAssignment.deleteMany({ where: { subjectId } });
    }

    const updated = await prisma.subject.update({
      where: { id: subjectId },
      data: {
        name: nextName,
        level: normalized.level,
        stream: normalized.stream,
        ...(isActive !== undefined ? { isActive } : {}),
      },
      include: {
        _count: { select: { results: true, teacherAssignments: true } },
      },
    });

    revalidateAllPortals();

    return NextResponse.json({
      success: true,
      subject: updated,
      message:
        isActive === true
          ? `Restored "${updated.name}".`
          : isActive === false
            ? `Archived "${updated.name}".`
            : `Updated "${updated.name}".`,
    });
  } catch (error) {
    console.error("Failed to update subject:", error);
    return NextResponse.json(
      { error: "Failed to update subject" },
      { status: 500 }
    );
  }
}

export async function DELETE(req: Request) {
  try {
    const admin = await getAuthenticatedAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Admin access required" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = DeleteSubjectSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Subject ID is required" },
        { status: 400 }
      );
    }

    const { subjectId } = parsed.data;

    const subject = await prisma.subject.findUnique({
      where: { id: subjectId },
      include: {
        _count: { select: { results: true, teacherAssignments: true } },
      },
    });

    if (!subject) {
      return NextResponse.json({ error: "Subject not found" }, { status: 404 });
    }

    // If subject has historical student results, archive it safely instead of failing FK or corrupting report cards
    if (subject._count.results > 0) {
      const removedAssignments = await prisma.teacherAssignment.deleteMany({
        where: { subjectId },
      });

      const archived = await prisma.subject.update({
        where: { id: subjectId },
        data: { isActive: false },
        include: {
          _count: { select: { results: true, teacherAssignments: true } },
        },
      });

      revalidateAllPortals();

      return NextResponse.json({
        success: true,
        action: "archived",
        subject: archived,
        removedAssignmentsCount: removedAssignments.count,
        message: `"${subject.name}" has ${subject._count.results} recorded student result(s), so it was archived to preserve past report cards${removedAssignments.count > 0 ? ` and removed from ${removedAssignments.count} teacher assignment(s)` : ""}.`,
      });
    }

    // 0 results — permanently delete (TeacherAssignment rows cascade automatically)
    await prisma.subject.delete({ where: { id: subjectId } });

    revalidateAllPortals();

    return NextResponse.json({
      success: true,
      action: "deleted",
      removedAssignmentsCount: subject._count.teacherAssignments,
      message: `"${subject.name}" has been permanently removed.`,
    });
  } catch (error) {
    console.error("Failed to remove subject:", error);
    return NextResponse.json(
      { error: "Failed to remove subject" },
      { status: 500 }
    );
  }
}
