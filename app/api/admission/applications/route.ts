// app/api/admission/applications/route.ts
import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { getAuthenticatedAdmin } from "@/lib/teacher-auth";
import { ApplicationStatus } from "@prisma/client";
import { z } from "zod";

const TrackingSchema = z.object({
  email: z.string().trim().email("Please enter the parent email address used on the application"),
  registrationNumber: z.string().trim().min(1, "Registration number is required"),
});

const VALID_STATUSES = new Set<string>(Object.values(ApplicationStatus));

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const rawEmail = searchParams.get("email");
    const rawReg = searchParams.get("registrationNumber");

    // PUBLIC: Track single application — requires BOTH registrationNumber AND matching email
    if (rawEmail !== null || rawReg !== null) {
      const trackingValidation = TrackingSchema.safeParse({
        email: rawEmail ?? "",
        registrationNumber: rawReg ?? "",
      });

      if (!trackingValidation.success) {
        return NextResponse.json(
          {
            error:
              trackingValidation.error.issues[0]?.message ||
              "Both Registration Number and Email are required",
          },
          { status: 400 }
        );
      }

      const { email, registrationNumber } = trackingValidation.data;

      const application = await prisma.admissionApplication.findFirst({
        where: {
          registrationNumber: {
            equals: registrationNumber,
            mode: "insensitive",
          },
          email: {
            equals: email.toLowerCase(),
            mode: "insensitive",
          },
        },
        select: {
          id: true,
          registrationNumber: true,
          status: true,
          applyingClass: true,
          session: true,
          surname: true,
          firstName: true,
          submittedAt: true,
        },
      });

      if (!application) {
        return NextResponse.json(
          { error: "Application not found. Please verify both your registration number and email." },
          { status: 404 }
        );
      }

      return NextResponse.json(
        { application },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    // ADMIN: List all applications (DB-verified admin auth)
    const admin = await getAuthenticatedAdmin();
    if (!admin) {
      return NextResponse.json(
        { error: "Admin access required to view all applications" },
        { status: 401 }
      );
    }

    const parsedPage = Number.parseInt(searchParams.get("page") || "1", 10);
    const parsedLimit = Number.parseInt(searchParams.get("limit") || "20", 10);
    const page = Number.isFinite(parsedPage) && parsedPage > 0 ? parsedPage : 1;
    const limit =
      Number.isFinite(parsedLimit) && parsedLimit > 0
        ? Math.min(50, parsedLimit)
        : 20;

    const status = searchParams.get("status");
    const search = searchParams.get("search");
    const applyingClass = searchParams.get("class");

    const where: Record<string, unknown> = {};

    if (status && status !== "ALL") {
      if (!VALID_STATUSES.has(status)) {
        return NextResponse.json(
          { error: "Invalid status filter" },
          { status: 400 }
        );
      }
      where.status = status as ApplicationStatus;
    }

    if (applyingClass && applyingClass !== "ALL") {
      where.applyingClass = applyingClass;
    }

    if (search && search.trim()) {
      const q = search.trim();
      where.OR = [
        { firstName: { contains: q, mode: "insensitive" } },
        { surname: { contains: q, mode: "insensitive" } },
        { registrationNumber: { contains: q, mode: "insensitive" } },
        { email: { contains: q, mode: "insensitive" } },
      ];
    }

    const [applications, total, statusGroups] = await Promise.all([
      prisma.admissionApplication.findMany({
        where,
        skip: (page - 1) * limit,
        take: limit,
        orderBy: { createdAt: "desc" },
        select: {
          id: true,
          registrationNumber: true,
          surname: true,
          firstName: true,
          gender: true,
          applyingClass: true,
          status: true,
          email: true,
          phoneNumber: true,
          submittedAt: true,
          createdAt: true,
        },
      }),
      prisma.admissionApplication.count({ where }),
      prisma.admissionApplication.groupBy({
        by: ["status"],
        _count: { id: true },
      }),
    ]);

    let allTotal = 0;
    let admitted = 0;
    let pending = 0;
    let rejected = 0;
    for (const row of statusGroups) {
      allTotal += row._count.id;
      if (row.status === "ADMITTED" || row.status === "ACCEPTED") {
        admitted += row._count.id;
      } else if (row.status === "REJECTED") {
        rejected += row._count.id;
      } else if (
        [
          "DRAFT",
          "SUBMITTED",
          "UNDER_REVIEW",
          "AWAITING_TEST",
          "TEST_SCHEDULED",
          "TEST_COMPLETED",
          "INTERVIEW_SCHEDULED",
        ].includes(row.status)
      ) {
        pending += row._count.id;
      }
    }

    return NextResponse.json(
      {
        applications,
        stats: { total: allTotal, admitted, pending, rejected },
        pagination: {
          page,
          limit,
          total,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        },
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    console.error("Fetch error:", error);
    return NextResponse.json(
      { error: "Failed to fetch applications" },
      { status: 500 }
    );
  }
}
