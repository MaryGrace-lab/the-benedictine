// app/api/teachers/delete/route.ts
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/teacher-auth";
import { revalidateAllPortals } from "@/lib/revalidation";
import { z } from "zod";

const DeleteTeacherSchema = z.object({
  teacherId: z.string().min(1, "Teacher ID is required"),
});

export async function POST(req: Request) {
  try {
    const admin = await getAuthenticatedAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const body = await req.json();
    const parsed = DeleteTeacherSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Teacher ID is required" },
        { status: 400 }
      );
    }

    const { teacherId } = parsed.data;
    const teacher = await prisma.user.findUnique({ where: { id: teacherId } });
    if (!teacher || teacher.role !== "TEACHER") {
      return NextResponse.json({ error: "Teacher not found" }, { status: 404 });
    }

    await prisma.user.delete({ where: { id: teacherId } });
    revalidateAllPortals();

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete teacher:", error);
    return NextResponse.json(
      { error: "Failed to delete teacher" },
      { status: 500 }
    );
  }
}
