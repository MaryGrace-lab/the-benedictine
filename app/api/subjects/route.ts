// app/api/subjects/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  resolveStaffActor,
  getTeacherAllowedSubjectIds,
} from "@/lib/teacher-auth";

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

    const where: Record<string, unknown> = {};
    if (level) {
      where.level = level;
    } else if (className) {
      where.level = className.toUpperCase().startsWith("SSS") ? "SSS" : "JSS";
    }

    if (stream && where.level === "SSS") {
      where.OR = [{ stream }, { stream: "ALL" }];
    }

    let subjects = await prisma.subject.findMany({
      where,
      orderBy: [{ level: "asc" }, { name: "asc" }],
    });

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
