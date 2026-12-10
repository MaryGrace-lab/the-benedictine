// app/api/sessions/activate/route.ts
// Toggle Active Academic Session — Admin Only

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

    if (isActive) {
      await prisma.academicSession.updateMany({
        where: { isActive: true },
        data: { isActive: false },
      });
    }

    const updated = await prisma.academicSession.update({
      where: { id: sessionId },
      data: { isActive },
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
