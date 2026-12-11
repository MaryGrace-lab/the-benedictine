// app/api/admission/letter/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/teacher-auth";
import { generateAdmissionLetterPDF } from "@/lib/pdf/renderLetter";

function formatApplyingClassLabel(raw: string): string {
  const map: Record<string, string> = {
    creche: "Creche",
    nursery1: "Nursery 1",
    nursery2: "Nursery 2",
    kg1: "KG 1",
    kg2: "KG 2",
    primary1: "Primary 1",
    primary2: "Primary 2",
    primary3: "Primary 3",
    primary4: "Primary 4",
    primary5: "Primary 5",
    primary6: "Primary 6",
    jss1: "JSS 1",
    jss2: "JSS 2",
    jss3: "JSS 3",
    sss1: "SSS 1",
    sss2: "SSS 2",
    sss3: "SSS 3",
  };
  return map[raw.trim().toLowerCase()] ?? raw;
}

export async function GET(request: NextRequest) {
  try {
    const admin = await getAuthenticatedAdmin();
    if (!admin) {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 401 }
      );
    }

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json(
        { error: "Missing application ID" },
        { status: 400 }
      );
    }

    const app = await prisma.admissionApplication.findUnique({
      where: { id },
      select: {
        id: true,
        registrationNumber: true,
        surname: true,
        firstName: true,
        applyingClass: true,
        session: true,
        fatherName: true,
        status: true,
      },
    });

    if (!app) {
      return NextResponse.json(
        { error: "Application not found" },
        { status: 404 }
      );
    }

    if (app.status !== "ADMITTED" && app.status !== "ACCEPTED") {
      return NextResponse.json(
        { error: "Student has not been admitted yet" },
        { status: 403 }
      );
    }

    const pdfBuffer = await generateAdmissionLetterPDF({
      registrationNumber: app.registrationNumber || app.id,
      studentName: `${app.surname} ${app.firstName}`,
      applyingClass: formatApplyingClassLabel(app.applyingClass),
      session: app.session,
      parentName: app.fatherName,
      date: new Date().toLocaleDateString("en-GB", {
        day: "numeric",
        month: "long",
        year: "numeric",
      }),
    });

    const safeReg = (app.registrationNumber || app.id).replace(
      /[^a-zA-Z0-9_-]/g,
      "-"
    );

    return new NextResponse(new Uint8Array(pdfBuffer), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `inline; filename="admission-letter-${safeReg}.pdf"`,
        "Cache-Control": "private, no-store, max-age=0",
        "X-Content-Type-Options": "nosniff",
      },
    });
  } catch (error) {
    console.error("Admission letter error:", error);
    return NextResponse.json(
      { error: "Failed to generate admission letter" },
      { status: 500 }
    );
  }
}
