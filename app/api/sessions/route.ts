// app/api/sessions/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { resolveStaffActor } from "@/lib/teacher-auth";
import { compareSessionsDesc } from "@/lib/constants";

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const rawPortalRole = searchParams.get("portalRole");
    const preferRole =
      rawPortalRole === "ADMIN" || rawPortalRole === "TEACHER"
        ? rawPortalRole
        : undefined;

    const actor = await resolveStaffActor(preferRole);
    if (!actor) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const withCounts =
      actor.kind === "ADMIN" && searchParams.get("withCounts") === "true";

    const sessions = await prisma.academicSession.findMany({
      ...(withCounts
        ? {
            include: {
              _count: {
                select: {
                  results: true,
                  resultSummaries: true,
                  attendances: true,
                  socialBehaviours: true,
                },
              },
            },
          }
        : {}),
    });

    sessions.sort((a, b) => {
      if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
      return compareSessionsDesc(a, b);
    });

    return NextResponse.json(
      { sessions },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Failed to fetch sessions:", error);
    return NextResponse.json(
      { error: "Failed to fetch sessions" },
      { status: 500 }
    );
  }
}
