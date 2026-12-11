// app/api/admission/delete/route.ts
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { createClient } from "@supabase/supabase-js";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/teacher-auth";
import { z } from "zod";

const DeleteSchema = z.object({
  ids: z.array(z.string().min(1)).min(1),
});

function extractStoragePath(fileUrl: string | null | undefined): string | null {
  if (!fileUrl) return null;
  let relativePath = fileUrl;
  try {
    const parsed = new URL(fileUrl);
    const parts = parsed.pathname.split("/");
    const bucketIdx = parts.indexOf("admission-documents");
    if (bucketIdx !== -1 && bucketIdx + 1 < parts.length) {
      relativePath = parts.slice(bucketIdx + 1).join("/");
    }
  } catch {
    // already a relative path
  }
  try {
    const normalized = decodeURIComponent(relativePath).replace(/^\/+/, "");
    if (
      normalized &&
      !normalized.includes("..") &&
      !normalized.includes("\\") &&
      normalized.startsWith("admissions/")
    ) {
      return normalized;
    }
  } catch {
    // malformed encoding
  }
  return null;
}

export async function POST(req: Request) {
  try {
    const admin = await getAuthenticatedAdmin();
    if (!admin) {
      return NextResponse.json({ error: "Admin access required" }, { status: 401 });
    }

    const body = await req.json();
    const validation = DeleteSchema.safeParse(body);
    if (!validation.success) {
      return NextResponse.json({ error: "Invalid request" }, { status: 400 });
    }

    const { ids } = validation.data;

    // Collect attached document paths before removing DB rows
    const appsToDelete = await prisma.admissionApplication.findMany({
      where: { id: { in: ids } },
      select: {
        birthCertificate: true,
        passportPhoto: true,
        previousResult: true,
        medicalReport: true,
        recommendationLetter: true,
      },
    });

    const storagePaths = Array.from(
      new Set(
        appsToDelete
          .flatMap((a) => [
            a.birthCertificate,
            a.passportPhoto,
            a.previousResult,
            a.medicalReport,
            a.recommendationLetter,
          ])
          .map(extractStoragePath)
          .filter((p): p is string => Boolean(p))
      )
    );

    const result = await prisma.admissionApplication.deleteMany({
      where: { id: { in: ids } },
    });

    // Best-effort cleanup of sensitive uploaded documents in Supabase Storage
    if (
      storagePaths.length > 0 &&
      process.env.NEXT_PUBLIC_SUPABASE_URL &&
      process.env.SUPABASE_SERVICE_ROLE_KEY
    ) {
      try {
        const supabase = createClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL,
          process.env.SUPABASE_SERVICE_ROLE_KEY,
          { auth: { persistSession: false } }
        );
        await supabase.storage
          .from("admission-documents")
          .remove(storagePaths);
      } catch (storageErr) {
        console.error("Storage cleanup failed during admission delete:", storageErr);
      }
    }

    revalidatePath("/admin-portal/admission");

    return NextResponse.json({
      success: true,
      deleted: result.count,
      message: `${result.count} application(s) deleted`,
    });
  } catch (error) {
    console.error("Admission delete error:", error);
    return NextResponse.json(
      { error: "Failed to delete applications" },
      { status: 500 }
    );
  }
}
