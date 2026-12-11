// app/api/admission/upload/route.ts
import { NextRequest, NextResponse } from "next/server";
import { validateFile, uploadToStorage } from "@/lib/supabase-storage";

const ALLOWED_FOLDERS = new Set([
  "admissions",
  "admissions/birth-certificates",
  "admissions/passports",
  "admissions/results",
  "admissions/medical",
  "admissions/recommendations",
]);

function hasValidMagicBytes(bytes: Uint8Array, mimeType: string): boolean {
  if (bytes.length < 4) return false;
  // PDF: %PDF
  if (mimeType === "application/pdf") {
    return (
      bytes[0] === 0x25 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x44 &&
      bytes[3] === 0x46
    );
  }
  // PNG: 89 50 4E 47
  if (mimeType === "image/png") {
    return (
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47
    );
  }
  // JPEG: FF D8 FF
  if (mimeType === "image/jpeg" || mimeType === "image/jpg") {
    return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  }
  // WEBP: RIFF....WEBP
  if (mimeType === "image/webp") {
    return (
      bytes.length >= 12 &&
      bytes[0] === 0x52 &&
      bytes[1] === 0x49 &&
      bytes[2] === 0x46 &&
      bytes[3] === 0x46 &&
      bytes[8] === 0x57 &&
      bytes[9] === 0x45 &&
      bytes[10] === 0x42 &&
      bytes[11] === 0x50
    );
  }
  // DOCX (ZIP archive): 50 4B 03 04
  if (
    mimeType ===
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
  ) {
    return (
      bytes[0] === 0x50 &&
      bytes[1] === 0x4b &&
      bytes[2] === 0x03 &&
      bytes[3] === 0x04
    );
  }
  return false;
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();
    const file = formData.get("file") as File | null;
    const requestedFolder = String(formData.get("folder") || "admissions").trim();
    const folder = ALLOWED_FOLDERS.has(requestedFolder)
      ? requestedFolder
      : "admissions";

    if (!file) {
      return NextResponse.json({ error: "No file provided" }, { status: 400 });
    }

    const validation = validateFile(file);
    if (!validation.valid) {
      return NextResponse.json({ error: validation.error }, { status: 400 });
    }

    // Verify file header magic bytes to prevent MIME spoofing
    const headerSlice = new Uint8Array(await file.slice(0, 16).arrayBuffer());
    if (!hasValidMagicBytes(headerSlice, file.type)) {
      return NextResponse.json(
        { error: "File contents do not match the declared file type." },
        { status: 400 }
      );
    }

    const result = await uploadToStorage(file, folder);

    if (!result.success) {
      return NextResponse.json({ error: "Upload failed" }, { status: 500 });
    }

    return NextResponse.json({
      success: true,
      filePath: result.filePath,
      fileName: file.name,
    });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json(
      { error: "Internal server error" },
      { status: 500 }
    );
  }
}