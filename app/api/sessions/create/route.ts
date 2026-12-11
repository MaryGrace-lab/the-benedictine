// app/api/sessions/create/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/teacher-auth";
import { revalidateAllPortals } from "@/lib/revalidation";
import { Term } from "@prisma/client";
import { z } from "zod";

const CreateSessionSchema = z.object({
  year: z
    .string()
    .trim()
    .regex(/^\d{4}\/\d{4}$/, "Year must follow YYYY/YYYY format (e.g. 2025/2026)")
    .refine(
      (val) => {
        const [start, end] = val.split("/").map(Number);
        return Number.isInteger(start) && Number.isInteger(end) && end === start + 1;
      },
      "Academic year must span two consecutive years (e.g. 2025/2026)"
    ),
  term: z.enum(["FIRST", "SECOND", "THIRD"]),
  isActive: z.boolean().optional().default(false),
});

export async function POST(req: Request) {
  try {
    const admin = await getAuthenticatedAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = CreateSessionSchema.safeParse({
      ...body,
      term:
        typeof body.term === "string"
          ? body.term.toUpperCase().trim()
          : body.term,
    });

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid session data" },
        { status: 400 }
      );
    }

    const { year, term, isActive } = parsed.data;

    const existing = await prisma.academicSession.findFirst({
      where: { year, term: term as Term },
    });
    if (existing) {
      return NextResponse.json(
        { error: `Session ${year} (${term} Term) already exists.` },
        { status: 409 }
      );
    }

    const session = isActive
      ? (
          await prisma.$transaction([
            prisma.academicSession.updateMany({
              where: { isActive: true },
              data: { isActive: false },
            }),
            prisma.academicSession.create({
              data: { year, term: term as Term, isActive: true },
            }),
          ])
        )[1]
      : await prisma.academicSession.create({
          data: { year, term: term as Term, isActive: false },
        });

    revalidateAllPortals();

    return NextResponse.json({
      success: true,
      session: {
        id: session.id,
        year: session.year,
        term: session.term,
        isActive: session.isActive,
        createdAt: session.createdAt,
        _count: { results: 0, resultSummaries: 0 },
      },
    });
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: string }).code === "P2002"
    ) {
      return NextResponse.json(
        { error: "This academic session and term already exists." },
        { status: 409 }
      );
    }
    console.error("Session creation error:", error);
    return NextResponse.json(
      { error: "Failed to create session" },
      { status: 500 }
    );
  }
}
