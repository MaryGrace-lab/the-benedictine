// app/api/subjects/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  resolveStaffActor,
  getTeacherAllowedSubjectIds,
} from "@/lib/teacher-auth";
import {
  preferCatalogueSubjects,
  selectSubjectsForClass,
  subjectWhereForClass,
} from "@/lib/subjects";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const level = searchParams.get("level");
    const stream = searchParams.get("stream");
    const className = searchParams.get("class");
    const preferRole = searchParams.get("portalRole") as
      | "ADMIN"
      | "TEACHER"
      | null;

    const actor = await resolveStaffActor(preferRole || undefined);
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    let where: Record<string, unknown> = {};
    if (className) {
      // Class-aware lookup: SSS 1 and SSS 2/3 streams have separate catalogues
      where = subjectWhereForClass(className, stream);
    } else {
      if (level) where.level = level;
      if (stream && where.level === "SSS") {
        where.OR = [{ stream }, { stream: "ALL" }];
      }
    }

    const rawSubjects = await prisma.subject.findMany({
      where,
      orderBy: [{ level: "asc" }, { name: "asc" }],
    });
    let subjects = className
      ? selectSubjectsForClass(rawSubjects, className)
      : preferCatalogueSubjects(rawSubjects);

    // If caller is a teacher and a class is specified, scope to their allowed subjects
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
