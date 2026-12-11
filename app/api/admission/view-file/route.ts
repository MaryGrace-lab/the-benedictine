// app/api/admission/view-file/route.ts
import { NextRequest, NextResponse } from "next/server";
import { createClient } from "@supabase/supabase-js";
import { getAuthenticatedAdmin } from "@/lib/teacher-auth";

export async function GET(request: NextRequest) {
  const admin = await getAuthenticatedAdmin();
  if (!admin) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const fileUrl = searchParams.get("url");
  if (!fileUrl) {
    return NextResponse.json({ error: "Missing file URL" }, { status: 400 });
  }

  let relativePath = fileUrl;
  try {
    const url = new URL(fileUrl);
    const pathParts = url.pathname.split("/");
    const bucketIndex = pathParts.indexOf("admission-documents");
    if (bucketIndex !== -1 && bucketIndex + 1 < pathParts.length) {
      relativePath = pathParts.slice(bucketIndex + 1).join("/");
    }
  } catch {
    // Already a relative storage path
  }

  let normalizedPath = "";
  try {
    normalizedPath = decodeURIComponent(relativePath).replace(/^\/+/, "");
  } catch {
    return NextResponse.json({ error: "Invalid file path" }, { status: 400 });
  }

  if (
    !normalizedPath ||
    normalizedPath.includes("..") ||
    normalizedPath.includes("\\") ||
    !normalizedPath.startsWith("admissions/")
  ) {
    return NextResponse.json({ error: "Invalid file path" }, { status: 400 });
  }

  const supabase = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    { auth: { persistSession: false } }
  );

  const { data, error } = await supabase.storage
    .from("admission-documents")
    .download(normalizedPath);

  if (error) {
    console.error("File download error:", error);
    return NextResponse.json({ error: "File not found" }, { status: 404 });
  }

  const rawName = normalizedPath.split("/").pop() || "document";
  const safeFilename = rawName.replace(/[^a-zA-Z0-9._-]/g, "_");

  return new NextResponse(data, {
    headers: {
      "Content-Type": data.type || "application/octet-stream",
      "Content-Disposition": `inline; filename="${safeFilename}"`,
      "Cache-Control": "private, no-store, max-age=0",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
