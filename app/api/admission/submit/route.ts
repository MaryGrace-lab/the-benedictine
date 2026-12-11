// app/api/admission/submit/route.ts
import { NextResponse } from "next/server";
import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/prisma";
import { z } from "zod";
import { sendEmail, applicationSubmittedEmail } from "@/lib/email";
import { SCHOOL_INFO } from "@/lib/school-info";

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const DocumentPathSchema = z
  .string()
  .trim()
  .refine(
    (val) =>
      val.startsWith("admissions/") ||
      val.includes("/admission-documents/admissions/"),
    "Invalid document path"
  )
  .nullable()
  .optional();

const AdmissionSchema = z.object({
  surname: z.string().trim().min(1).max(50),
  firstName: z.string().trim().min(1).max(50),
  middleName: z.string().trim().max(50).nullable().optional(),
  gender: z.string().trim().min(1),
  dateOfBirth: z.string().trim().min(1),
  placeOfBirth: z.string().trim().min(1),
  nationality: z.string().trim().default("Nigerian"),
  stateOfOrigin: z.string().trim().min(1),
  lga: z.string().trim().min(1),
  religion: z.string().trim().min(1),
  bloodGroup: z.string().trim().nullable().optional(),
  genotype: z.string().trim().nullable().optional(),

  fatherName: z.string().trim().min(1),
  motherName: z.string().trim().min(1),
  guardianName: z.string().trim().nullable().optional(),
  occupation: z.string().trim().min(1),
  email: z.string().trim().email().toLowerCase(),
  phoneNumber: z.string().trim().min(1),
  alternatePhone: z.string().trim().nullable().optional(),
  residentialAddress: z.string().trim().min(1),
  emergencyContact: z.string().trim().min(1),
  emergencyPhone: z.string().trim().min(1),

  previousSchool: z.string().trim().nullable().optional(),
  previousClass: z.string().trim().nullable().optional(),
  applyingClass: z.string().trim().min(1),
  session: z.string().trim().default("2026/2027"),

  allergies: z.string().trim().nullable().optional(),
  medicalConditions: z.string().trim().nullable().optional(),
  specialNeeds: z.string().trim().nullable().optional(),
  emergencyMedicalInfo: z.string().trim().nullable().optional(),

  documents: z
    .object({
      birthCertificate: DocumentPathSchema,
      passportPhoto: DocumentPathSchema,
      previousResult: DocumentPathSchema,
      medicalReport: DocumentPathSchema,
      recommendationLetter: DocumentPathSchema,
    })
    .optional(),
});

