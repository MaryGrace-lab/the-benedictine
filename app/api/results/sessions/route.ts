// app/api/results/sessions/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedStudent } from "@/lib/teacher-auth";
import { compareSessionsDesc } from "@/lib/constants";

export async function GET() {
  try {
    const student = await getAuthenticatedStudent();

    if (!student) {
      return NextResponse.json({ error: "Not authenticated" }, { status: 401 });
    }

    const sessions = await prisma.academicSession.findMany({
      where: {
        resultSummaries: {
          some: {
            studentId: student.id,
          },
        },
      },
      select: {
        id: true,
        year: true,
        term: true,
        isActive: true,
        createdAt: true,
      },
    });

    sessions.sort((a, b) => {
      if (a.isActive !== b.isActive) return a.isActive ? -1 : 1;
      return compareSessionsDesc(a, b);
    });

    return NextResponse.json(
      {
        sessions: sessions.map(({ id, year, term, isActive }) => ({
          id,
          year,
          term,
          isActive,
        })),
      },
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
