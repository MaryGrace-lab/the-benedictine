// app/api/admission/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/teacher-auth";
import { sendEmail, statusUpdateEmail } from "@/lib/email";

const ALLOWED_STATUSES = [
  "DRAFT",
  "SUBMITTED",
  "UNDER_REVIEW",
  "AWAITING_TEST",
  "TEST_SCHEDULED",
  "TEST_COMPLETED",
  "INTERVIEW_SCHEDULED",
  "ACCEPTED",
  "REJECTED",
  "ADMITTED",
] as const;

const PatchAdmissionSchema = z.object({
  status: z.enum(ALLOWED_STATUSES).optional(),
  notes: z.string().max(2000).nullable().optional(),
});

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAuthenticatedAdmin();
    if (!admin) {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 401 }
      );
    }

    const { id } = await params;

    const application = await prisma.admissionApplication.findUnique({
      where: { id },
    });

    if (!application) {
      return NextResponse.json(
        { error: "Application not found" },
        { status: 404 }
      );
    }

    return NextResponse.json(
      { application },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Fetch error:", error);
    return NextResponse.json(
      { error: "Failed to fetch application" },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const admin = await getAuthenticatedAdmin();
    if (!admin) {
      return NextResponse.json(
        { error: "Admin access required" },
        { status: 401 }
      );
    }

    const { id } = await params;
    const raw = await request.json();
    const parsed = PatchAdmissionSchema.safeParse(raw);
    if (!parsed.success) {
      return NextResponse.json(
        { error: "Invalid admission update payload" },
        { status: 400 }
      );
    }

    const existing = await prisma.admissionApplication.findUnique({
      where: { id },
    });
    if (!existing) {
      return NextResponse.json(
        { error: "Application not found" },
        { status: 404 }
      );
    }

    const { status, notes } = parsed.data;
    const statusChanged = Boolean(status && status !== existing.status);
    const updateData: Record<string, unknown> = {};

    if (statusChanged && status) {
      updateData.status = status;
      if (status === "UNDER_REVIEW") updateData.reviewedAt = new Date();
      if (["ACCEPTED", "REJECTED", "ADMITTED"].includes(status)) {
        updateData.decisionAt = new Date();
      }
    }

    if (notes !== undefined) {
      updateData.notes = notes;
    }

    const application =
      Object.keys(updateData).length > 0
        ? await prisma.admissionApplication.update({
            where: { id },
            data: updateData,
          })
        : existing;

    revalidatePath("/admin-portal/admission");

    // Only email parents when status ACTUALLY changed (never on notes-only edits), and await cleanly
    if (statusChanged && status) {
      const messages: Record<string, string> = {
        UNDER_REVIEW:
          "Your application is being reviewed by our admission committee.",
        AWAITING_TEST:
          "Your child has been shortlisted for the entrance test. Details coming soon.",
        TEST_SCHEDULED:
          "The entrance test has been scheduled. Check your email for details.",
        TEST_COMPLETED:
          "Your child has completed the test. Results are being processed.",
        INTERVIEW_SCHEDULED:
          "An interview has been scheduled. Date and time sent to your email.",
        ACCEPTED:
          "Congratulations! Your child has been accepted. Admission letter available soon.",
        ADMITTED:
          "Welcome to The Benedictine Academy! Your child is now officially admitted.",
        REJECTED:
          "Unfortunately, the application was not successful. We wish you the best.",
      };

      if (messages[status] && application.registrationNumber) {
        try {
          const emailData = statusUpdateEmail({
            parentName: application.fatherName,
            childName: `${application.surname} ${application.firstName}`,
            registrationNumber: application.registrationNumber,
            status,
            message: messages[status],
          });
          await sendEmail({ to: application.email, ...emailData });
        } catch (emailErr) {
          console.error("Status update email failed:", emailErr);
        }
      }
    }

    return NextResponse.json({
      success: true,
      statusChanged,
      application,
    });
  } catch (error) {
    console.error("Update error:", error);
    return NextResponse.json(
      { error: "Failed to update application" },
      { status: 500 }
    );
  }
}