async function generateNextRegistrationNumber(year: number): Promise<string> {
  const prefix = `TBA/${year}/`;
  const latest = await prisma.admissionApplication.findFirst({
    where: { registrationNumber: { startsWith: prefix } },
    orderBy: { registrationNumber: "desc" },
    select: { registrationNumber: true },
  });

  let nextSeq = 1;
  if (latest?.registrationNumber) {
    const suffix = latest.registrationNumber.slice(prefix.length);
    const parsed = Number.parseInt(suffix, 10);
    if (Number.isFinite(parsed) && parsed > 0) {
      nextSeq = parsed + 1;
    }
  }
  return `${prefix}${String(nextSeq).padStart(4, "0")}`;
}

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const validation = AdmissionSchema.safeParse(body);

    if (!validation.success) {
      return NextResponse.json(
        {
          error: "Validation failed",
          details: validation.error.flatten().fieldErrors,
        },
        { status: 400 }
      );
    }

    const data = validation.data;

    // Case-insensitive duplicate check
    const duplicate = await prisma.admissionApplication.findFirst({
      where: {
        email: { equals: data.email, mode: "insensitive" },
        surname: { equals: data.surname, mode: "insensitive" },
        firstName: { equals: data.firstName, mode: "insensitive" },
        applyingClass: data.applyingClass,
        status: { not: "REJECTED" },
      },
    });

    if (duplicate) {
      return NextResponse.json(
        { error: "An application for this child already exists." },
        { status: 409 }
      );
    }

    const year = new Date().getFullYear();
    let application: Awaited<
      ReturnType<typeof prisma.admissionApplication.create>
    > | null = null;

    // Bounded retry loop handles concurrent submissions safely (no count()+1 collision bug)
    for (let attempt = 0; attempt < 5; attempt++) {
      const registrationNumber = await generateNextRegistrationNumber(year);
      try {
        application = await prisma.admissionApplication.create({
          data: {
            registrationNumber,
            status: "SUBMITTED",
            currentStep: 6,
            surname: data.surname,
            firstName: data.firstName,
            middleName: data.middleName ?? null,
            gender: data.gender,
            dateOfBirth: data.dateOfBirth,
            placeOfBirth: data.placeOfBirth,
            nationality: data.nationality,
            stateOfOrigin: data.stateOfOrigin,
            lga: data.lga,
            religion: data.religion,
            bloodGroup: data.bloodGroup ?? null,
            genotype: data.genotype ?? null,
            fatherName: data.fatherName,
            motherName: data.motherName,
            guardianName: data.guardianName ?? null,
            occupation: data.occupation,
            email: data.email,
            phoneNumber: data.phoneNumber,
            alternatePhone: data.alternatePhone ?? null,
            residentialAddress: data.residentialAddress,
            emergencyContact: data.emergencyContact,
            emergencyPhone: data.emergencyPhone,
            previousSchool: data.previousSchool ?? null,
            previousClass: data.previousClass ?? null,
            applyingClass: data.applyingClass,
            session: data.session,
            allergies: data.allergies ?? null,
            medicalConditions: data.medicalConditions ?? null,
            specialNeeds: data.specialNeeds ?? null,
            emergencyMedicalInfo: data.emergencyMedicalInfo ?? null,
            birthCertificate: data.documents?.birthCertificate ?? null,
            passportPhoto: data.documents?.passportPhoto ?? null,
            previousResult: data.documents?.previousResult ?? null,
            medicalReport: data.documents?.medicalReport ?? null,
            recommendationLetter: data.documents?.recommendationLetter ?? null,
            submittedAt: new Date(),
          },
        });
        break;
      } catch (err: unknown) {
        const isUniqueCollision =
          typeof err === "object" &&
          err !== null &&
          "code" in err &&
          (err as { code?: string }).code === "P2002";
        if (!isUniqueCollision || attempt === 4) {
          throw err;
        }
      }
    }

    if (!application) {
      throw new Error("Could not allocate registration number");
    }

    revalidatePath("/admin-portal/admission");

    // 1. Parent confirmation email
    try {
      const parentEmail = applicationSubmittedEmail({
        parentName: data.fatherName,
        childName: `${data.surname} ${data.firstName}`,
        registrationNumber: application.registrationNumber!,
        applyingClass: data.applyingClass,
        session: data.session,
      });
      await sendEmail({ to: data.email, ...parentEmail });
    } catch (e) {
      console.error("Parent email failed:", e);
    }

    // 2. School notification (HTML-escaped, canonical email)
    try {
      const schoolResult = await sendEmail({
        to: SCHOOL_INFO.email.display,
        subject: `New Application – ${application.registrationNumber}`,
        html: `
          <p>A new admission application has been submitted:</p>
          <p><strong>Student:</strong> ${escapeHtml(data.surname)} ${escapeHtml(data.firstName)}</p>
          <p><strong>Class:</strong> ${escapeHtml(data.applyingClass)}</p>
          <p><strong>Registration:</strong> ${escapeHtml(application.registrationNumber || "")}</p>
          <p>
            <a href="${escapeHtml(process.env.NEXT_PUBLIC_APP_URL || "")}/admin-portal/admission">
              Review in Admin Portal
            </a>
          </p>
        `,
      });
      if (!schoolResult.success) {
        console.error("School notification failed to send.");
      }
    } catch (e) {
      console.error("School notification email error:", e);
    }

    return NextResponse.json({
      success: true,
      registrationNumber: application.registrationNumber,
      applicationId: application.id,
      message: "Application submitted successfully",
    });
  } catch (error) {
    console.error("Admission submit error:", error);
    return NextResponse.json(
      { error: "Failed to submit application" },
      { status: 500 }
    );
  }
}
