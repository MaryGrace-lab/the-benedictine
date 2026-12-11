// app/api/sessions/delete/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/teacher-auth";
import { revalidateAllPortals } from "@/lib/revalidation";
import { z } from "zod";

const DeleteSessionSchema = z.object({
  sessionId: z.string().min(1, "Session ID is required"),
  confirmation: z.literal("DELETE", {
    message: "Please type DELETE to confirm",
  }),
});

export async function POST(req: Request) {
  try {
    const admin = await getAuthenticatedAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = DeleteSessionSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid confirmation" },
        { status: 400 }
      );
    }

    const { sessionId } = parsed.data;

    const session = await prisma.academicSession.findUnique({
      where: { id: sessionId },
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
    });

    if (!session) {
      return NextResponse.json({ error: "Session not found" }, { status: 404 });
    }

    if (session.isActive) {
      return NextResponse.json(
        {
          error:
            "Cannot delete the active academic session. Switch to another session first.",
        },
        { status: 409 }
      );
    }

    const totalLinked =
      session._count.results +
      session._count.resultSummaries +
      session._count.attendances +
      session._count.socialBehaviours;

    if (totalLinked > 0) {
      return NextResponse.json(
        {
          error: `Cannot delete this session because it contains recorded student data (${session._count.results} score(s), ${session._count.resultSummaries} summary record(s), ${session._count.attendances} attendance record(s), ${session._count.socialBehaviours} conduct record(s)).`,
        },
        { status: 409 }
      );
    }

    await prisma.academicSession.delete({
      where: { id: sessionId },
    });

    revalidateAllPortals();

    return NextResponse.json({
      success: true,
      message: `Session ${session.year} - ${session.term} has been permanently deleted.`,
    });
  } catch (error) {
    console.error("Session deletion error:", error);
    return NextResponse.json(
      { error: "Failed to delete session" },
      { status: 500 }
    );
  }
}
