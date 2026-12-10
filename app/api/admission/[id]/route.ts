// app/api/admission/[id]/route.ts
import { NextRequest, NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getAdminFromSession } from "@/lib/jwt";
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
    const adminSession = await getAdminFromSession();
    if (!adminSession || adminSession.role !== "ADMIN") {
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
    const adminSession = await getAdminFromSession();
    if (!adminSession || adminSession.role !== "ADMIN") {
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

    const { status, notes } = parsed.data;
    const updateData: Record<string, unknown> = {};

    if (status) {
      updateData.status = status;
      if (status === "UNDER_REVIEW") updateData.reviewedAt = new Date();
      if (["ACCEPTED", "REJECTED", "ADMITTED"].includes(status)) {
        updateData.decisionAt = new Date();
      }
    }

    if (notes !== undefined) {
      updateData.notes = notes;
    }

    const application = await prisma.admissionApplication.update({
      where: { id },
      data: updateData,
    });

    revalidatePath("/admin-portal/admission");

    // Send status update email (fire-and-forget)
    if (status) {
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
        const emailData = statusUpdateEmail({
          parentName: application.fatherName,
          childName: `${application.surname} ${application.firstName}`,
          registrationNumber: application.registrationNumber,
          status,
          message: messages[status],
        });
        sendEmail({ to: application.email, ...emailData });
      }
    }

    return NextResponse.json({ success: true, application });
  } catch (error) {
    console.error("Update error:", error);
    return NextResponse.json(
      { error: "Failed to update application" },
      { status: 500 }
    );
  }
}
