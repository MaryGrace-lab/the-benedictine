// app/api/sessions/activate/route.ts
// Toggle Active Academic Session — Admin Only
// Atomically switches active session; prevents leaving the school with zero active sessions.

import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/teacher-auth";
import { revalidateAllPortals } from "@/lib/revalidation";
import { z } from "zod";

const ActivateSessionSchema = z.object({
  sessionId: z.string().min(1),
  isActive: z.boolean(),
});

export async function POST(req: Request) {
  try {
    const admin = await getAuthenticatedAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = ActivateSessionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const { sessionId, isActive } = parsed.data;
    const existing = await prisma.academicSession.findUnique({
      where: { id: sessionId },
    });

    if (!existing) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    if (!isActive && existing.isActive) {
      const otherActiveCount = await prisma.academicSession.count({
        where: { isActive: true, id: { not: sessionId } },
      });
      if (otherActiveCount === 0) {
        return NextResponse.json(
          {
            error:
              "Cannot deactivate the only active session. Activate another session instead to switch terms.",
          },
          { status: 409 }
        );
      }
    }

    const updated = isActive
      ? (
          await prisma.$transaction([
            prisma.academicSession.updateMany({
              where: { isActive: true, id: { not: sessionId } },
              data: { isActive: false },
            }),
            prisma.academicSession.update({
              where: { id: sessionId },
              data: { isActive: true },
            }),
          ])
        )[1]
      : await prisma.academicSession.update({
          where: { id: sessionId },
          data: { isActive: false },
        });

    revalidateAllPortals();

    return NextResponse.json({
      success: true,
      session: updated,
    });
  } catch (error) {
    console.error("Session activation error:", error);
    return NextResponse.json(
      { error: "Failed to update session status" },
      { status: 500 }
    );
  }
}
