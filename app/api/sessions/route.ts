// app/api/sessions/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import {
  getAdminFromSession,
  getTeacherFromSession,
  getStudentFromSession,
} from "@/lib/jwt";

export async function GET(req: Request) {
  try {
    const [admin, teacher, student] = await Promise.all([
      getAdminFromSession(),
      getTeacherFromSession(),
      getStudentFromSession(),
    ]);

    if (!admin && !teacher && !student) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const { searchParams } = new URL(req.url);
    const withCounts = searchParams.get("withCounts") === "true";

    const sessions = await prisma.academicSession.findMany({
      orderBy: [{ isActive: "desc" }, { createdAt: "desc" }],
      ...(withCounts
        ? {
            include: {
              _count: {
                select: { results: true, resultSummaries: true },
              },
            },
          }
        : {}),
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
